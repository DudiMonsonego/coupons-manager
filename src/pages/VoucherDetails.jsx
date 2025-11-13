
import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, Edit, Archive, Shield, ExternalLink, MessageSquare, Eye } from "lucide-react";
import ManualForm from "../components/voucher/ManualForm";
import { format } from "date-fns";
import { he } from "date-fns/locale";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"; // Added imports

const categoryNames = {
  food_drink: "מזון ומשקאות",
  pharmacy: "פארם",
  entertainment: "בילויים",
  fuel: "דלק",
  gifts: "מתנות",
  clothing: "ביגוד",
  attractions: "אטרקציות",
  cash_voucher: "שובר כספי",
  other: "אחר"
};

const statusNames = {
  unused: "לא נוצל",
  partially_used: "נוצל חלקית",
  fully_used: "נוצל במלואו",
  expired: "פג תוקף"
};

export default function VoucherDetails() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const urlParams = new URLSearchParams(window.location.search);
  const voucherId = urlParams.get('id');
  const [isEditing, setIsEditing] = useState(false);
  const [showSmsImage, setShowSmsImage] = useState(false); // New state

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me(),
  });

  const { data: voucher, isLoading } = useQuery({
    queryKey: ['voucher', voucherId],
    queryFn: async () => {
      const vouchers = await base44.entities.Voucher.filter({ 
        id: voucherId,
        family_id: user?.family_id 
      });
      return vouchers[0];
    },
    enabled: !!voucherId && !!user?.family_id,
  });

  // Check permissions
  const canEdit = user && ['owner', 'admin', 'editor'].includes(user.role);
  const canDelete = user && ['owner', 'admin'].includes(user.role);

  const updateVoucherMutation = useMutation({
    mutationFn: (data) => base44.entities.Voucher.update(voucherId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['voucher', voucherId] });
      queryClient.invalidateQueries({ queryKey: ['vouchers'] });
      setIsEditing(false);
    },
  });

  const archiveVoucherMutation = useMutation({
    mutationFn: () => base44.entities.Voucher.update(voucherId, { is_archived: true }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vouchers'] });
      navigate(createPageUrl("Dashboard"));
    },
  });

  const handleUpdate = async (data) => {
    // Only calculate remaining if we have a numeric value
    let updateData = { ...data };
    
    if (data.value_numeric !== null && data.value_numeric !== undefined) {
      const remaining = data.is_partial 
        ? (data.value_numeric || 0) - (data.used_amount || 0)
        : (data.value_numeric || 0);
      
      updateData.remaining_amount = remaining;
      updateData.status = remaining === 0 ? 'fully_used' : (data.used_amount > 0 ? 'partially_used' : 'unused');
    } else {
      // For text-only values, don't set remaining_amount
      updateData.remaining_amount = null;
      updateData.status = 'unused';
    }
    
    await updateVoucherMutation.mutateAsync(updateData);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-16 h-16 border-4 border-sky-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!voucher) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-6">
        <Card className="border-none shadow-2xl">
          <CardContent className="p-12 text-center">
            <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Shield className="w-10 h-10 text-red-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">שובר לא נמצא</h2>
            <p className="text-gray-600 mb-6">השובר לא קיים או שאין לך הרשאה לצפות בו</p>
            <Button onClick={() => navigate(createPageUrl("Dashboard"))}>
              חזור לדשבורד
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isEditing) {
    if (!canEdit) {
      return (
        <div className="max-w-4xl mx-auto px-4 py-6">
          <Card className="border-none shadow-2xl">
            <CardContent className="p-12 text-center">
              <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Shield className="w-10 h-10 text-red-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-800 mb-2">אין הרשאה</h2>
              <p className="text-gray-600 mb-6">אין לך הרשאה לערוך שוברים</p>
              <Button onClick={() => setIsEditing(false)}>חזור</Button>
            </CardContent>
          </Card>
        </div>
      );
    }

    return (
      <div className="max-w-4xl mx-auto px-4 py-6">
        <Card className="border-none shadow-2xl">
          <CardHeader className="bg-gradient-to-r from-sky-500 to-teal-500 text-white rounded-t-2xl">
            <div className="flex items-center justify-between">
              <CardTitle className="text-2xl text-right">עריכת שובר</CardTitle>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsEditing(false)}
                className="text-white hover:bg-white/20"
              >
                ✕
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-6">
            <ManualForm
              onSubmit={handleUpdate}
              isLoading={updateVoucherMutation.isPending}
              initialData={voucher}
              user={user}
            />
          </CardContent>
        </Card>
      </div>
    );
  }

  // Safe value display
  const displayValue = voucher.value || (voucher.value_numeric ? `₪${voucher.value_numeric.toLocaleString()}` : "לא צוין");
  const displayRemaining = voucher.value_numeric ? (voucher.remaining_amount ?? voucher.value_numeric) : null;

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          onClick={() => navigate(createPageUrl("Dashboard"))}
          className="gap-2"
        >
          <ArrowRight className="w-4 h-4" />
          חזור
        </Button>
        <div className="flex gap-2">
          {voucher.link && (
            <a href={voucher.link} target="_blank" rel="noopener noreferrer">
              <Button variant="outline" className="gap-2">
                <ExternalLink className="w-4 h-4" />
                פתח קישור
              </Button>
            </a>
          )}
          {canDelete && (
            <Button
              variant="outline"
              onClick={() => archiveVoucherMutation.mutate()}
              className="gap-2"
            >
              <Archive className="w-4 h-4" />
              העבר לארכיון
            </Button>
          )}
          {canEdit && (
            <Button
              onClick={() => setIsEditing(true)}
              className="bg-sky-500 hover:bg-sky-600 gap-2"
            >
              <Edit className="w-4 h-4" />
              ערוך
            </Button>
          )}
        </div>
      </div>

      <Card className="border-none shadow-2xl overflow-hidden">
        {(voucher.brand_logo_url || voucher.image_url) && (
          <div className="relative h-64 bg-gradient-to-br from-sky-100 to-teal-100">
            <img
              src={voucher.brand_logo_url || voucher.image_url}
              alt={voucher.name}
              className={`w-full h-full ${voucher.brand_logo_url ? 'object-contain p-8 bg-white' : 'object-cover'}`}
            />
          </div>
        )}
        
        <CardHeader className="bg-gradient-to-r from-sky-500 to-teal-500 text-white">
          <div className="flex items-start justify-between text-right">
            <div>
              <CardTitle className="text-3xl mb-2">{voucher.name}</CardTitle>
              <div className="flex flex-wrap gap-2">
                <Badge className="bg-white/20 text-white border-white/30">
                  {categoryNames[voucher.category]}
                </Badge>
                {voucher.tag && (
                  <Badge className="bg-white/20 text-white border-white/30">
                    {voucher.tag}
                  </Badge>
                )}
              </div>
            </div>
            <Badge className="text-lg px-4 py-2 bg-white text-sky-600">
              {statusNames[voucher.status]}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="p-8 space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-gradient-to-br from-sky-50 to-teal-50 rounded-2xl p-6 border border-sky-200 text-right">
              <p className="text-sm text-gray-600 mb-2">שווי הקופון</p>
              <p className="text-4xl font-bold text-sky-600">{displayValue}</p>
            </div>

            {displayRemaining !== null && (
              <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-2xl p-6 border border-emerald-200 text-right">
                <p className="text-sm text-gray-600 mb-2">יתרה נותרת</p>
                <p className="text-4xl font-bold text-emerald-600">
                  ₪{displayRemaining.toLocaleString()}
                </p>
              </div>
            )}
          </div>

          {voucher.is_partial && voucher.used_amount > 0 && voucher.value_numeric && (
            <div className="bg-yellow-50 rounded-2xl p-6 border border-yellow-200 text-right">
              <div className="flex items-center justify-between mb-3">
                <span className="font-medium text-gray-700">כבר נוצל</span>
                <span className="text-2xl font-bold text-yellow-700">₪{(voucher.used_amount || 0).toLocaleString()}</span>
              </div>
              <div className="w-full bg-yellow-200 rounded-full h-3">
                <div
                  className="bg-gradient-to-r from-yellow-400 to-orange-500 h-3 rounded-full transition-all"
                  style={{ width: `${(voucher.used_amount / voucher.value_numeric) * 100}%` }}
                />
              </div>
              <p className="text-sm text-gray-600 mt-2">
                נוצל {((voucher.used_amount / voucher.value_numeric) * 100).toFixed(0)}% מהשובר
              </p>
            </div>
          )}

          {/* SMS Image Section */}
          {voucher.sms_image_url && (
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl p-6 border-2 border-blue-200">
              <div className="flex items-center gap-2 mb-3 text-right">
                <MessageSquare className="w-5 h-5 text-blue-600" />
                <h4 className="font-semibold text-gray-700">הודעת SMS</h4>
              </div>
              <div className="relative">
                <img 
                  src={voucher.sms_image_url} 
                  alt="הודעת SMS" 
                  className="w-full h-48 object-contain rounded-xl border-2 border-blue-300 bg-white cursor-pointer hover:opacity-80 transition-opacity"
                  onClick={() => setShowSmsImage(true)}
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowSmsImage(true)}
                  className="mt-2 w-full border-2 border-blue-300 hover:bg-blue-50"
                >
                  <Eye className="w-4 h-4 ml-2" />
                  הצג במסך מלא
                </Button>
              </div>
            </div>
          )}

          <div className="grid md:grid-cols-2 gap-6 text-right">
            <div className="space-y-3">
              <div>
                <p className="text-sm text-gray-500">תאריך תוקף</p>
                <p className="text-lg font-medium">
                  {format(new Date(voucher.expiry_date), "d MMMM yyyy", { locale: he })}
                </p>
              </div>

              {voucher.cost && (
                <div>
                  <p className="text-sm text-gray-500">עלות רכישה</p>
                  <p className="text-lg font-medium">₪{(voucher.cost || 0).toLocaleString()}</p>
                </div>
              )}

              {voucher.code && (
                <div>
                  <p className="text-sm text-gray-500">קוד קופון</p>
                  <p className="text-lg font-mono font-medium">{voucher.code}</p>
                </div>
              )}

              {voucher.link && (
                <div>
                  <p className="text-sm text-gray-500">קישור לקופון</p>
                  <a 
                    href={voucher.link} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-lg text-sky-600 hover:underline flex items-center gap-2"
                  >
                    פתח באתר <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              )}
            </div>

            {voucher.notes && (
              <div>
                <p className="text-sm text-gray-500 mb-2">הערות</p>
                <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <p className="text-gray-700">{voucher.notes}</p>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* SMS Image Dialog */}
      <Dialog open={showSmsImage} onOpenChange={setShowSmsImage}>
        <DialogContent className="max-w-4xl max-h-[90vh] p-0">
          <DialogHeader className="p-4 pb-0">
            <DialogTitle>הודעת SMS - {voucher.name}</DialogTitle>
          </DialogHeader>
          <div className="relative w-full h-full overflow-auto p-4 pt-0">
            <img src={voucher.sms_image_url} alt="הודעת SMS" className="w-full h-auto rounded-lg" />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
