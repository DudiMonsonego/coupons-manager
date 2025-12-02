import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ArrowRight,
  Edit,
  Archive,
  Shield,
  ExternalLink,
  MessageSquare,
  Eye,
  AlertCircle,
  Trash2
} from "lucide-react";
import ManualForm from "../components/voucher/ManualForm";
import { format, isAfter, startOfDay, addDays } from "date-fns";
import { he } from "date-fns/locale";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";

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

const getStatusClasses = (status) => {
  switch (status) {
    case "fully_used":
      return "bg-green-100 text-green-700 border-green-300";
    case "partially_used":
      return "bg-yellow-100 text-yellow-700 border-yellow-300";
    case "expired":
      return "bg-red-100 text-red-700 border-red-300";
    default:
      return "bg-sky-100 text-sky-700 border-sky-300";
  }
};

export default function VoucherDetails() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const voucherId = new URLSearchParams(window.location.search).get("id");

  const [isEditing, setIsEditing] = useState(false);
  const [showSmsImage, setShowSmsImage] = useState(false);

  const { data: user, isLoading: isUserLoading } = useQuery({
    queryKey: ["user"],
    queryFn: () => base44.auth.me(),
  });

  const { data: voucher, isLoading: isVoucherLoading } = useQuery({
    queryKey: ["voucher", voucherId],
    queryFn: async () => {
      const vouchers = await base44.entities.Voucher.filter({
        id: voucherId,
        family_id: user?.family_id
      });
      return vouchers[0] || null;
    },
    enabled: !!voucherId && !!user?.family_id,
  });

  const isLoading = isUserLoading || isVoucherLoading;

  const expiryDate = voucher ? new Date(voucher.expiry_date) : null;
  let finalStatus = voucher?.status;

  // תאריך התפוגה הוא עד סוף היום הזה, לכן פג תוקף רק ביום שאחריו
  if (expiryDate && finalStatus !== "fully_used") {
    const dayAfterExpiry = startOfDay(addDays(expiryDate, 1));
    const today = startOfDay(new Date());
    if (!isAfter(dayAfterExpiry, today)) {
      finalStatus = "expired";
    }
  }

  const canEdit = user && ["owner", "admin", "editor"].includes(user.family_role);
  const canDelete = user && ["owner", "admin"].includes(user.family_role);

  const updateVoucherMutation = useMutation({
    mutationFn: (data) => base44.entities.Voucher.update(voucherId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["voucher", voucherId] });
      queryClient.invalidateQueries({ queryKey: ["vouchers"] });
      setIsEditing(false);
      toast.success("השובר עודכן בהצלחה!");
    },
    onError: (error) => toast.error(`שגיאה בעדכון: ${error.message}`)
  });

  const archiveVoucherMutation = useMutation({
    mutationFn: () => base44.entities.Voucher.update(voucherId, { is_archived: true }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vouchers"] });
      toast.info(`השובר "${voucher.name}" הועבר לארכיון`);
      navigate(createPageUrl("Dashboard"));
    },
    onError: (error) => toast.error(`שגיאה בהעברה לארכיון: ${error.message}`)
  });

  const deleteVoucherMutation = useMutation({
    mutationFn: () => base44.entities.Voucher.delete(voucherId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vouchers"] });
      toast.success(`השובר "${voucher.name}" נמחק לצמיתות`);
      navigate(createPageUrl("Dashboard"));
    },
    onError: (error) => toast.error(`שגיאה במחיקה: ${error.message}`)
  });

  const handleUpdate = async (data) => {
    let updateData = { ...data };

    if (data.value_numeric !== null && data.value_numeric !== undefined) {
      const remaining = data.is_partial ?
        (data.value_numeric || 0) - (data.used_amount || 0) :
        data.value_numeric;

      updateData.remaining_amount = remaining;
      updateData.status =
        remaining === 0 ? "fully_used" :
        data.used_amount > 0 ? "partially_used" : "unused";
    } else {
      updateData.remaining_amount = null;
      updateData.status = "unused";
    }

    await updateVoucherMutation.mutateAsync(updateData);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-16 h-16 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!voucher) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20" dir="rtl">
        <Card className="border-2 border-red-200 shadow-xl rounded-2xl">
          <CardContent className="p-10 text-center">
            <div className="w-16 h-16 bg-red-50 border-4 border-red-300 rounded-full flex items-center justify-center mx-auto mb-6">
              <Shield className="w-8 h-8 text-red-600" />
            </div>
            <h2 className="text-3xl font-bold mb-3">שובר לא קיים</h2>
            <p className="text-gray-600 mb-6">
              השובר שחיפשת אינו קיים או שאין לך הרשאה לצפות בו.
            </p>
            <Button
              onClick={() => navigate(createPageUrl("Dashboard"))}
              className="bg-indigo-600 hover:bg-indigo-700">
              <ArrowRight className="w-5 h-5 ml-2" />
              חזור לדשבורד
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }
  
  if (!voucher) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-16 h-16 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const displayValue =
    voucher.value || (
      voucher.value_numeric !== null && voucher.value_numeric !== undefined ?
        `₪${voucher.value_numeric.toLocaleString()}` : "לא צוין"
    );

  const displayRemaining =
    voucher.value_numeric !== null && voucher.value_numeric !== undefined ?
      voucher.remaining_amount ?? voucher.value_numeric : null;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3" dir="rtl">
        <div className="flex gap-2 flex-wrap">
          {canEdit && (
            <Button
              onClick={() => setIsEditing(true)}
              className="bg-indigo-600 hover:bg-indigo-700 gap-2 flex-1 sm:flex-none"
              disabled={finalStatus === "fully_used" || finalStatus === "expired"}>
              <Edit className="w-4 h-4" />
              <span className="sm:inline">ערוך</span>
            </Button>
          )}

          {canDelete && (
            <>
              <Button
                variant="outline"
                onClick={() => archiveVoucherMutation.mutate()}
                className="gap-2 border-gray-300 hover:bg-gray-50 flex-1 sm:flex-none">
                <Archive className="w-4 h-4 text-gray-600" />
                <span className="sm:inline">ארכיון</span>
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  if (confirm(`האם אתה בטוח שברצונך למחוק את השובר "${voucher.name}" לצמיתות?`)) {
                    deleteVoucherMutation.mutate();
                  }
                }}
                className="gap-2 border-red-200 hover:bg-red-50 text-red-600 flex-1 sm:flex-none">
                <Trash2 className="w-4 h-4" />
                <span className="sm:inline">מחק</span>
              </Button>
            </>
          )}
        </div>

        <Button
                        variant="outline"
                        onClick={() => navigate(createPageUrl("Dashboard"))}
                        className="text-gray-600 gap-2 hover:bg-gray-100 w-full sm:w-auto border-2">
                        חזור לדשבורד
                        <ArrowRight className="w-4 h-4" />
                      </Button>
      </div>

      <Card className="border-2 border-gray-100 shadow-xl rounded-3xl overflow-hidden">
        {(voucher.brand_logo_url || voucher.image_url) && (
          <div className="relative h-48 sm:h-64 bg-gray-50 flex items-center justify-center p-4">
            <img
              src={voucher.brand_logo_url || voucher.image_url}
              alt={voucher.name}
              className={`max-h-full max-w-full ${voucher.brand_logo_url ? "object-contain" : "object-cover"}`}
            />
          </div>
        )}

        <CardHeader className="bg-white border-b border-gray-100 p-6 md:p-8">
          <div className="flex items-start justify-between text-right">
            <div>
              <CardTitle className="text-4xl font-extrabold text-gray-800 mb-2">
                {voucher.name}
              </CardTitle>

              <div className="flex flex-wrap gap-2">
                <Badge variant="outline" className="bg-gray-100 border-gray-300">
                  {categoryNames[voucher.category] || categoryNames.other}
                </Badge>

                {voucher.tag && (
                  <Badge variant="outline" className="text-indigo-600 bg-indigo-50 border-indigo-300">
                    {voucher.tag}
                  </Badge>
                )}
              </div>
            </div>

            <Badge className={`text-lg px-4 py-2 font-semibold border-2 h-auto ${getStatusClasses(finalStatus)}`}>
              {statusNames[finalStatus]}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="p-6 md:p-8 space-y-8">
          <div className="grid md:grid-cols-3 gap-6">
            <div className="bg-gray-50 rounded-2xl p-6 border-2 border-gray-100 shadow-sm text-right">
              <p className="text-sm text-gray-500 mb-2">שווי כולל</p>
              <p className="text-3xl font-bold text-gray-700">{displayValue}</p>
            </div>

            {displayRemaining !== null && (
              <div className="bg-green-50 rounded-2xl p-6 border-2 border-green-200 shadow-md text-right">
                <p className="text-sm text-gray-600 mb-2">יתרה נותרת</p>
                <p className="text-3xl font-bold text-green-700">
                  ₪{displayRemaining.toLocaleString()}
                </p>
              </div>
            )}

            {voucher.cost && (
              <div className="bg-indigo-50 rounded-2xl p-6 border-2 border-indigo-200 shadow-sm text-right">
                <p className="text-sm text-gray-600 mb-2">עלות רכישה</p>
                <p className="text-3xl font-bold text-indigo-700">
                  ₪{voucher.cost.toLocaleString()}
                </p>
              </div>
            )}
          </div>

          {finalStatus === "expired" && (
            <div className="bg-red-50 rounded-2xl p-6 border-2 border-red-300 flex items-center gap-4 text-right">
              <AlertCircle className="w-8 h-8 text-red-600 flex-shrink-0" />
              <div>
                <p className="text-xl font-bold text-red-700 mb-1">השובר פג תוקף</p>
                <p className="text-gray-600">
                  תוקף פג ב־{format(expiryDate, "d MMMM yyyy", { locale: he })}.
                </p>
              </div>
            </div>
          )}

          {voucher.is_partial && voucher.value_numeric > 0 && (
            <div className="bg-yellow-50 rounded-2xl p-6 border-2 border-yellow-200 text-right">
              <div className="flex items-center justify-between mb-3">
                <span className="text-lg font-medium text-gray-700">ניצול השובר</span>
                <span className="text-2xl font-bold text-yellow-700">
                  ₪{voucher.used_amount.toLocaleString()} נוצלו
                </span>
              </div>

              <div className="w-full bg-yellow-200 rounded-full h-4">
                <div
                  className="bg-gradient-to-r from-yellow-500 to-orange-500 h-4 rounded-full"
                  style={{ width: `${(voucher.used_amount / voucher.value_numeric) * 100}%` }}
                />
              </div>

              <p className="text-sm text-gray-600 mt-2">
                נוצל {((voucher.used_amount / voucher.value_numeric) * 100).toFixed(0)}% מהשובר.
              </p>
            </div>
          )}

          <div className="grid md:grid-cols-2 gap-6 text-right pt-4 border-t border-gray-100">
            <div className="space-y-5">
              <DetailItem
                label="תאריך תוקף"
                value={format(expiryDate, "d MMMM yyyy", { locale: he })}
              />

              {voucher.code && (
                <DetailItem
                  label="קוד קופון"
                  value={
                    <span className="text-lg font-mono font-bold bg-gray-100 p-2 rounded-lg inline-block">
                      {voucher.code}
                    </span>
                  }
                />
              )}

              {voucher.link && (
                <div>
                  <p className="text-sm text-gray-500 mb-1">קישור</p>
                  <a
                    href={voucher.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-indigo-600 hover:text-indigo-700 hover:underline inline-flex items-start gap-2">
                    <span className="break-all text-base">{voucher.link}</span>
                    <ExternalLink className="w-4 h-4 flex-shrink-0 mt-1" />
                  </a>
                </div>
              )}
            </div>

            <div className="space-y-5">
              {voucher.notes && (
                <div>
                  <p className="text-sm text-gray-500 mb-2">הערות</p>
                  <div className="bg-gray-50 rounded-lg p-4 border border-gray-200 shadow-inner">
                    <p className="text-gray-700 whitespace-pre-wrap break-words">
                      {voucher.notes}
                    </p>
                  </div>
                </div>
              )}

              {voucher.sms_image_url && (
                <div className="bg-blue-50 rounded-2xl p-4 border-2 border-blue-200">
                  <div className="flex items-center gap-2 mb-3 text-right">
                    <MessageSquare className="w-5 h-5 text-blue-600" />
                    <h4 className="font-semibold text-gray-700">תמונת SMS</h4>
                  </div>

                  <div className="relative">
                    <img
                      src={voucher.sms_image_url}
                      alt="SMS"
                      className="w-full h-40 object-contain rounded-xl border border-blue-300 bg-white cursor-pointer hover:opacity-90"
                      onClick={() => setShowSmsImage(true)}
                    />

                    <Button
                      variant="link"
                      size="sm"
                      onClick={() => setShowSmsImage(true)}
                      className="w-full text-blue-600 hover:text-blue-700 mt-2">
                      <Eye className="w-4 h-4 ml-2" />
                      הצג תמונה
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog open={showSmsImage} onOpenChange={setShowSmsImage}>
        <DialogContent className="max-w-4xl max-h-[95vh] p-0 overflow-hidden rounded-2xl">
          <DialogHeader className="p-4 bg-gray-50 border-b border-gray-200">
            <DialogTitle className="text-xl font-bold text-gray-800 text-right">
              הודעת SMS — {voucher.name}
            </DialogTitle>
          </DialogHeader>

          <div className="relative w-full h-full overflow-auto p-2">
            <img
              src={voucher.sms_image_url}
              alt="SMS"
              className="w-full h-auto rounded-lg shadow-lg"
            />
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditing} onOpenChange={setIsEditing}>
        <DialogContent className="max-w-4xl max-h-[95vh] overflow-y-auto p-0 rounded-2xl">
          <DialogHeader className="p-6 bg-indigo-600 rounded-t-2xl">
            <DialogTitle className="text-2xl font-bold text-white text-right">
              עריכת שובר: {voucher.name}
            </DialogTitle>
          </DialogHeader>

          <div className="p-6">
            <ManualForm
              onSubmit={handleUpdate}
              isLoading={updateVoucherMutation.isPending}
              initialData={voucher}
              user={user}
              onCancel={() => setIsEditing(false)}
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

const DetailItem = ({ label, value }) => (
  <div>
    <p className="text-sm text-gray-500 mb-1">{label}</p>
    <p className="text-xl font-medium text-gray-800">{value}</p>
  </div>
);