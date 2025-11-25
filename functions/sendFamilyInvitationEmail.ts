import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    // קבלת כתובת המייל מה־Body
    const { invited_email } = await req.json();
    if (!invited_email) {
      return Response.json({ error: "Missing invited_email" }, { status: 400 });
    }

    // שליפת רשומת הזמנה לפי מייל
    const invitation = await base44.asServiceRole.entities.FamilyInvitation.findOne({
      invited_email: invited_email
    });

    if (!invitation) {
      return Response.json({ error: "Invitation not found" }, { status: 404 });
    }

    // שליפת פרטי המשפחה לפי family_id
    const familyGroup = await base44.asServiceRole.entities.FamilyGroup.findOne({
      id: invitation.family_id
    });

    if (!familyGroup) {
      return Response.json({ error: "Family Group not found for invitation" }, { status: 404 });
    }

    // מיפוי תפקיד לקריאה אנושית
    const roleMap = {
      admin: "מנהל",
      editor: "עורך",
      viewer: "צופה",
      member: "חבר"
    };

    const roleText = roleMap[invitation.invited_role] || "חבר";

    // קישור הצטרפות (תשנה ברגע שיהיה קישור אמיתי)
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

    // שליחת המייל באמצעות Base44 Core.SendEmail
    await base44.asServiceRole.integrations.Core.SendEmail({
      to: invitation.invited_email,
      subject,
      body
    });

    // עדכון ההזמנה ל־sent
    await base44.asServiceRole.entities.FamilyInvitation.update(invitation.id, {
      status: "sent"
    });

    return Response.json({ status: "ok", message: "Email sent successfully" });

  } catch (error) {
    console.error("שגיאה בפונקציה sendFamilyInvitationEmail:", error?.message);
    return Response.json(
      { error: error?.message || "Internal Server Error" },
      { status: 500 }
    );
  }
});
