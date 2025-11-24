import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    // 1. אתחול הקליינט
    const base44 = createClientFromRequest(req);

    // 2. קבלת ה-ID מהבקשה
    const { invitation_id } = await req.json();

    if (!invitation_id) {
      return Response.json({ error: 'Missing invitation_id' }, { status: 400 });
    }

    // 3. שליפת ההזמנה (עם הרשאות אדמין - asServiceRole)
    const invitations = await base44.asServiceRole.entities.FamilyInvitation.filter({
      id: invitation_id
    });

    if (invitations.length === 0) {
      return Response.json({ error: 'Invitation not found' }, { status: 404 });
    }

    const invitation = invitations[0];

    // 4. שליפת שם המשפחה
    const families = await base44.asServiceRole.entities.FamilyGroup.filter({
      id: invitation.family_id
    });
    
    const familyName = families.length > 0 ? families[0].family_name : "המשפחה";

    // 5. המרת תפקיד לעברית
    const roleMap = { admin: 'מנהל', editor: 'עורך', viewer: 'צופה' };
    const hebrewRole = roleMap[invitation.invited_role] || 'חבר';

    // 6. שליחת האימייל
    await base44.asServiceRole.integrations.Core.SendEmail({
      to: invitation.invited_email,
      subject: `הוזמנת להצטרף למשפחה "${familyName}"`,
      body: `
        <div dir="rtl" style="font-family: Arial, sans-serif; text-align: right;">
          <h2>שלום!</h2>
          <p>הוזמנת להצטרף לקבוצה המשפחתית <strong>"${familyName}"</strong>.</p>
          <p>הוזמנת על ידי: ${invitation.invited_by}</p>
          <p>תפקידך: <strong>${hebrewRole}</strong></p>
          <hr/>
          <p>כדי להצטרף, התחבר לאפליקציה עם המייל: ${invitation.invited_email}</p>
        </div>
      `
    });

    return Response.json({ success: true });

  } catch (error) {
    console.error("Error sending email:", error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});