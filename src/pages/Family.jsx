
import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Users, Plus, LogOut, Mail, Crown, User as UserIcon, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function Family() {
  const queryClient = useQueryClient();
  const [familyName, setFamilyName] = useState("");
  const [joinFamilyId, setJoinFamilyId] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showJoinForm, setShowJoinForm] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me(),
  });

  const { data: familyGroup } = useQuery({
    queryKey: ['family', user?.family_group_id],
    queryFn: async () => {
      if (!user?.family_group_id) return null;
      const families = await base44.entities.FamilyGroup.filter({ id: user.family_group_id });
      return families[0];
    },
    enabled: !!user?.family_group_id,
  });

  const { data: familyMembers } = useQuery({
    queryKey: ['family-members', user?.family_group_id],
    queryFn: async () => {
      if (!user?.family_group_id) return [];
      const users = await base44.entities.User.list();
      return users.filter(u => u.family_group_id === user.family_group_id);
    },
    enabled: !!user?.family_group_id,
  });

  const createFamilyMutation = useMutation({
    mutationFn: async (name) => {
      const family = await base44.entities.FamilyGroup.create({
        family_name: name,
        owner_email: user.email,
        members: [{
          email: user.email,
          display_name: user.full_name,
          role: "owner"
        }]
      });
      await base44.auth.updateMe({ family_group_id: family.id });
      return family;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user'] });
      queryClient.invalidateQueries({ queryKey: ['family'] });
      setFamilyName("");
      setShowCreateForm(false);
      toast.success("המשפחה נוצרה בהצלחה!");
    },
  });

  const joinFamilyMutation = useMutation({
    mutationFn: async (familyId) => {
      const families = await base44.entities.FamilyGroup.filter({ id: familyId });
      if (families.length === 0) {
        throw new Error("קבוצה משפחתית לא נמצאה");
      }
      const family = families[0];
      
      const updatedMembers = [
        ...(family.members || []),
        {
          email: user.email,
          display_name: user.full_name,
          role: "editor"
        }
      ];
      
      await base44.entities.FamilyGroup.update(familyId, { members: updatedMembers });
      await base44.auth.updateMe({ family_group_id: familyId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user'] });
      queryClient.invalidateQueries({ queryKey: ['family'] });
      setJoinFamilyId("");
      setShowJoinForm(false);
      toast.success("הצטרפת למשפחה בהצלחה!");
    },
    onError: (error) => {
      toast.error(error.message || "שגיאה בהצטרפות למשפחה");
    },
  });

  const leaveFamilyMutation = useMutation({
    mutationFn: async () => {
      if (familyGroup?.owner_email === user?.email) {
        throw new Error("בעל המשפחה לא יכול לעזוב. מחק את המשפחה במקום.");
      }
      
      const updatedMembers = familyGroup.members.filter(m => m.email !== user.email);
      await base44.entities.FamilyGroup.update(familyGroup.id, { members: updatedMembers });
      await base44.auth.updateMe({ family_group_id: null });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user'] });
      queryClient.invalidateQueries({ queryKey: ['family'] });
      toast.success("עזבת את המשפחה");
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const deleteFamilyMutation = useMutation({
    mutationFn: async () => {
      await base44.auth.updateMe({ family_group_id: null });
      
      const familyVouchers = await base44.entities.Voucher.filter({ 
        family_group_id: familyGroup.id,
        is_family_coupon: true 
      });
      
      for (const voucher of familyVouchers) {
        await base44.entities.Voucher.delete(voucher.id);
      }
      
      await base44.entities.FamilyGroup.delete(familyGroup.id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user'] });
      queryClient.invalidateQueries({ queryKey: ['family'] });
      queryClient.invalidateQueries({ queryKey: ['vouchers'] });
      toast.success("המשפחה נמחקה בהצלחה");
      setShowDeleteDialog(false);
    },
    onError: (error) => {
      toast.error("שגיאה במחיקת המשפחה");
      console.error(error);
    },
  });

  const sendInviteMutation = useMutation({
    mutationFn: async (email) => {
      await base44.integrations.Core.SendEmail({
        to: email,
        subject: `הוזמנת להצטרף למשפחה "${familyGroup.family_name}"`,
        body: `
שלום,

הוזמנת להצטרף לקבוצה המשפחתית "${familyGroup.family_name}" באפליקציית ניהול השוברים.

כדי להצטרף, היכנס לאפליקציה ובמסך "משפחה" הזן את קוד המשפחה: ${familyGroup.id}

בברכה,
צוות ניהול שוברים
        `
      });
    },
    onSuccess: () => {
      setInviteEmail("");
      toast.success("ההזמנה נשלחה בהצלחה!");
    },
  });

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-16 h-16 border-4 border-sky-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user.family_group_id) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        <div className="bg-gradient-to-r from-purple-500 to-pink-500 rounded-3xl p-8 shadow-2xl text-white">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">קבוצה משפחתית</h1>
              <p className="text-purple-100">שתף שוברים עם בני המשפחה שלך</p>
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <Card className="border-none shadow-lg">
            <CardContent className="p-8 flex flex-col items-center justify-center space-y-4">
              <div className="w-20 h-20 bg-gradient-to-br from-sky-400 to-teal-500 rounded-3xl flex items-center justify-center shadow-xl">
                <Plus className="w-10 h-10 text-white" />
              </div>
              <div className="text-center">
                <h3 className="text-xl font-bold text-gray-800 mb-2">צור משפחה חדשה</h3>
                <p className="text-sm text-gray-600 mb-4">התחל קבוצה משפחתית חדשה</p>
              </div>
              {!showCreateForm ? (
                <Button
                  onClick={() => setShowCreateForm(true)}
                  className="w-full bg-gradient-to-r from-sky-500 to-teal-500"
                  size="lg"
                >
                  צור משפחה
                </Button>
              ) : (
                <div className="w-full space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="family-name" className="text-right block">שם המשפחה</Label>
                    <Input
                      id="family-name"
                      value={familyName}
                      onChange={(e) => setFamilyName(e.target.value)}
                      placeholder='לדוגמה: "משפחת כהן"'
                      className="border-sky-200 text-right"
                      dir="rtl"
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button
                      onClick={() => createFamilyMutation.mutate(familyName)}
                      disabled={!familyName.trim() || createFamilyMutation.isPending}
                      className="flex-1 bg-sky-500"
                    >
                      {createFamilyMutation.isPending ? "יוצר..." : "צור"}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setShowCreateForm(false);
                        setFamilyName("");
                      }}
                    >
                      ביטול
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-none shadow-lg">
            <CardContent className="p-8 flex flex-col items-center justify-center space-y-4">
              <div className="w-20 h-20 bg-gradient-to-br from-purple-400 to-pink-500 rounded-3xl flex items-center justify-center shadow-xl">
                <Users className="w-10 h-10 text-white" />
              </div>
              <div className="text-center">
                <h3 className="text-xl font-bold text-gray-800 mb-2">הצטרף למשפחה קיימת</h3>
                <p className="text-sm text-gray-600 mb-4">הצטרף לקבוצה משפחתית קיימת</p>
              </div>
              {!showJoinForm ? (
                <Button
                  onClick={() => setShowJoinForm(true)}
                  className="w-full bg-gradient-to-r from-purple-500 to-pink-500"
                  size="lg"
                >
                  הצטרף למשפחה
                </Button>
              ) : (
                <div className="w-full space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="family-id" className="text-right block">קוד המשפחה</Label>
                    <Input
                      id="family-id"
                      value={joinFamilyId}
                      onChange={(e) => setJoinFamilyId(e.target.value)}
                      placeholder="הזן את קוד המשפחה"
                      className="border-purple-200 text-right"
                      dir="rtl"
                    />
                    <p className="text-xs text-gray-500 text-right">
                      קבל את קוד המשפחה ממנהל הקבוצה
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      onClick={() => joinFamilyMutation.mutate(joinFamilyId)}
                      disabled={!joinFamilyId.trim() || joinFamilyMutation.isPending}
                      className="flex-1 bg-purple-500"
                    >
                      {joinFamilyMutation.isPending ? "מצטרף..." : "הצטרף"}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setShowJoinForm(false);
                        setJoinFamilyId("");
                      }}
                    >
                      ביטול
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const isOwner = familyGroup?.owner_email === user?.email;

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      <div className="bg-gradient-to-r from-purple-500 to-pink-500 rounded-3xl p-8 shadow-2xl text-white">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold">{familyGroup?.family_name}</h1>
              <p className="text-purple-100">{familyMembers?.length || 0} חברים</p>
            </div>
          </div>
          <div className="flex gap-2">
            {isOwner && (
              <Button
                variant="outline"
                onClick={() => setShowDeleteDialog(true)}
                className="bg-red-500/20 text-white border-white/30 hover:bg-red-500/30"
              >
                <Trash2 className="w-4 h-4 ml-2" />
                מחק משפחה
              </Button>
            )}
            {!isOwner && ( // Added back for non-owners
              <Button
                variant="outline"
                onClick={() => {
                  if (confirm("האם אתה בטוח שברצונך לעזוב את המשפחה?")) {
                    leaveFamilyMutation.mutate();
                  }
                }}
                className="bg-white/20 text-white border-white/30 hover:bg-white/30 text-sm"
                size="sm"
              >
                <LogOut className="w-4 h-4 ml-2" />
                עזוב משפחה
              </Button>
            )}
          </div>
        </div>
      </div>

      <Card className="border-none shadow-lg">
        <CardHeader className="bg-gray-800 text-white rounded-t-2xl">
          <CardTitle className="text-right">פרטי המשפחה</CardTitle>
        </CardHeader>
        <CardContent className="p-6 space-y-4">
          <div>
            <Label className="text-gray-600 text-right block">קוד המשפחה (שתף עם אחרים)</Label>
            <div className="flex gap-2 mt-2">
              <Input
                value={familyGroup?.id || ""}
                readOnly
                className="font-mono bg-gray-50 text-right"
                dir="ltr"
              />
              <Button
                variant="outline"
                onClick={() => {
                  navigator.clipboard.writeText(familyGroup?.id || "");
                  toast.success("הקוד הועתק ללוח");
                }}
              >
                העתק
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {isOwner && (
        <Card className="border-none shadow-lg">
          <CardHeader className="bg-gradient-to-r from-sky-500 to-teal-500 text-white rounded-t-2xl">
            <CardTitle className="flex items-center gap-2 text-right">
              <Mail className="w-5 h-5" />
              הזמן בן משפחה
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row gap-2">
              <Input
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="הזן כתובת אימייל"
                className="border-sky-200 text-right"
                dir="rtl"
              />
              <Button
                onClick={() => sendInviteMutation.mutate(inviteEmail)}
                disabled={!inviteEmail.trim() || sendInviteMutation.isPending}
                className="bg-sky-500 whitespace-nowrap"
              >
                {sendInviteMutation.isPending ? "שולח..." : "שלח הזמנה"}
              </Button>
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
                    <p className="font-medium text-gray-800 truncate">{member.full_name}</p>
                    <p className="text-sm text-gray-500 truncate">{member.email}</p>
                  </div>
                </div>
                {familyGroup?.owner_email === member.email && (
                  <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200 flex-shrink-0">
                    <Crown className="w-3 h-3 ml-1" />
                    מנהל
                  </Badge>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-right">האם למחוק את המשפחה?</AlertDialogTitle>
            <AlertDialogDescription className="text-right">
              פעולה זו תמחק את הקבוצה המשפחתית, את כל השוברים המשפחתיים, ותסיר את כל החברים מהמשפחה.
              פעולה זו בלתי הפיכה!
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row-reverse gap-2">
            <AlertDialogCancel>ביטול</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteFamilyMutation.mutate()}
              className="bg-red-600 hover:bg-red-700"
              disabled={deleteFamilyMutation.isPending}
            >
              {deleteFamilyMutation.isPending ? "מוחק..." : "מחק משפחה"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
