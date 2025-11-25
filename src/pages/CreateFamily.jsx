import React, { useState, useEffect, useMemo } from "react"; // הוספת useMemo
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Users, Plus, Mail } from "lucide-react";
import { toast } from "sonner";

// הפונקציה ליצירת קוד הזמנה אקראי (ניתן להעביר ל-utils אם בשימוש חוזר)
const generateInviteCode = () => Math.random().toString(36).substring(2, 10).toUpperCase();

export default function CreateFamily() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  // שמירת השם כפי שהמשתמש מקליד
  const [familyName, setFamilyName] = useState(""); 
  // שמירת המייל להצטרפות
  const [invitationEmail, setInvitationEmail] = useState(""); 

  // --- 1. שליפת פרטי המשתמש ---
  const { data: user, isLoading: isUserLoading } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me(),
  });

  // 💡 שיפור: השם הדיפולטיבי של המשפחה מחושב רק פעם אחת
  const defaultFamilyName = useMemo(() => {
    return `המשפחה של ${user?.full_name || 'שלי'}`;
  }, [user?.full_name]);

  // --- 2. ניתוב (Routing) ---
  useEffect(() => {
    // אם יש משתמש ומשפחה ID, נווט מיד לדשבורד
    if (user?.family_id) {
      navigate(createPageUrl("Dashboard"), { replace: true });
    }
  }, [user?.family_id, navigate]);

  // --- 3. Mutation: יצירת משפחה ---
  const createFamilyMutation = useMutation({
    mutationFn: async (name) => {
      if (!user || !user.email) throw new Error("נתוני משתמש אינם זמינים.");

      // 1. יצירת קבוצת המשפחה ב-DB
      const family = await base44.entities.FamilyGroup.create({
        family_name: name,
        created_by: user.email,
        invite_code: generateInviteCode(), // קוד הזמנה ייחודי
      });

      // 2. שיוך המשתמש לקבוצה החדשה
      await base44.auth.updateMe({
        family_id: family.id,
        family_role: 'owner', // יוצר המשפחה הוא ה-Owner
      });

      return family;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user'] });
      // אין צורך לנווט כאן, ה-useEffect יטפל בניווט לאחר עדכון הקווארי
      toast.success("🥳 המשפחה נוצרה בהצלחה! אתה הבעלים.");
    },
    onError: (error) => {
      toast.error(`⚠️ שגיאה ביצירת משפחה: ${error.message}`);
      console.error("Create Family Error:", error);
    },
  });

  // --- 4. Mutation: הצטרפות באמצעות מייל (אימות הזמנה) ---
  const joinByEmailMutation = useMutation({
    mutationFn: async (email) => {
      if (!user || !user.email) throw new Error("נתוני משתמש אינם זמינים.");
      
      // 1. חיפוש הזמנות ממתינות למייל שהוזן
      const invitations = await base44.entities.FamilyInvitation.filter({
        invited_email: email,
        status: 'pending'
      });

      if (invitations.length === 0) {
        throw new Error("לא נמצאה הזמנה פעילה למייל זה. ודא שהוזמנת.");
      }

      const invitation = invitations[0];
      
      // 2. עדכון סטטוס ההזמנה ל'accepted'
      await base44.entities.FamilyInvitation.update(invitation.id, { status: 'accepted' });

      // 3. שיוך המשתמש למשפחה ולתפקיד מההזמנה
      await base44.auth.updateMe({
        family_id: invitation.family_id,
        family_role: invitation.invited_role || 'viewer', // ברירת מחדל ל-viewer
      });

      return invitation;
    },
    onSuccess: (invitation) => {
      queryClient.invalidateQueries({ queryKey: ['user'] });
      toast.success(`✅ הצטרפת למשפחה בהצלחה! תפקידך: ${invitation.invited_role || 'צופה'}.`);
      // אין צורך לנווט כאן, ה-useEffect יטפל בניווט
    },
    onError: (error) => {
      toast.error(`❌ שגיאה בהצטרפות: ${error.message || 'נסה שוב מאוחר יותר.'}`);
      console.error("Join Family Error:", error);
    },
  });

  // --- 5. Render: טעינה וממשק משתמש ---
  if (isUserLoading || !user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-16 h-16 border-4 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-violet-50 via-purple-50 to-pink-50 p-4">
      <div className="max-w-2xl w-full space-y-6">
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-gradient-to-br from-violet-500 to-purple-600 rounded-3xl flex items-center justify-center mx-auto mb-4 shadow-xl">
            <Users className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">ברוכים הבאים!</h1>
          <p className="text-gray-600">צור משפחה חדשה או הצטרף למשפחה קיימת</p>
        </div>

        {/* יצירת משפחה חדשה */}
        <Card className="border-none shadow-2xl">
          <CardHeader className="bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-t-2xl">
            <CardTitle className="flex items-center gap-2 text-right">
              <Plus className="w-5 h-5" />
              צור משפחה חדשה
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="space-y-4">
              <p className="text-sm text-gray-600 text-right">
                צור משפחה חדשה ותהיה הבעלים שלה. תוכל להזמין חברי משפחה מאוחר יותר.
              </p>
              <div className="space-y-2">
                <Label htmlFor="familyName" className="text-right block">שם המשפחה</Label>
                <Input
                  id="familyName"
                  value={familyName}
                  onChange={(e) => setFamilyName(e.target.value)}
                  placeholder={defaultFamilyName}
                  className="text-right"
                  dir="rtl"
                />
              </div>
              <Button
                onClick={() => createFamilyMutation.mutate(familyName || defaultFamilyName)}
                disabled={createFamilyMutation.isPending}
                className="w-full bg-gradient-to-r from-violet-500 to-purple-600"
                size="lg"
              >
                {createFamilyMutation.isPending ? "יוצר משפחה..." : "צור משפחה"}
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="text-center text-gray-500">
          <p>או</p>
        </div>

        {/* הצטרפות למשפחה קיימת */}
        <Card className="border-none shadow-2xl">
          <CardHeader className="bg-gradient-to-r from-sky-500 to-teal-500 text-white rounded-t-2xl">
            <CardTitle className="flex items-center gap-2 text-right">
              <Mail className="w-5 h-5" />
              הצטרף למשפחה קיימת
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="space-y-4">
              <p className="text-sm text-gray-600 text-right">
                אם קיבלת הזמנה למשפחה, הזן את כתובת המייל שלך (או השאר ריק) כדי להצטרף.
              </p>
              <div className="space-y-2">
                <Label htmlFor="invitationEmail" className="text-right block">המייל שלך</Label>
                <Input
                  id="invitationEmail"
                  type="email"
                  value={invitationEmail}
                  onChange={(e) => setInvitationEmail(e.target.value)}
                  placeholder={user.email}
                  className="text-right"
                  dir="ltr"
                />
              </div>
              <Button
                onClick={() => joinByEmailMutation.mutate(invitationEmail || user.email)}
                disabled={joinByEmailMutation.isPending}
                className="w-full bg-gradient-to-r from-sky-500 to-teal-500"
                size="lg"
              >
                {joinByEmailMutation.isPending ? "מצטרף..." : "הצטרף למשפחה"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}