import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    // Get all users with notification settings
    const users = await base44.asServiceRole.entities.User.list();
    
    const today = new Date();
    const notificationsSent = [];

    for (const user of users) {
      if (!user.notification_email || !user.family_id) continue;

      // Get user's vouchers
      const vouchers = await base44.asServiceRole.entities.Voucher.filter({
        family_id: user.family_id,
        is_archived: false
      });

      // Determine days threshold based on frequency
      let daysThreshold = 7;
      if (user.notification_frequency === 'day') daysThreshold = 1;
      else if (user.notification_frequency === 'month') daysThreshold = 30;

      // Filter expiring vouchers
      const expiringVouchers = vouchers.filter(v => {
        if (v.status === 'fully_used' || v.status === 'expired') return false;
        const expiryDate = new Date(v.expiry_date);
        const daysLeft = Math.ceil((expiryDate - today) / (1000 * 60 * 60 * 24));
        return daysLeft >= 0 && daysLeft <= daysThreshold;
      });

      if (expiringVouchers.length === 0) continue;

      // Build email content
      const vouchersList = expiringVouchers.map(v => {
        const expiryDate = new Date(v.expiry_date);
        const daysLeft = Math.ceil((expiryDate - today) / (1000 * 60 * 60 * 24));
        const value = v.value || (v.value_numeric ? `₪${v.value_numeric}` : 'לא צוין');
        return `• ${v.name} - שווי: ${value} - ${daysLeft === 0 ? 'פוקע היום!' : daysLeft === 1 ? 'פוקע מחר!' : `פוקע בעוד ${daysLeft} ימים`}`;
      }).join('\n');

      const subject = `⏰ התראה: ${expiringVouchers.length} שוברים עומדים לפוג תוקף`;
      
      const body = `שלום ${user.custom_name || user.full_name || 'משתמש יקר'},

יש לך ${expiringVouchers.length} שוברים שעומדים לפוג תוקף בקרוב:

${vouchersList}

מומלץ להשתמש בהם בהקדם כדי לא להפסיד את הערך שלהם!

---
התראה זו נשלחה ממערכת ניהול השוברים שלך.
לשינוי הגדרות ההתראות, היכנס להגדרות באפליקציה.`;

      await base44.asServiceRole.integrations.Core.SendEmail({
        to: user.notification_email,
        subject,
        body
      });

      notificationsSent.push({
        email: user.notification_email,
        vouchersCount: expiringVouchers.length
      });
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