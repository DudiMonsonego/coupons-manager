import React, { useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Shield, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import ManualForm from "../components/voucher/ManualForm";

export default function AddVoucher() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Fetch user info
  const { data: user, isLoading: isUserLoading } = useQuery({
    queryKey: ["user"],
    queryFn: async () => {
      const userData = await base44.auth.me();
      return userData;
    },
    initialData: null
  });

  // Redirect if no family_id
  useEffect(() => {
    if (user && user.terms_accepted && !user.family_id) {
      navigate(createPageUrl("CreateFamily"), { replace: true });
    }
  }, [user, navigate]);

  // Create voucher
  const createVoucherMutation = useMutation({
    mutationFn: async (data) => {
      const voucher = await base44.entities.Voucher.create(data);
      // Check if immediate notification is needed
      try {
        await base44.functions.invoke('checkNewVoucherNotification', { voucher_id: voucher.id });
      } catch (e) {
        console.log("Notification check skipped:", e);
      }
      return voucher;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vouchers"] });
      queryClient.invalidateQueries({ queryKey: ["all-vouchers"] });
      toast.success("השובר נשמר בהצלחה!");
      navigate(createPageUrl("Dashboard"));
    },
    onError: (error) => {
      toast.error(`שגיאה בשמירת שובר: ${error.message}`);
    }
  });

  // Submit handler
  const handleSubmit = async (voucherData) => {
    if (!user?.family_id) {
      toast.error("אנא המתן, פרטי המשפחה נטענים...");
      return;
    }

    if (!voucherData.name || !voucherData.expiry_date) {
      toast.error("חובה למלא שם שובר ותאריך פקיעה");
      return;
    }

    // Status logic
    let status = "unused";
    if (
      voucherData.value_numeric !== null &&
      voucherData.value_numeric !== undefined &&
      !isNaN(voucherData.value_numeric)
    ) {
      const remaining = voucherData.remaining_amount;
      if (remaining !== null && remaining !== undefined && !isNaN(remaining)) {
        if (remaining === 0) {
          status = "fully_used";
        } else if (voucherData.used_amount > 0) {
          status = "partially_used";
        }
      }
    }

    const dataToSave = {
      ...voucherData,
      status,
      family_id: user.family_id,
      created_by: user.email
    };

    await createVoucherMutation.mutateAsync(dataToSave);
  };

  // Loading state
  if (isUserLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-16 h-16 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // No family_id → redirect occurs in useEffect
  if (!user.family_id) return null;

  const canAddVoucher =
    user && ["owner", "admin", "editor"].includes(user.family_role);

  // No permission UI
  if (!canAddVoucher) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20" dir="rtl">
        <Card className="border-2 border-red-200 shadow-xl bg-white rounded-2xl">
          <CardContent className="p-10 text-center">
            <div className="w-16 h-16 bg-red-50 border-4 border-red-300 rounded-full flex items-center justify-center mx-auto mb-6">
              <Shield className="w-8 h-8 text-red-600" />
            </div>
            <h2 className="text-3xl font-bold text-gray-900 mb-3">גישה חסומה</h2>
            <p className="text-gray-600 mb-6 font-medium">
              התפקיד שלך ({user.family_role || "חבר"}) אינו מאפשר הוספת שוברים חדשים.
            </p>
            <Button
              variant="outline"
              onClick={() => navigate(createPageUrl("Dashboard"))}
              className="border-2 hover:bg-gray-100 transition-colors"
            >
              <ArrowRight className="w-5 h-5 ml-2" />
              חזור לדשבורד
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Main render
  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <Card className="border-none shadow-2xl bg-white rounded-3xl overflow-hidden">
        <CardHeader className="bg-indigo-50 border-b border-indigo-100 p-6 md:p-8">
          <CardTitle className="text-3xl font-extrabold text-indigo-700 text-right">
            ➕ הוספת שובר חדש
          </CardTitle>
          <p className="text-right text-gray-500 mt-1">
            הזן את פרטי השובר המלאים כדי לשמור אותו בבטחה עבור המשפחה.
          </p>
        </CardHeader>

        <CardContent className="p-6 md:p-8">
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