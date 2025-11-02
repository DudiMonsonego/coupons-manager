import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, Edit, Archive, Sparkles, Loader2 } from "lucide-react";
import ManualForm from "../components/voucher/ManualForm";
import { format } from "date-fns";
import { he } from "date-fns/locale";

const categoryNames = {
  food: "מזון",
  pharmacy: "פארם",
  entertainment: "בילויים",
  fuel: "דלק",
  gifts: "מתנות",
  clothing: "ביגוד",
  attractions: "אטרקציות",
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
  const [aiSummary, setAiSummary] = useState(null);
  const [loadingSummary, setLoadingSummary] = useState(false);

  const { data: voucher, isLoading } = useQuery({
    queryKey: ['voucher', voucherId],
    queryFn: async () => {
      const vouchers = await base44.entities.Voucher.filter({ id: voucherId });
      return vouchers[0];
    },
    enabled: !!voucherId,
  });

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me(),
  });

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

  const generateAiSummary = async () => {
    if (!voucher) return;
    
    setLoadingSummary(true);
    try {
      const summary = await base44.integrations.Core.InvokeLLM({
        prompt: `צור סיכום חכם ומועיל על השובר הבא:
        
שם: ${voucher.name}
קטגוריה: ${categoryNames[voucher.category]}
שווי: ₪${voucher.value}
יתרה: ₪${voucher.remaining_amount || voucher.value}
תוקף: ${format(new Date(voucher.expiry_date), "d MMMM yyyy", { locale: he })}
${voucher.notes ? `הערות: ${voucher.notes}` : ''}
${voucher.tag ? `תגית: ${voucher.tag}` : ''}

אנא צור סיכום קצר (2-3 משפטים) שכולל:
1. המלצות לשימוש אופטימלי בשובר
2. תזכורות חשובות
3. טיפים לניצול מקסימלי של השובר

התשובה בעברית, באופן ידידותי ומועיל.`,
      });
      
      setAiSummary(summary);
    } catch (error) {
      console.error("Error generating AI summary:", error);
    }
    setLoadingSummary(false);
  };

  const handleUpdate = async (data) => {
    const remaining = data.is_partial 
      ? data.value - (data.used_amount || 0)
      : data.value;
    
    await updateVoucherMutation.mutateAsync({
      ...data,
      remaining_amount: remaining,
      status: remaining === 0 ? 'fully_used' : (data.used_amount > 0 ? 'partially_used' : 'unused'),
    });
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
        <Card>
          <CardContent className="p-12 text-center">
            <p className="text-gray-500">השובר לא נמצא</p>
            <Button onClick={() => navigate(createPageUrl("Dashboard"))} className="mt-4">
              חזור לדשבורד
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isEditing) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-6">
        <Card className="border-none shadow-2xl">
          <CardHeader className="bg-gradient-to-r from-sky-500 to-teal-500 text-white rounded-t-2xl">
            <div className="flex items-center justify-between">
              <CardTitle className="text-2xl">עריכת שובר</CardTitle>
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
          <Button
            variant="outline"
            onClick={() => archiveVoucherMutation.mutate()}
            className="gap-2"
          >
            <Archive className="w-4 h-4" />
            העבר לארכיון
          </Button>
          <Button
            onClick={() => setIsEditing(true)}
            className="bg-sky-500 hover:bg-sky-600 gap-2"
          >
            <Edit className="w-4 h-4" />
            ערוך
          </Button>
        </div>
      </div>

      {/* AI Summary Card */}
      {!aiSummary && !loadingSummary && (
        <Card className="border-none shadow-lg bg-gradient-to-br from-purple-50 to-pink-50 border-2 border-purple-200">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gradient-to-br from-purple-400 to-pink-500 rounded-xl flex items-center justify-center">
                  <Sparkles className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-800">סיכום חכם עם AI</h3>
                  <p className="text-sm text-gray-600">קבל המלצות וטיפים לשימוש בשובר</p>
                </div>
              </div>
              <Button
                onClick={generateAiSummary}
                className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
              >
                <Sparkles className="w-4 h-4 ml-2" />
                צור סיכום
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {loadingSummary && (
        <Card className="border-none shadow-lg bg-gradient-to-br from-purple-50 to-pink-50 border-2 border-purple-200">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <Loader2 className="w-6 h-6 text-purple-500 animate-spin" />
              <p className="text-gray-700">מייצר סיכום חכם...</p>
            </div>
          </CardContent>
        </Card>
      )}

      {aiSummary && (
        <Card className="border-none shadow-lg bg-gradient-to-br from-purple-50 to-pink-50 border-2 border-purple-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-purple-800">
              <Sparkles className="w-5 h-5" />
              סיכום חכם עם AI
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">{aiSummary}</p>
          </CardContent>
        </Card>
      )}

      <Card className="border-none shadow-2xl overflow-hidden">
        {voucher.image_url && (
          <div className="relative h-64 bg-gradient-to-br from-sky-100 to-teal-100">
            <img
              src={voucher.image_url}
              alt={voucher.name}
              className="w-full h-full object-cover"
            />
          </div>
        )}
        
        <CardHeader className="bg-gradient-to-r from-sky-500 to-teal-500 text-white">
          <div className="flex items-start justify-between">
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
            <div className="bg-gradient-to-br from-sky-50 to-teal-50 rounded-2xl p-6 border border-sky-200">
              <p className="text-sm text-gray-600 mb-2">שווי מקורי</p>
              <p className="text-4xl font-bold text-sky-600">₪{voucher.value.toLocaleString()}</p>
            </div>

            <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-2xl p-6 border border-emerald-200">
              <p className="text-sm text-gray-600 mb-2">יתרה נותרת</p>
              <p className="text-4xl font-bold text-emerald-600">
                ₪{(voucher.remaining_amount || voucher.value).toLocaleString()}
              </p>
            </div>
          </div>

          {voucher.is_partial && voucher.used_amount > 0 && (
            <div className="bg-yellow-50 rounded-2xl p-6 border border-yellow-200">
              <div className="flex items-center justify-between mb-3">
                <span className="font-medium text-gray-700">כבר נוצל</span>
                <span className="text-2xl font-bold text-yellow-700">₪{voucher.used_amount}</span>
              </div>
              <div className="w-full bg-yellow-200 rounded-full h-3">
                <div
                  className="bg-gradient-to-r from-yellow-400 to-orange-500 h-3 rounded-full transition-all"
                  style={{ width: `${(voucher.used_amount / voucher.value) * 100}%` }}
                />
              </div>
              <p className="text-sm text-gray-600 mt-2">
                נוצל {((voucher.used_amount / voucher.value) * 100).toFixed(0)}% מהשובר
              </p>
            </div>
          )}

          <div className="grid md:grid-cols-2 gap-6">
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
                  <p className="text-lg font-medium">₪{voucher.cost}</p>
                </div>
              )}

              {voucher.code && (
                <div>
                  <p className="text-sm text-gray-500">קוד קופון</p>
                  <p className="text-lg font-mono font-medium">{voucher.code}</p>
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
    </div>
  );
}