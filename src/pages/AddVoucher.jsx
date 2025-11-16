import React, { useEffect, useRef } from "react";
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
  const hasInitializedRef = useRef(false);

  // --- Fetch user info ---
  const { data: user, refetch: refetchUser } = useQuery({
    queryKey: ["user"],
    queryFn: async () => {
      const userData = await base44.auth.me();
      return userData;
    },
    initialData: null,
  });

  // --- Initialize family if needed ---
  useEffect(() => {
    const initializeFamily = async () => {
      if (hasInitializedRef.current || !user || user.family_id || !user.terms_accepted)
        return;

      hasInitializedRef.current = true;
      try {
        const invitations = await base44.entities.FamilyInvitation.filter({
          invited_email: user.email,
          status: "pending",
        });

        if (invitations.length > 0) {
          const invitation = invitations[0];
          await base44.entities.FamilyInvitation.update(invitation.id, {
            status: "accepted",
          });
          await base44.auth.updateMe({
            family_id: invitation.family_id,
            family_role: invitation.invited_role || "member",
          });
          await refetchUser();
          toast.success("הצטרפת למשפחה!");
          return;
        }

        const familyName = `המשפחה של ${user.custom_name || user.full_name || "משתמש"}`;
        const family = await base44.entities.FamilyGroup.create({
          family_name: familyName,
          created_by: user.email,
          invite_code: Math.random().toString(36).substring(2, 10).toUpperCase(),
        });

        await base44.auth.updateMe({
          family_id: family.id,
          family_role: "owner",
        });

        await refetchUser();
        toast.success("משפחה נוצרה!");
      } catch (error) {
        hasInitializedRef.current = false;
        toast.error(`שגיאה: ${error.message}`);
      }
    };

    initializeFamily();
  }, [user?.email, user?.family_id, user?.terms_accepted, refetchUser]);

  // --- Mutation to create voucher ---
  const createVoucherMutation = useMutation({
    mutationFn: async (data) => {
      const result = await base44.entities.Voucher.create(data);
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vouchers"] });
      queryClient.invalidateQueries({ queryKey: ["all-vouchers"] });
      toast.success("השובר נשמר!");
      navigate(createPageUrl("Dashboard"));
    },
    onError: (error) => {
      toast.error(`שגיאה: ${error.message}`);
    },
  });

  // --- Handle form submit ---
  const handleSubmit = async (voucherData) => {
    if (!user?.family_id) {
      toast.error("אנא המתן...");
      return;
    }

    if (!voucherData.name || !voucherData.expiry_date) {
      toast.error("יש למלא שם ותאריך");
      return;
    }

    // --- Calculate remaining and status ---
    let remaining = null;
    let status = "unused";

    if (voucherData.value_numeric !== null && voucherData.value_numeric !== undefined) {
      remaining = voucherData.is_partial
        ? (voucherData.value_numeric || 0) - (voucherData.used_amount || 0)
        : voucherData.value_numeric;

      status =
        remaining === 0
          ? "fully_used"
          : voucherData.used_amount > 0
          ? "partially_used"
          : "unused";
    }

    const dataToSave = {
      ...voucherData,
      remaining_amount: remaining,
      status,
      family_id: user.family_id,
      created_by: user.email,
    };

    await createVoucherMutation.mutateAsync(dataToSave);
  };

  // --- Loading / initializing state ---
  if (!user || (!user.family_id && user.terms_accepted)) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-violet-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">מקים משפחה...</p>
        </div>
      </div>
    );
  }

  const canAddVoucher =
    user && ["owner", "admin", "editor"].includes(user.family_role);

  if (!canAddVoucher) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-6" dir="rtl">
        <Card className="border-none shadow-2xl bg-white">
          <CardContent className="p-12 text-center">
            <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Shield className="w-10 h-10 text-red-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">אין הרשאה</h2>
            <p className="text-gray-600 mb-6">
              התפקיד שלך: <strong>{user.family_role || "לא מוגדר"}</strong>
            </p>
            <Button onClick={() => navigate(createPageUrl("Dashboard"))}>
              חזור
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
        </CardHeader>
        <CardContent className="p-4 md:p-6">
          <ManualForm
            onSubmit={handleSubmit}
            isLoading={createVoucherMutation.isPending}
            user={user}
          />
        </CardContent>
      </Card>
    </div>
  );
}
