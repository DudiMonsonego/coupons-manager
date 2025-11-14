import React, { useEffect, useRef, useState } from "react";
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
  const [isInitializing, setIsInitializing] = useState(false);
  const hasInitializedRef = useRef(false);

  const { data: user, refetch: refetchUser } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me(),
    initialData: null,
  });

  useEffect(() => {
    const initializeFamily = async () => {
      if (hasInitializedRef.current) return;
      if (!user) return;
      if (user.family_id) {
        hasInitializedRef.current = true;
        return;
      }
      if (!user.terms_accepted) return;
      if (isInitializing) return;

      console.log('AddVoucher: Starting family initialization');
      setIsInitializing(true);
      hasInitializedRef.current = true;

      try {
        const invitations = await base44.entities.FamilyInvitation.filter({
          invited_email: user.email,
          status: 'pending'
        });

        if (invitations.length > 0) {
          console.log('AddVoucher: Found invitation');
          const invitation = invitations[0];
          await base44.entities.FamilyInvitation.update(invitation.id, { status: 'accepted' });
          
          const roleToAssign = invitation.invited_role || 'member';
          await base44.auth.updateMe({
            family_id: invitation.family_id,
            role: roleToAssign,
          });
          
          await new Promise(resolve => setTimeout(resolve, 500));
          await refetchUser();
          setIsInitializing(false);
          toast.success(`הצטרפת למשפחה בהצלחה כ${roleToAssign === 'admin' ? 'מנהל' : roleToAssign === 'editor' ? 'עורך' : 'חבר'}!`);
          return;
        }

        console.log('AddVoucher: Creating new family');
        const familyName = `המשפחה של ${user.custom_name || user.full_name || 'משתמש'}`;
        const family = await base44.entities.FamilyGroup.create({
          family_name: familyName,
          created_by: user.email,
          invite_code: Math.random().toString(36).substring(2, 10).toUpperCase(),
        });

        await base44.auth.updateMe({
          family_id: family.id,
          role: 'owner',
        });

        await new Promise(resolve => setTimeout(resolve, 500));
        await refetchUser();
        setIsInitializing(false);
        toast.success("משפחה חדשה נוצרה עבורך!");
      } catch (error) {
        console.error("AddVoucher: Error initializing family:", error);
        setIsInitializing(false);
        hasInitializedRef.current = false;
        toast.error(`שגיאה: ${error.message || 'לא ניתן ליצור משפחה'}`);
      }
    };

    initializeFamily();
  }, [user?.email, user?.family_id, user?.terms_accepted, isInitializing, refetchUser]);

  const createVoucherMutation = useMutation({
    mutationFn: async (data) => {
      console.log('💾 Creating voucher:', data);
      const result = await base44.entities.Voucher.create(data);
      console.log('✅ Voucher created:', result);
      return result;
    },
    onSuccess: () => {
      console.log('✅ Voucher saved successfully');
      queryClient.invalidateQueries({ queryKey: ['vouchers'] });
      queryClient.invalidateQueries({ queryKey: ['all-vouchers'] });
      toast.success("השובר נשמר בהצלחה!");
      navigate(createPageUrl("Dashboard"));
    },
    onError: (error) => {
      console.error('❌ Error creating voucher:', error);
      toast.error(`שגיאה בשמירת השובר: ${error.message}`);
    },
  });

  const handleSubmit = async (voucherData) => {
    console.log('📝 Form submitted with data:', voucherData);
    
    if (!user?.family_id) {
      console.error('❌ No family_id found');
      toast.error("אנא המתן להקמת המשפחה...");
      return;
    }

    if (!voucherData.name || !voucherData.expiry_date) {
      console.error('❌ Missing required fields');
      toast.error("יש למלא את כל השדות החובה");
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

    console.log('💾 Saving voucher with data:', dataToSave);
    await createVoucherMutation.mutateAsync(dataToSave);
  };

  if (!user || isInitializing || (!user.family_id && user.terms_accepted)) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-violet-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">מקים את המשפחה שלך...</p>
        </div>
      </div>
    );
  }

  const canAddVoucher = user && ['owner', 'admin', 'editor'].includes(user.role);

  if (!canAddVoucher) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-6" dir="rtl">
        <Card className="border-none shadow-2xl bg-white">
          <CardContent className="p-12 text-center">
            <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Shield className="w-10 h-10 text-red-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">אין הרשאה</h2>
            <p className="text-gray-600 mb-2">
              אין לך הרשאה להוסיף שוברים.
            </p>
            <p className="text-sm text-gray-500 mb-6">
              רק בעלי תפקידים: בעלים, מנהלים ועורכים יכולים להוסיף שוברים.<br/>
              התפקיד שלך: <strong>{user.role || 'לא מוגדר'}</strong>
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