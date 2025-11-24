import React, { useState } from "react";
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

export default function CreateFamily() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [familyName, setFamilyName] = useState("");
  const [invitationEmail, setInvitationEmail] = useState("");

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me(),
  });

  // אם כבר יש משפחה, נווט לדשבורד
  React.useEffect(() => {
    if (user?.family_id) {
      navigate(createPageUrl("Dashboard"));
    }
  }, [user?.family_id, navigate]);

  const createFamilyMutation = useMutation({
    mutationFn: async (name) => {
      const family = await base44.entities.FamilyGroup.create({
        family_name: name,
        created_by: user.email,
        invite_code: Math.random().toString(36).substring(2, 10).toUpperCase(),
      });

      await base44.auth.updateMe({
        family_id: family.id,
        family_role: 'owner',
      });

      return family;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user'] });
      toast.success("המשפחה נוצרה בהצלחה!");
      navigate(createPageUrl("Dashboard"));
    },
    onError: (error) => {
      toast.error(`שגיאה: ${error.message}`);
    },
  });

  const joinByEmailMutation = useMutation({
    mutationFn: async (email) => {
      const invitations = await base44.entities.FamilyInvitation.filter({
        invited_email: email,
        status: 'pending'
      });

      if (invitations.length === 0) {
        throw new Error("לא נמצאה הזמנה למייל זה");
      }

      const invitation = invitations[0];
      await base44.entities.FamilyInvitation.update(invitation.id, { status: 'accepted' });

      await base44.auth.updateMe({
        family_id: invitation.family_id,
        family_role: invitation.invited_role || 'member',
      });

      return invitation;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user'] });
      toast.success("הצטרפת למשפחה בהצלחה!");
      navigate(createPageUrl("Dashboard"));
    },
    onError: (error) => {
      toast.error(`שגיאה: ${error.message}`);
    },
  });

  if (!user) {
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
                  placeholder={`המשפחה של ${user.full_name || 'שלי'}`}
                  className="text-right"
                  dir="rtl"
                />
              </div>
              <Button
                onClick={() => createFamilyMutation.mutate(familyName || `המשפחה של ${user.full_name || 'שלי'}`)}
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
                אם קיבלת הזמנה למשפחה, הזן את כתובת המייל שלך כדי להצטרף.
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