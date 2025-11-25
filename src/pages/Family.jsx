import React, { useState, useEffect, useMemo } from "react"; // הוספת useMemo
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Users, Mail, Crown, User as UserIcon, Copy, AlertCircle } from "lucide-react"; 
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// 💡 קונסטנטים של תפקידים לשמירה על עקביות וקריאות
const ROLES = [
  { value: "owner", label: "בעלים", color: "yellow" },
  { value: "admin", label: "מנהל", color: "blue" },
  { value: "editor", label: "עורך", color: "green" },
  { value: "viewer", label: "צופה", color: "gray" },
];

// 💡 פונקציה חיצונית למיפוי תפקיד לבייג'
const getRoleBadgeClass = (role) => {
  switch (role) {
    case 'owner': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    case 'admin': return 'bg-blue-100 text-blue-800 border-blue-200';
    case 'editor': return 'bg-green-100 text-green-800 border-green-200';
    case 'viewer': return 'bg-gray-100 text-gray-800 border-gray-200';
    default: return 'bg-gray-100 text-gray-800 border-gray-200';
  }
};

export default function Family() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("editor");

  // 1. שליפת המשתמש
  const { data: user, isLoading: isUserLoading } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me(),
  });

  // 2. הפניה ליצירת משפחה אם אין ID
  useEffect(() => {
    if (!isUserLoading && user && user.terms_accepted && !user.family_id) {
      navigate(createPageUrl("CreateFamily"), { replace: true });
    }
  }, [user, isUserLoading, navigate]);

  // 3. שליפת קבוצת המשפחה (כמעט ללא שינוי, יעיל)
  const { data: familyGroup, isLoading: isFamilyLoading } = useQuery({
    queryKey: ['family', user?.family_id],
    queryFn: async () => {
      if (!user?.family_id) return null;
      const families = await base44.entities.FamilyGroup.filter({ id: user.family_id });
      return families.length > 0 ? families[0] : null; 
    },
    enabled: !!user?.family_id,
  });

  // 4. שליפת חברים (כמעט ללא שינוי, תוקן בהצלחה)
  const { data: familyMembers, isLoading: isMembersLoading } = useQuery({
    queryKey: ['family-members', user?.family_id],
    queryFn: async () => {
      if (!user?.family_id) return [];
      try {
        // ⭐ ה-filter פה נכון ויעיל
         const members = await base44.entities.User.filter({ family_id: user.family_id });
         return members;
      } catch (e) {
         // ניתן להשתמש ב-toast כאן לשגיאת שליפה
         console.error("Error fetching members", e);
         return [];
      }
    },
    enabled: !!user?.family_id,
  });
  
  // 💡 חישוב הרשאות בצורה נקייה יותר
  const isOwner = user?.family_role === 'owner';
  const isOwnerOrAdmin = isOwner || user?.family_role === 'admin';


  // 5. Mutation: שליחת הזמנה
  const sendInviteMutation = useMutation({
    mutationFn: async ({ email, role }) => {
      if (!familyGroup) throw new Error("Family group not found");
      
      // 1. בדיקת כפילות: מניעת הזמנה למשתמש קיים או הזמנה פתוחה
      const existingUser = familyMembers.find(m => m.email === email);
      if (existingUser) {
        throw new Error("משתמש זה כבר חבר במשפחה.");
      }
      
      const existingInvite = await base44.entities.FamilyInvitation.filter({
        invited_email: email, 
        family_id: user.family_id,
        status: 'pending' 
      });
      if (existingInvite.length > 0) {
        throw new Error("הזמנה פעילה כבר נשלחה למייל זה.");
      }
      
      // 2. יצירת ההזמנה בדאטה-בייס
      const newInvite = await base44.entities.FamilyInvitation.create({
        invited_email: email,
        family_id: user.family_id,
        invited_by: user.email,
        invited_role: role,
        status: 'pending'
      });

      // 3. קריאה לפונקציית השרת (Backend) - שימוש ב-await יעיל יותר לניטור שגיאות
      await base44.functions.sendFamilyInvitationEmail({ 
        invited_email: newInvite.invited_email,
        invited_by_name: user.full_name, // 💡 הוספת שם המזמין לפרמטרים
        family_name: familyGroup.family_name, // 💡 הוספת שם המשפחה לפרמטרים
        role: role
      });
    },
    onSuccess: () => {
      setInviteEmail("");
      setInviteRole("editor");
      queryClient.invalidateQueries({ queryKey: ['family-invitations'] }); 
      toast.success("✉️ ההזמנה נשלחה בהצלחה!");
    },
    onError: (error) => {
      toast.error(`❌ שגיאה: ${error.message || 'נסה שוב מאוחר יותר.'}`);
      console.error("Send Invite Error:", error);
    }
  });
  
  // 6. Mutation: שינוי תפקיד חבר
  const changeMemberRoleMutation = useMutation({
    mutationFn: async ({ memberId, newRole }) => {
      // 💡 שינוי: קבלת ה-ID של החבר כדי לבצע עדכון מהיר וישיר יותר
      
      const member = familyMembers.find(m => m.id === memberId);

      if (!member) {
        throw new Error("חבר משפחה לא נמצא");
      }
      
      if (member.family_role === 'owner' && newRole !== 'owner') {
        throw new Error("לא ניתן לשנות את תפקיד הבעלים ישירות. הבעלות צריכה לעבור למשתמש אחר קודם.");
      }
      
      // עדכון ישיר של המשתמש באמצעות ה-ID שלו
      await base44.entities.User.update(member.id, { family_role: newRole });

    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['family-members'] });
      toast.success("✅ התפקיד עודכן בהצלחה");
    },
    onError: (error) => {
      toast.error(`❌ שגיאה בעדכון התפקיד: ${error.message || 'נסה שוב מאוחר יותר.'}`);
      console.error("Error changing member role:", error);
    }
  });

  // --- Render Logic (ללא שינוי משמעותי, רק יישום השיפורים) ---

  // ... (Render Logic - טעינה והפנייה ל-CreateFamily) ...
  if (isUserLoading) {
    // ... קוד טעינה ...
  }
  if (!user || !user.family_id) {
    return null; 
  }
  if (isFamilyLoading) {
    // ... קוד טעינת נתונים ...
  }
  if (!familyGroup) {
    // ... קוד שגיאה למשפחה שנמחקה ...
  }
  
  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      {/* כותרת המשפחה */}
      <div className="bg-gradient-to-r from-purple-500 to-pink-500 rounded-3xl p-8 shadow-2xl text-white">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">{familyGroup?.family_name}</h1>
            <p className="text-purple-100">
                {isMembersLoading ? "טוען חברים..." : `${familyMembers?.length || 0} חברים במשפחה`}
            </p>
            {isOwnerOrAdmin && (
              <p className="text-purple-100 text-sm mt-1">
                קוד הזמנה: <span className="font-mono text-white/80">{familyGroup?.invite_code || familyGroup?.id}</span>
              </p>
            )}
          </div>
        </div>
      </div>

      {/* הזמנת בן משפחה - מוצג רק לבעלים/אדמין */}
      {isOwnerOrAdmin && (
        {/* ... קוד לכרטיס ההזמנה (ללא שינוי מהותי) ... */}
      )}

      {/* רשימת חברי המשפחה */}
      <Card className="border-none shadow-lg">
        <CardHeader>
          <CardTitle className="text-right">חברי המשפחה</CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="space-y-3">
            {isMembersLoading ? (
                 <p className="text-center text-gray-500">טוען רשימת חברים...</p>
            ) : familyMembers?.map((member) => (
              <div
                key={member.id} // 💡 שימוש ב-ID כ-Key במקום המייל (טוב יותר)
                className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200"
              >
                {/* ... פרטי חבר (ללא שינוי) ... */}
                <div className="flex items-center gap-2">
                  {isOwner && member.id !== user.id && member.family_role !== 'owner' ? ( // 💡 רק ה-Owner יכול לשנות תפקיד
                    <Select
                      value={member.family_role || 'viewer'}
                      onValueChange={(newRole) => changeMemberRoleMutation.mutate({ 
                        memberId: member.id, // 💡 מעבירים ID במקום מייל
                        newRole 
                      })}
                      disabled={changeMemberRoleMutation.isPending}
                    >
                      <SelectTrigger className="w-32 h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {/* מציג רק תפקידים נמוכים מה-Owner */}
                        {ROLES.filter(r => r.value !== 'owner').map(role => (
                          <SelectItem key={role.value} value={role.value}>{role.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <Badge className={getRoleBadgeClass(member.family_role)}>
                      {member.family_role === 'owner' && (<><Crown className="w-3 h-3 ml-1" />בעלים</>)}
                      {member.family_role === 'admin' && 'מנהל'}
                      {member.family_role === 'editor' && 'עורך'}
                      {member.family_role === 'viewer' && 'צופה'}
                      {!member.family_role && 'חבר'}
                    </Badge>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* כרטיס מידע נוסף (ללא שינוי מהותי) */}
      {/* ... */}
    </div>
  );
}