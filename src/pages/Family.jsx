import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Users, Mail, Crown, User as UserIcon, Copy } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function Family() {
  const queryClient = useQueryClient();
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("editor");

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me(),
  });

  const { data: familyGroup } = useQuery({
    queryKey: ['family', user?.family_id],
    queryFn: async () => {
      if (!user?.family_id) return null;
      const families = await base44.entities.FamilyGroup.filter({ id: user.family_id });
      return families[0];
    },
    enabled: !!user?.family_id,
  });

  const { data: familyMembers } = useQuery({
    queryKey: ['family-members', user?.family_id],
    queryFn: async () => {
      if (!user?.family_id) return [];
      const users = await base44.entities.User.list();
      return users.filter(u => u.family_id === user.family_id);
    },
    enabled: !!user?.family_id,
  });

  useEffect(() => {
    const initializeFamily = async () => {
      if (!user || user.family_id) return;

      try {
        const invitations = await base44.entities.FamilyInvitation.filter({
          invited_email: user.email,
          status: 'pending'
        });

        if (invitations.length > 0) {
          const invitation = invitations[0];
          await base44.entities.FamilyInvitation.update(invitation.id, { status: 'accepted' });
          
          const roleToAssign = invitation.invited_role || 'member';
          await base44.auth.updateMe({
            family_id: invitation.family_id,
            family_role: roleToAssign,
          });
          
          queryClient.invalidateQueries({ queryKey: ['user'] });
          queryClient.invalidateQueries({ queryKey: ['family'] });
          toast.success(`הצטרפת למשפחה!`);
          return;
        }

        const familyName = `המשפחה של ${user.custom_name || user.full_name || 'משתמש'}`;
        const family = await base44.entities.FamilyGroup.create({
          family_name: familyName,
          created_by: user.email,
          invite_code: Math.random().toString(36).substring(2, 10).toUpperCase(),
        });

        await base44.auth.updateMe({
          family_id: family.id,
          family_role: 'owner', 
        });

        queryClient.invalidateQueries({ queryKey: ['user'] });
        queryClient.invalidateQueries({ queryKey: ['family'] });
        toast.success("משפחה נוצרה!");
      } catch (error) {
        console.error("Error initializing family:", error);
      }
    };

    initializeFamily();
  }, [user, queryClient]);

  const sendInviteMutation = useMutation({
    mutationFn: async ({ email, role }) => {
      await base44.entities.FamilyInvitation.create({
        invited_email: email,
        family_id: user.family_id,
        invited_by: user.email,
        invited_role: role,
        status: 'pending'
      });

      await base44.integrations.Core.SendEmail({
        to: email,
        subject: `הוזמנת להצטרף למשפחה "${familyGroup.family_name}"`,
        body: `
שלום,

הוזמנת להצטרף לקבוצה המשפחתית "${familyGroup.family_name}" באפליקציית ניהול השוברים.
תפקידך במשפחה: ${role === 'admin' ? 'מנהל' : role === 'editor' ? 'עורך' : 'צופה'}

כדי להצטרף:
1. התחבר לאפליקציה עם כתובת האימייל הזו: ${email}
2. המערכת תזהה את ההזמנה ותצרף אותך אוטומטית למשפחה

בברכה,
צוות ניהול שוברים
        `
      });
    },
    onSuccess: () => {
      setInviteEmail("");
      setInviteRole("editor");
      toast.success("ההזמנה נשלחה בהצלחה!");
    },
    onError: (error) => {
      toast.error("שגיאה בשליחת ההזמנה");
      console.error(error);
    }
  });

  const changeMemberRoleMutation = useMutation({
    mutationFn: async ({ memberEmail, newRole }) => {
      const members = await base44.entities.User.list();
      const member = members.find(m => m.email === memberEmail && m.family_id === user.family_id);

      if (member) {
        if (member.family_role === 'owner' && newRole !== 'owner') {
          throw new Error("לא ניתן לשנות את תפקיד הבעלים ישירות.");
        }
        await base44.entities.User.update(member.id, { family_role: newRole });
      } else {
        throw new Error("חבר משפחה לא נמצא.");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['family-members'] });
      toast.success("התפקיד עודכן בהצלחה");
    },
    onError: (error) => {
      toast.error(`שגיאה בעדכון התפקיד: ${error.message || 'נסה שוב מאוחר יותר.'}`);
      console.error("Error changing member role:", error);
    }
  });

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-16 h-16 border-4 border-sky-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user.family_id || !familyGroup) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-sky-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">מקים את המשפחה שלך...</p>
        </div>
      </div>
    );
  }

  const isOwnerOrAdmin = ['owner', 'admin'].includes(user?.family_role);

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      <div className="bg-gradient-to-r from-purple-500 to-pink-500 rounded-3xl p-8 shadow-2xl text-white">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">{familyGroup?.family_name}</h1>
            <p className="text-purple-100">{familyMembers?.length || 0} חברים במשפחה</p>
          </div>
        </div>
      </div>

      {isOwnerOrAdmin && (
        <Card className="border-none shadow-lg">
          <CardHeader className="bg-gradient-to-r from-sky-500 to-teal-500 text-white rounded-t-2xl">
            <CardTitle className="flex items-center gap-2 text-right">
              <Mail className="w-5 h-5" />
              הזמן בן משפחה
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="space-y-4">
              <p className="text-sm text-gray-600 text-right">
                שלח הזמנה לבן משפחה חדש. בחר את התפקיד המתאים לפי ההרשאות הנדרשות.
              </p>
              
              <div className="space-y-2">
                <Label className="text-right block">תפקיד</Label>
                <Select value={inviteRole} onValueChange={setInviteRole}>
                  <SelectTrigger className="border-sky-200">
                    <SelectValue placeholder="בחר תפקיד" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">מנהל - יכול להזמין, לערוך ולמחוק</SelectItem>
                    <SelectItem value="editor">עורך - יכול להוסיף ולערוך שוברים</SelectItem>
                    <SelectItem value="viewer">צופה - רק צפייה</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col md:flex-row gap-2">
                <Input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="הזן כתובת אימייל"
                  className="border-sky-200 text-right flex-1"
                  dir="rtl"
                />
                <Button
                  onClick={() => sendInviteMutation.mutate({ email: inviteEmail, role: inviteRole })}
                  disabled={!inviteEmail.trim() || sendInviteMutation.isPending}
                  className="bg-sky-500 whitespace-nowrap"
                >
                  {sendInviteMutation.isPending ? "שולח..." : "שלח הזמנה"}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="border-none shadow-lg">
        <CardHeader>
          <CardTitle className="text-right">חברי המשפחה</CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="space-y-3">
            {familyMembers?.map((member) => (
              <div
                key={member.email}
                className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-10 h-10 bg-gradient-to-br from-sky-400 to-teal-500 rounded-full flex items-center justify-center flex-shrink-0">
                    <UserIcon className="w-5 h-5 text-white" />
                  </div>
                  <div className="min-w-0 flex-1 text-right">
                    <p className="font-medium text-gray-800 truncate">
                      {member.custom_name || member.full_name}
                    </p>
                    <p className="text-sm text-gray-500 truncate">{member.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {user?.family_role === 'owner' && member.email !== user.email ? (
                    <Select
                      value={member.family_role}
                      onValueChange={(newRole) => changeMemberRoleMutation.mutate({ 
                        memberEmail: member.email, 
                        newRole 
                      })}
                      disabled={changeMemberRoleMutation.isPending || member.family_role === 'owner'}
                    >
                      <SelectTrigger className="w-32 h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="admin">מנהל</SelectItem>
                        <SelectItem value="editor">עורך</SelectItem>
                        <SelectItem value="viewer">צופה</SelectItem>
                      </SelectContent>
                    </Select>
                  ) : (
                    <Badge className={
                      member.family_role === 'owner' ? 'bg-yellow-100 text-yellow-800 border-yellow-200' :
                      member.family_role === 'admin' ? 'bg-blue-100 text-blue-800 border-blue-200' :
                      member.family_role === 'editor' ? 'bg-green-100 text-green-800 border-green-200' :
                      member.family_role === 'viewer' ? 'bg-gray-100 text-gray-800 border-gray-200' :
                      'bg-gray-100 text-gray-800 border-gray-200'
                    }>
                      {member.family_role === 'owner' && (
                        <>
                          <Crown className="w-3 h-3 ml-1" />
                          בעלים
                        </>
                      )}
                      {member.family_role === 'admin' && 'מנהל'}
                      {member.family_role === 'editor' && 'עורך'}
                      {member.family_role === 'viewer' && 'צופה'}
                      {!['owner', 'admin', 'editor', 'viewer'].includes(member.family_role) && 'חבר'}
                    </Badge>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="border-none shadow-lg">
        <CardHeader className="bg-gray-800 text-white rounded-t-2xl">
          <CardTitle className="text-right">הסבר על תפקידים</CardTitle>
        </CardHeader>
        <CardContent className="p-6 space-y-4 text-right">
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200 mt-1">
                <Crown className="w-3 h-3 ml-1" />
                בעלים
              </Badge>
              <div className="flex-1">
                <p className="font-medium">הרשאות מלאות</p>
                <p className="text-sm text-gray-600">יכול לעשות הכל, לרבות שינוי תפקידים</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Badge className="bg-blue-100 text-blue-800 border-blue-200 mt-1">מנהל</Badge>
              <div className="flex-1">
                <p className="font-medium">הרשאות ניהול</p>
                <p className="text-sm text-gray-600">יכול להזמין חברים, להוסיף, לערוך ולמחוק שוברים</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Badge className="bg-green-100 text-green-800 border-green-200 mt-1">עורך</Badge>
              <div className="flex-1">
                <p className="font-medium">הרשאות עריכה</p>
                <p className="text-sm text-gray-600">יכול להוסיף ולערוך שוברים, אבל לא למחוק או להזמין</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Badge className="bg-gray-100 text-gray-800 border-gray-200 mt-1">צופה</Badge>
              <div className="flex-1">
                <p className="font-medium">צפייה בלבד</p>
                <p className="text-sm text-gray-600">יכול רק לצפות בשוברים ללא אפשרות עריכה</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-none shadow-lg">
        <CardHeader className="bg-gray-800 text-white rounded-t-2xl">
          <CardTitle className="text-right">מידע נוסף</CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="space-y-3 text-right">
            <div>
              <Label className="text-gray-600">התפקיד שלך במשפחה</Label>
              <p className="text-lg font-medium mt-1">
                {user?.family_role === 'owner' && 'בעל הבית'}
                {user?.family_role === 'admin' && 'מנהל משפחה'}
                {user?.family_role === 'editor' && 'עורך'}
                {user?.family_role === 'viewer' && 'צופה'}
                {!['owner', 'admin', 'editor', 'viewer'].includes(user?.family_role) && 'חבר משפחה'}
              </p>
            </div>
            {isOwnerOrAdmin && (
              <div>
                <Label className="text-gray-600">קוד המשפחה (לשיתוף)</Label>
                <div className="flex gap-2 mt-1">
                  <Input
                    value={familyGroup?.invite_code || familyGroup?.id || ""}
                    readOnly
                    className="font-mono bg-gray-50 text-right"
                    dir="ltr"
                  />
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => {
                      navigator.clipboard.writeText(familyGroup?.invite_code || familyGroup?.id || "");
                      toast.success("הקוד הועתק ללוח");
                    }}
                  >
                    <Copy className="w-4 h-4" />
                  </Button>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  ניתן גם לשתף את הקוד ישירות עם בני משפחה
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}