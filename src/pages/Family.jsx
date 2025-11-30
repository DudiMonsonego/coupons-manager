import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Users, Mail, Crown, User as UserIcon, Copy, AlertCircle, ChevronLeft, Trash2 } from "lucide-react";
import MemberProfileDialog from "../components/family/MemberProfileDialog"; 
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const ROLES = [
  { value: "owner", label: "בעלים" },
  { value: "admin", label: "מנהל" },
  { value: "editor", label: "עורך" },
  { value: "viewer", label: "צופה" },
];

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
  const [selectedMember, setSelectedMember] = useState(null);

  const { data: user, isLoading: isUserLoading } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me(),
  });

  useEffect(() => {
    if (!isUserLoading && user && user.terms_accepted && !user.family_id) {
      navigate(createPageUrl("CreateFamily"), { replace: true });
    }
  }, [user, isUserLoading, navigate]);

  const { data: familyGroup, isLoading: isFamilyLoading } = useQuery({
    queryKey: ['family', user?.family_id],
    queryFn: async () => {
      if (!user?.family_id) return null;
      const families = await base44.entities.FamilyGroup.filter({ id: user.family_id });
      return families.length > 0 ? families[0] : null; 
    },
    enabled: !!user?.family_id,
  });

  const { data: familyMembers, isLoading: isMembersLoading } = useQuery({
    queryKey: ['family-members', user?.family_id],
    queryFn: async () => {
      if (!user?.family_id) return [];
      try {
        const users = await base44.entities.User.list();
        return users.filter(u => u.family_id === user.family_id);
      } catch (e) {
        console.error("Error fetching members", e);
        return [];
      }
    },
    enabled: !!user?.family_id,
  });
  
  const isOwner = user?.family_role === 'owner';
  const isOwnerOrAdmin = isOwner || user?.family_role === 'admin';

  const sendInviteMutation = useMutation({
    mutationFn: async ({ email, role }) => {
      if (!familyGroup) throw new Error("Family group not found");
      
      const existingUser = familyMembers?.find(m => m.email === email);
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
      
      const newInvite = await base44.entities.FamilyInvitation.create({
        invited_email: email,
        family_id: user.family_id,
        invited_by: user.email,
        invited_role: role,
        status: 'pending'
      });

      try {
        await base44.functions.invoke('sendFamilyInvitationEmail', { 
          invited_email: newInvite.invited_email,
          invited_by_name: user.full_name,
          family_name: familyGroup.family_name,
          role: role
        });
      } catch (emailError) {
        console.error("Email error:", emailError);
        toast.warning("ההזמנה נוצרה, אך המייל לא נשלח.");
      }
    },
    onSuccess: () => {
      setInviteEmail("");
      setInviteRole("editor");
      queryClient.invalidateQueries({ queryKey: ['family-invitations'] }); 
      toast.success("ההזמנה נשלחה בהצלחה!");
    },
    onError: (error) => {
      toast.error(`שגיאה: ${error.message || 'נסה שוב מאוחר יותר.'}`);
    }
  });
  
  const changeMemberRoleMutation = useMutation({
    mutationFn: async ({ memberId, newRole }) => {
      const member = familyMembers?.find(m => m.id === memberId);

      if (!member) {
        throw new Error("חבר משפחה לא נמצא");
      }
      
      if (member.family_role === 'owner' && newRole !== 'owner') {
        throw new Error("לא ניתן לשנות את תפקיד הבעלים ישירות.");
      }
      
      await base44.entities.User.update(member.id, { family_role: newRole });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['family-members'] });
      toast.success("התפקיד עודכן בהצלחה");
    },
    onError: (error) => {
      toast.error(`שגיאה בעדכון התפקיד: ${error.message || 'נסה שוב מאוחר יותר.'}`);
    }
  });

  const removeMemberMutation = useMutation({
    mutationFn: async (memberId) => {
      const member = familyMembers?.find(m => m.id === memberId);
      if (!member) throw new Error("חבר משפחה לא נמצא");
      if (member.family_role === 'owner') throw new Error("לא ניתן להסיר את בעל המשפחה");
      
      await base44.entities.User.update(memberId, { 
        family_id: null, 
        family_role: null 
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['family-members'] });
      toast.success("החבר הוסר מהמשפחה בהצלחה");
    },
    onError: (error) => {
      toast.error(`שגיאה בהסרת החבר: ${error.message}`);
    }
  });

  if (isUserLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-16 h-16 border-4 border-sky-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user || !user.family_id) {
    return null; 
  }

  if (isFamilyLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-gray-500">טוען נתוני משפחה...</p>
        </div>
      </div>
    );
  }

  if (!familyGroup) {
    return (
      <div className="max-w-md mx-auto mt-10 p-6 bg-red-50 rounded-xl text-center space-y-4">
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto" />
        <h2 className="text-xl font-bold text-red-700">שגיאה בטעינת המשפחה</h2>
        <p className="text-red-600">
          נראה שאתה משויך למשפחה שלא קיימת יותר במערכת.
        </p>
        <Button 
          variant="destructive"
          onClick={async () => {
            await base44.auth.updateMe({ family_id: null, family_role: null });
            window.location.reload();
          }}
        >
          צא מהמשפחה וצור חדשה
        </Button>
      </div>
    );
  }
  
  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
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
            {isMembersLoading ? (
              <p className="text-center text-gray-500">טוען רשימת חברים...</p>
            ) : familyMembers?.map((member) => (
              <div
                key={member.id}
                className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200 cursor-pointer hover:bg-gray-100 transition-colors"
                onClick={() => setSelectedMember(member)}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-10 h-10 bg-gradient-to-br from-sky-400 to-teal-500 rounded-full flex items-center justify-center flex-shrink-0">
                    <UserIcon className="w-5 h-5 text-white" />
                  </div>
                  <div className="min-w-0 flex-1 text-right">
                    <p className="font-medium text-gray-800 truncate">
                      {member.custom_name || member.full_name || 'משתמש ללא שם'}
                    </p>
                    <p className="text-xs text-gray-400">לחץ לצפייה בפרופיל</p>
                  </div>
                  <ChevronLeft className="w-4 h-4 text-gray-400" />
                </div>
                <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                  {isOwner && member.id !== user.id && member.family_role !== 'owner' ? (
                    <>
                      <Select
                        value={member.family_role || 'viewer'}
                        onValueChange={(newRole) => changeMemberRoleMutation.mutate({ 
                          memberId: member.id,
                          newRole 
                        })}
                        disabled={changeMemberRoleMutation.isPending}
                      >
                        <SelectTrigger className="w-24 h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ROLES.filter(r => r.value !== 'owner').map(role => (
                            <SelectItem key={role.value} value={role.value}>{role.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-8 w-8 text-red-500 hover:text-red-700 hover:bg-red-50 border-red-200"
                        onClick={() => {
                          if (confirm(`האם להסיר את ${member.custom_name || member.full_name} מהמשפחה?`)) {
                            removeMemberMutation.mutate(member.id);
                          }
                        }}
                        disabled={removeMemberMutation.isPending}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </>
                  ) : (
                    <Badge className={getRoleBadgeClass(member.family_role)}>
                      {member.family_role === 'owner' && (
                        <>
                          <Crown className="w-3 h-3 ml-1" />
                          בעלים
                        </>
                      )}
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

      <MemberProfileDialog
        member={selectedMember}
        open={!!selectedMember}
        onClose={() => setSelectedMember(null)}
      />
    </div>
  );
}