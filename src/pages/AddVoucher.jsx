
import React, { useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Shield } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

import ManualForm from "../components/voucher/ManualForm";

export default function AddVoucher() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me(),
    initialData: null,
  });

  const canAddVoucher = user && ['owner', 'admin', 'editor'].includes(user.role);

  useEffect(() => {
    const initializeFamily = async () => {
      if (!user || user.family_id) return;
      
      // Wait for terms acceptance before initializing family
      if (!user.terms_accepted) return;

      try {
        const invitations = await base44.entities.FamilyInvitation.filter({
          invited_email: user.email,
          status: 'pending'
        });

        if (invitations.length > 0) {
          const invitation = invitations[0];
          await base44.entities.FamilyInvitation.update(invitation.id, { status: 'accepted' });
          await base44.auth.updateMe({
            family_id: invitation.family_id,
            role: 'member',
          });
          queryClient.invalidateQueries({ queryKey: ['user'] });
          toast.success("הצטרפת למשפחה בהצלחה!");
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
          role: 'admin',
        });

        queryClient.invalidateQueries({ queryKey: ['user'] });
        toast.success("משפחה חדשה נוצרה עבורך!");
      } catch (error) {
        console.error("Error initializing family:", error);
      }
    };

    initializeFamily();
  }, [user, queryClient]);

  const createVoucherMutation = useMutation({
    mutationFn: (data) => base44.entities.Voucher.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vouchers'] });
      navigate(createPageUrl("Dashboard"));
    },
  });

  const handleSubmit = async (voucherData) => {
    if (!user?.family_id) {
      toast.error("אנא המתן להקמת המשפחה...");
      return;
    }

    let remaining = null;
    let status = 'unused';
    
    if (voucherData.value_numeric !== null && voucherData.value_numeric !== undefined) {
      remaining = voucherData.is_partial 
        ? (voucherData.value_numeric || 0) - (voucherData.used_amount || 0)
        : (voucherData.value_numeric || 0);
      
      status = remaining === 0 ? 'fully_used' : (voucherData.used_amount > 0 ? 'partially_used' : 'unused');
    }
    
    const dataToSave = {
      ...voucherData,
      remaining_amount: remaining,
      status: status,
      family_id: user.family_id,
      created_by: user.email,
    };

    await createVoucherMutation.mutateAsync(dataToSave);
  };

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-16 h-16 border-4 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!canAddVoucher) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-6">
        <Card className="border-none shadow-2xl bg-white">
          <CardContent className="p-12 text-center">
            <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Shield className="w-10 h-10 text-red-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">אין הרשאה</h2>
            <p className="text-gray-600 mb-6">
              אין לך הרשאה להוסיף שוברים. רק בעלים, מנהלים ועורכים יכולים להוסיף שוברים.
            </p>
            <Button onClick={() => navigate(createPageUrl("Dashboard"))}>
              חזור לדשבורד
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      <Card className="border-none shadow-2xl bg-white">
        <CardHeader className="bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-t-2xl p-4 md:p-6">
          <CardTitle className="text-xl md:text-2xl text-right">הזנת שובר</CardTitle>
          <p className="text-purple-50 text-xs md:text-sm mt-1 text-right">מלא את הפרטים להוספת שובר חדש</p>
        </CardHeader>
        <CardContent className="p-4 md:p-6">
          <ManualForm onSubmit={handleSubmit} isLoading={createVoucherMutation.isPending} user={user} />
        </CardContent>
      </Card>
    </div>
  );
}
