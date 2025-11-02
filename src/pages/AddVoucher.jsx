import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MessageSquare, Image as ImageIcon, Edit3, Barcode } from "lucide-react";

import SmsUpload from "../components/voucher/SmsUpload";
import ImageUpload from "../components/voucher/ImageUpload";
import ManualForm from "../components/voucher/ManualForm";
import BarcodeScanner from "../components/voucher/BarcodeScanner";

export default function AddVoucher() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("manual");

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me(),
    initialData: null,
  });

  const createVoucherMutation = useMutation({
    mutationFn: (data) => base44.entities.Voucher.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vouchers'] });
      navigate(createPageUrl("Dashboard"));
    },
  });

  const handleSubmit = async (voucherData) => {
    const remaining = voucherData.is_partial 
      ? voucherData.value - (voucherData.used_amount || 0)
      : voucherData.value;
    
    const dataToSave = {
      ...voucherData,
      remaining_amount: remaining,
      status: remaining === 0 ? 'fully_used' : (voucherData.used_amount > 0 ? 'partially_used' : 'unused'),
    };

    // If it's a family coupon, set family_group_id and is_family_coupon
    if (voucherData.is_family_coupon && user?.family_group_id) {
      dataToSave.family_group_id = user.family_group_id;
      dataToSave.is_family_coupon = true;
    } else {
      // If it's a personal coupon, set owner_email
      dataToSave.owner_email = user?.email;
      dataToSave.is_family_coupon = false;
    }

    await createVoucherMutation.mutateAsync(dataToSave);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      <Card className="border-none shadow-2xl bg-white">
        <CardHeader className="bg-gradient-to-r from-sky-500 to-teal-500 text-white rounded-t-2xl">
          <CardTitle className="text-2xl">הוסף שובר חדש</CardTitle>
          <p className="text-sky-50 text-sm">בחר את שיטת ההזנה המועדפת עליך</p>
        </CardHeader>
        <CardContent className="p-6">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-4 mb-8">
              <TabsTrigger value="manual" className="gap-2">
                <Edit3 className="w-4 h-4" />
                הזנה ידנית
              </TabsTrigger>
              <TabsTrigger value="image" className="gap-2">
                <ImageIcon className="w-4 h-4" />
                העלאת תמונה
              </TabsTrigger>
              <TabsTrigger value="barcode" className="gap-2">
                <Barcode className="w-4 h-4" />
                סריקת ברקוד
              </TabsTrigger>
              <TabsTrigger value="sms" className="gap-2">
                <MessageSquare className="w-4 h-4" />
                זיהוי מ-SMS
              </TabsTrigger>
            </TabsList>

            <TabsContent value="manual">
              <ManualForm onSubmit={handleSubmit} isLoading={createVoucherMutation.isPending} user={user} />
            </TabsContent>

            <TabsContent value="image">
              <ImageUpload onSubmit={handleSubmit} isLoading={createVoucherMutation.isPending} user={user} />
            </TabsContent>

            <TabsContent value="barcode">
              <BarcodeScanner onSubmit={handleSubmit} isLoading={createVoucherMutation.isPending} user={user} />
            </TabsContent>

            <TabsContent value="sms">
              <SmsUpload onSubmit={handleSubmit} isLoading={createVoucherMutation.isPending} user={user} />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}