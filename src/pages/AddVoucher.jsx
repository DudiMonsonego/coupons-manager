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
  const hasInitializedRef = useRef(false);

  const { data: user, refetch: refetchUser } = useQuery({
    queryKey: ['user'],
    queryFn: async () => {
      const userData = await base44.auth.me();
      console.log('👤 AddVoucher - User data:', {
        email: userData.email,
        family_id: userData.family_id,
        role: userData.role
      });
      return userData;
    },
    initialData: null,
  });

  useEffect(() => {
    const initializeFamily = async () => {
      if (hasInitializedRef.current) {
        console.log('⏭️ AddVoucher - Already initialized');
        return;
      }
      
      if (!user) {
        console.log('⏸️ AddVoucher - No user yet');
        return;
      }
      
      if (user.family_id) {
        console.log('✅ AddVoucher - User has family_id:', user.family_id);
        hasInitializedRef.current = true;
        return;
      }
      
      if (!user.terms_accepted) {
        console.log('⏸️ AddVoucher - Waiting for terms');
        return;
      }

      console.log('🚀 AddVoucher - Starting initialization');
      hasInitializedRef.current = true;

      try {
        console.log('📧 AddVoucher - Checking invitations for:', user.email);
        const invitations = await base44.entities.FamilyInvitation.filter({
          invited_email: user.email,
          status: 'pending'
        });

        console.log('📬 AddVoucher - Found invitations:', invitations.length);

        if (invitations.length > 0) {
          const invitation = invitations[0];
          console.log('✉️ AddVoucher - Processing invitation:', invitation);
          
          await base44.entities.FamilyInvitation.update(invitation.id, { status: 'accepted' });
          
          const roleToAssign = invitation.invited_role || 'member';
          await base44.auth.updateMe({
            family_id: invitation.family_id,
            role: roleToAssign,
          });
          
          console.log('✅ AddVoucher - User updated');
          
          await new Promise(resolve => setTimeout(resolve, 1000));
          await refetchUser();
          
          toast.success(`הצטרפת למשפחה!`);
          return;
        }

        console.log('🏠 AddVoucher - Creating new family');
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

        console.log('✅ AddVoucher - Family created:', family.id);
        
        await new Promise(resolve => setTimeout(resolve, 1000));
        await refetchUser();
        
        toast.success("משפחה נוצרה!");
      } catch (error) {
        console.error("❌ AddVoucher - Error:", error);
        hasInitializedRef.current = false;
        toast.error(`שגיאה: ${error.message}`);
      }
    };

    initializeFamily();
  }, [user?.email, user?.family_id, user?.terms_accepted, refetchUser]);

  const createVoucherMutation = useMutation({
    mutationFn: async (data) => {
      console.log('💾 Creating voucher with data:', data);
      
      if (!data.family_id) {
        throw new Error('חסר family_id');
      }
      
      const result = await base44.entities.Voucher.create(data);
      console.log('✅ Voucher created successfully:', result);
      return result;
    },
    onSuccess: () => {
      console.log('✅ Mutation success');
      queryClient.invalidateQueries({ queryKey: ['vouchers'] });
      queryClient.invalidateQueries({ queryKey: ['all-vouchers'] });
      toast.success("השובר נשמר בהצלחה!");
      navigate(createPageUrl("Dashboard"));
    },
    onError: (error) => {
      console.error('❌ Mutation error:', error);
      console.error('Error response:', error.response);
      toast.error(`שגיאה: ${error.message || 'לא ניתן לשמור את השובר'}`);
    },
  });

  const handleSubmit = async (voucherData) => {
    console.log('📝 Form submitted');
    console.log('📝 Form data:', voucherData);
    console.log('👤 Current user:', {
      email: user?.email,
      family_id: user?.family_id,
      role: user?.role
    });
    
    if (!user?.family_id) {
      console.error('❌ No family_id!');
      toast.error("אנא המתן - המערכת עדיין מקימה את המשפחה שלך");
      return;
    }

    if (!voucherData.name || !voucherData.expiry_date) {
      console.error('❌ Missing required fields');
      toast.error("יש למלא שם ותאריך תוקף");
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

    console.log('💾 Final data to save:', dataToSave);
    await createVoucherMutation.mutateAsync(dataToSave);
  };

  if (!user || (!user.family_id && user.terms_accepted)) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-violet-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">מקים את המשפחה שלך...</p>
          <p className="text-xs text-gray-500 mt-2">פתח Console (F12) למידע נוסף</p>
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