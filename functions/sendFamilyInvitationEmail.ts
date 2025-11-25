import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    // קבלת כתובת המייל מה-Body
    const { invited_email } = await req.json();

    if (!invited_email) {
      return Response.json({ error: 'Missing invited_email' }, { status: 400 });
    }

    // 1. שליפת רשומת ההזמנה באמצעות המייל (שימוש ב-findOne)
    const invitation = await base44.asServiceRole.entities.FamilyInvitation.findOne({
      invited_email: invited_email // החיפוש מתבצע לפי המייל
    });

    if (!invitation) {
      return Response.json({ error: 'Invitation not found' }, { status: 404 });
    }

    // 2. שליפת פרטי המשפחה (כדי לקבל את השם - שימוש ב-findOne)
    const familyGroup = await base44.asServiceRole.entities.FamilyGroup.findOne({
      id: invitation.family_id
    });

    if (!familyGroup) {
      return Response.json({ error: 'Family Group not found for invitation' }, { status: 404 });
    }

    // 3. יצירת גוף המייל
    const roleMap = {
      'admin': 'מנהל',
      'editor': 'עורך',
      'viewer': 'צופה',
      'member': 'חבר' 
    };
    const roleText = roleMap[invitation.invited_role] || 'חבר';
    
    // מומלץ ליצור משתנה לקישור ההצטרפות בפועל 
    // const joinLink = `https://your-app.com/join?id=${invitation.id}`; 
    const joinLinkPlaceholder = "בקישור שתקבל באפליקציה";

    const subject = `הוזמנת להצטרף למשפחה "${familyGroup.family_name}"`;
    const body = `
שלום,

הוזמנת להצטרף לקבוצה המשפחתית "${familyGroup.family_name}" באפליקציה.
תפקידך במשפחה: **${roleText}**

כדי להצטרף:
1. המייל איתו עליך להתחבר הוא: **${invitation.invited_email}**
2. אנא לחץ על ${joinLinkPlaceholder}

בברכה,
צוות ניהול שוברים
    `;

    // 4. שליחת המייל באמצעות השירות המובנה של Base44
    await base44.asServiceRole.integrations.Core.SendEmail({
      to: invitation.invited_email,
      subject: subject,
      body: body
    });

    // 5. עדכון סטטוס ההזמנה ל-Sent
    await base44.asServiceRole.entities.FamilyInvitation.update(invitation.id, {
      status: 'sent' 
    });

    return Response.json({ status: 'ok', message: 'Email sent successfully' });

  } catch (error) {
    console.error("שגיאה בפונקציה sendFamilyInvitationEmail:", error.message);
    // החזרת שגיאה ברורה במקרה של כשל
    return Response.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
});