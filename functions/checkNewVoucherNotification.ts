import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

// This function checks if a newly added voucher needs immediate notification
// Call this after creating a voucher
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { voucher_id } = await req.json();

    if (!voucher_id) {
      return Response.json({ error: 'voucher_id is required' }, { status: 400 });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Get the voucher
    const vouchers = await base44.asServiceRole.entities.Voucher.filter({ id: voucher_id });
    const voucher = vouchers[0];

    if (!voucher) {
      return Response.json({ error: 'Voucher not found' }, { status: 404 });
    }

    const expiryDate = new Date(voucher.expiry_date);
    expiryDate.setHours(23, 59, 59, 999);
    const daysLeft = Math.ceil((expiryDate - today) / (1000 * 60 * 60 * 24));

    // Get family members with notifications
    const familyMembers = await base44.asServiceRole.entities.User.filter({
      family_id: voucher.family_id
    });

    const membersWithNotifications = familyMembers.filter(m => m.notification_email);
    
    if (membersWithNotifications.length === 0) {
      return Response.json({ success: true, message: 'No members with notifications', sent: false });
    }

    const emailsSentTo = [];
    let shouldSendImmediate = false;

    for (const member of membersWithNotifications) {
      // Check member's notification threshold
      const memberThreshold = member.notification_frequency === 'day' ? 1 :
                              member.notification_frequency === 'week' ? 7 : 30;

      // If voucher expires within member's threshold, send immediate notification
      if (daysLeft <= memberThreshold && daysLeft >= 0) {
        shouldSendImmediate = true;

        const value = voucher.value || (voucher.value_numeric ? `₪${voucher.value_numeric}` : 'לא צוין');
        
        const urgencyText = daysLeft === 0 ? '⚠️ פוקע היום!' :
                           daysLeft === 1 ? '⚠️ פוקע מחר!' :
                           daysLeft <= 7 ? `⚠️ פוקע בעוד ${daysLeft} ימים בלבד!` :
                           `פוקע בעוד ${daysLeft} ימים`;

        const subject = `🆕 שובר חדש נוסף - "${voucher.name}" - ${urgencyText}`;

        const body = `שלום ${member.custom_name || member.full_name || 'משתמש יקר'},

🆕 שובר חדש נוסף למשפחה שעומד לפוג בקרוב!

📋 פרטי השובר:
━━━━━━━━━━━━━━━━━━━━
🏷️ שם: ${voucher.name}
💰 שווי: ${value}
📅 תאריך פקיעה: ${new Date(voucher.expiry_date).toLocaleDateString('he-IL')}
⏳ ${urgencyText}
${voucher.code ? `🔑 קוד: ${voucher.code}` : ''}
${voucher.category ? `📂 קטגוריה: ${getCategoryName(voucher.category)}` : ''}
${voucher.notes ? `📝 הערות: ${voucher.notes}` : ''}
━━━━━━━━━━━━━━━━━━━━

⚡ זוהי התראה מיידית כי השובר פוקע בתוך טווח ההתראות שהגדרת (${memberThreshold === 1 ? 'יום' : memberThreshold === 7 ? 'שבוע' : 'חודש'}).

מומלץ להשתמש בשובר בהקדם!

---
התראה זו נשלחה ממערכת ניהול השוברים המשפחתי.`;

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
    }

    // Record immediate notification
    if (emailsSentTo.length > 0) {
      await base44.asServiceRole.entities.VoucherNotification.create({
        voucher_id: voucher.id,
        family_id: voucher.family_id,
        notification_type: 'immediate',
        sent_to: emailsSentTo,
        sent_date: new Date().toISOString()
      });
    }

    return Response.json({ 
      success: true, 
      sent: emailsSentTo.length > 0,
      recipients: emailsSentTo,
      daysLeft
    });

  } catch (error) {
    console.error("Error checking new voucher notification:", error);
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