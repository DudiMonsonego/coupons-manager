import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    
    // קבלת הנתונים מהבקשה
    const { invitation_id } = await req.json();
    
    if (!invitation_id) {
      return Response.json({ error: 'Missing invitation_id' }, { status: 400 });
    }

    // שליפת ההזמנה
    const invitations = await base44.asServiceRole.entities.FamilyInvitation.filter({ 
      id: invitation_id 
    });
    
    if (invitations.length === 0) {
      return Response.json({ error: 'Invitation not found' }, { status: 404 });
    }

    const invitation = invitations[0];

    // שליפת שם המשפחה
    const families = await base44.asServiceRole.entities.FamilyGroup.filter({ 
      id: invitation.family_id 
    });
    const familyName = families.length > 0 ? families[0].family_name : "המשפחה";

    // המרת התפקיד לעברית
    const roleMap = {
      admin: 'מנהל',
      editor: 'עורך',
      viewer: 'צופה',
      member: 'חבר'
    };
    const hebrewRole = roleMap[invitation.invited_role] || 'חבר';

    // שליחת המייל
    await base44.asServiceRole.integrations.Core.SendEmail({
      to: invitation.invited_email,
      subject: `הוזמנת להצטרף למשפחה "${familyName}"`,
      body: `
שלום,

הוזמנת להצטרף לקבוצה המשפחתית "${familyName}" באפליקציית ניהול השוברים.
הוזמנת על ידי: ${invitation.invited_by}
תפקידך במשפחה: ${hebrewRole}

איך מצטרפים?
1. התחבר לאפליקציה עם כתובת האימייל הזו: ${invitation.invited_email}
2. המערכת תזהה את ההזמנה ותצרף אותך אוטומטית למשפחה

בברכה,
צוות ניהול שוברים
      `
    });

    return Response.json({ 
      success: true, 
      message: 'Email sent successfully' 
    });

  } catch (error) {
    console.error('Error sending invitation email:', error);
    return Response.json({ 
      error: error.message 
    }, { status: 500 });
  }
});