import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    // קבלת כתובת המייל מה-Body במקום ה-ID
    const { invited_email } = await req.json();

    if (!invited_email) {
      return Response.json({ error: 'Missing invited_email' }, { status: 400 });
    }

    // 1. שליפת רשומת ההזמנה באמצעות המייל
    const invitations = await base44.asServiceRole.entities.FamilyInvitation.filter({
      invited_email: invited_email // החיפוש מתבצע לפי המייל
    });

    if (invitations.length === 0) {
      return Response.json({ error: 'Invitation not found' }, { status: 404 });
    }

    const invitation = invitations[0];

    // 2. שליפת פרטי המשפחה (כדי לקבל את השם)
    const families = await base44.asServiceRole.entities.FamilyGroup.filter({
      id: invitation.family_id
    });

    const familyGroup = families[0];

    // 3. יצירת גוף המייל
    const roleMap = {
      'admin': 'מנהל',
      'editor': 'עורך',
      'viewer': 'צופה',
      'member': 'חבר' // הוספתי member לוודאות
    };
    const roleText = roleMap[invitation.invited_role] || 'חבר';
    
    const subject = `הוזמנת להצטרף למשפחה "${familyGroup.family_name}"`;
    const body = `
שלום,

הוזמנת להצטרף לקבוצה המשפחתית "${familyGroup.family_name}" באפליקציה.
תפקידך במשפחה: ${roleText}

כדי להצטרף:
1. המייל איתו עליך להתחבר הוא: ${invitation.invited_email}

בברכה,
צוות ניהול שוברים
    `;

    // 4. שליחת המייל באמצעות השירות המובנה של Base44
    await base44.asServiceRole.integrations.Core.SendEmail({
      to: invitation.invited_email,
      subject: subject,
      body: body,
      // כדאי להוסיף כתובת שולח מוגדרת אם Base44 דורש: from: 'noreply@yourdomain.com'
    });

    // 5. עדכון סטטוס ההזמנה ל-Sent באמצעות ה-ID שקיבלנו מהשליפה
    await base44.asServiceRole.entities.FamilyInvitation.update(invitation.id, {
      status: 'sent', // עדכון הסטטוס מ-pending ל-sent
    });

    return Response.json({ status: 'ok', message: 'Email sent successfully' });

  } catch (error) {
    console.error("שגיאה בפונקציה sendFamilyInvitationEmail:", error.message);
    // החזרת שגיאה ברורה במקרה של כשל
    return Response.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
});