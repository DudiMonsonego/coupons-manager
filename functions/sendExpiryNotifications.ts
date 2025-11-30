import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const notificationsSent = [];

    // Get all families
    const families = await base44.asServiceRole.entities.FamilyGroup.list();

    for (const family of families) {
      // Get all family members with notification settings
      const familyMembers = await base44.asServiceRole.entities.User.filter({
        family_id: family.id
      });

      // Get members who want notifications
      const membersWithNotifications = familyMembers.filter(m => m.notification_email);
      if (membersWithNotifications.length === 0) continue;

      // Get family's active vouchers
      const vouchers = await base44.asServiceRole.entities.Voucher.filter({
        family_id: family.id,
        is_archived: false
      });

      // Get already sent notifications for this family
      const sentNotifications = await base44.asServiceRole.entities.VoucherNotification.filter({
        family_id: family.id
      });

      for (const voucher of vouchers) {
        if (voucher.status === 'fully_used' || voucher.status === 'expired') continue;

        const expiryDate = new Date(voucher.expiry_date);
        expiryDate.setHours(23, 59, 59, 999);
        const daysLeft = Math.ceil((expiryDate - today) / (1000 * 60 * 60 * 24));

        // Skip if already expired
        if (daysLeft < 0) continue;

        // Determine which notifications to send based on days left
        const notificationsToSend = [];

        // Check each notification type
        if (daysLeft <= 30 && daysLeft > 7) {
          // Check if month notification was sent
          const monthSent = sentNotifications.find(n => 
            n.voucher_id === voucher.id && n.notification_type === 'month'
          );
          if (!monthSent) {
            notificationsToSend.push('month');
          }
        }

        if (daysLeft <= 7 && daysLeft > 1) {
          // Check if week notification was sent
          const weekSent = sentNotifications.find(n => 
            n.voucher_id === voucher.id && n.notification_type === 'week'
          );
          if (!weekSent) {
            notificationsToSend.push('week');
          }
        }

        if (daysLeft <= 1) {
          // Check if day notification was sent
          const daySent = sentNotifications.find(n => 
            n.voucher_id === voucher.id && n.notification_type === 'day'
          );
          if (!daySent) {
            notificationsToSend.push('day');
          }
        }

        // Send notifications to all family members
        for (const notificationType of notificationsToSend) {
          const emailsSentTo = [];

          for (const member of membersWithNotifications) {
            // Check member's notification preference
            const memberThreshold = member.notification_frequency === 'day' ? 1 :
                                    member.notification_frequency === 'week' ? 7 : 30;

            // Only send if member wants notifications at this threshold or higher
            if (daysLeft > memberThreshold && notificationType !== 'immediate') continue;

            const value = voucher.value || (voucher.value_numeric ? `₪${voucher.value_numeric}` : 'לא צוין');
            const remaining = voucher.remaining_amount !== null && voucher.remaining_amount !== undefined 
              ? `₪${voucher.remaining_amount}` : value;

            const urgencyText = daysLeft === 0 ? '⚠️ פוקע היום!' :
                               daysLeft === 1 ? '⚠️ פוקע מחר!' :
                               `פוקע בעוד ${daysLeft} ימים`;

            const subject = daysLeft <= 1 
              ? `🚨 דחוף! השובר "${voucher.name}" ${daysLeft === 0 ? 'פוקע היום!' : 'פוקע מחר!'}`
              : `⏰ תזכורת: השובר "${voucher.name}" עומד לפוג בקרוב`;

            const body = `שלום ${member.custom_name || member.full_name || 'משתמש יקר'},

📋 פרטי השובר:
━━━━━━━━━━━━━━━━━━━━
🏷️ שם: ${voucher.name}
💰 שווי: ${value}
${voucher.remaining_amount !== null && voucher.remaining_amount !== undefined ? `💵 יתרה: ${remaining}` : ''}
📅 תאריך פקיעה: ${new Date(voucher.expiry_date).toLocaleDateString('he-IL')}
⏳ ${urgencyText}
${voucher.code ? `🔑 קוד: ${voucher.code}` : ''}
${voucher.category ? `📂 קטגוריה: ${getCategoryName(voucher.category)}` : ''}
${voucher.notes ? `📝 הערות: ${voucher.notes}` : ''}
━━━━━━━━━━━━━━━━━━━━

${daysLeft <= 1 ? '⚠️ זו התראה אחרונה! מומלץ להשתמש בשובר היום!' : 'מומלץ להשתמש בשובר בהקדם כדי לא להפסיד את הערך שלו!'}

---
התראה זו נשלחה ממערכת ניהול השוברים המשפחתי.
לשינוי הגדרות ההתראות, היכנס להגדרות באפליקציה.`;

            try {
              await base44.asServiceRole.integrations.Core.SendEmail({
                to: member.notification_email,
                subject,
                body
              });
              emailsSentTo.push(member.notification_email);
            } catch (emailError) {
              console.error(`Failed to send email to ${member.notification_email}:`, emailError);
            }
          }

          // Record that notification was sent
          if (emailsSentTo.length > 0) {
            await base44.asServiceRole.entities.VoucherNotification.create({
              voucher_id: voucher.id,
              family_id: family.id,
              notification_type: notificationType,
              sent_to: emailsSentTo,
              sent_date: new Date().toISOString()
            });

            notificationsSent.push({
              voucher: voucher.name,
              type: notificationType,
              recipients: emailsSentTo
            });
          }
        }
      }
    }

    return Response.json({ 
      success: true, 
      notificationsSent: notificationsSent.length,
      details: notificationsSent 
    });

  } catch (error) {
    console.error("Error sending notifications:", error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});

function getCategoryName(category) {
  const names = {
    food_drink: "מזון ומשקאות",
    pharmacy: "פארם",
    entertainment: "בילויים",
    fuel: "דלק",
    gifts: "מתנות",
    clothing: "ביגוד",
    attractions: "אטרקציות",
    cash_voucher: "שובר כספי",
    other: "אחר"
  };
  return names[category] || "אחר";
}