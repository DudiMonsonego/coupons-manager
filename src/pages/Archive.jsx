import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RefreshCw, Trash2, Search, Calendar } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { he } from "date-fns/locale";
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

export default function Archive() {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me(),
  });

  const { data: archivedVouchers = [], isLoading } = useQuery({
    queryKey: ['archived-vouchers', user?.family_id],
    queryFn: async () => {
      if (!user?.family_id) return [];
      return await base44.entities.Voucher.filter({
        family_id: user.family_id,
        is_archived: true
      }, '-updated_date');
    },
    enabled: !!user?.family_id,
  });

  const restoreVoucherMutation = useMutation({
    mutationFn: (id) => base44.entities.Voucher.update(id, { is_archived: false }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['archived-vouchers'] });
      queryClient.invalidateQueries({ queryKey: ['vouchers'] });
      toast.success("השובר שוחזר בהצלחה");
    },
  });

  const deleteVoucherMutation = useMutation({
    mutationFn: (id) => base44.entities.Voucher.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['archived-vouchers'] });
      toast.success("השובר נמחק לצמיתות");
    },
  });

  const filteredVouchers = archivedVouchers.filter(voucher =>
    voucher.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (voucher.code && voucher.code.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const canRestore = user && ['owner', 'admin', 'editor'].includes(user.family_role);
  const canDelete = user && ['owner', 'admin'].includes(user.family_role);

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      <div className="bg-gradient-to-r from-gray-500 to-gray-600 rounded-3xl p-8 shadow-2xl text-white">
        <h1 className="text-3xl font-bold mb-2 text-right">ארכיון שוברים</h1>
        <p className="text-gray-200 text-right">שוברים פגי תוקף / נמחקו מהדשבורד הראשי</p>
      </div>

      <div className="bg-white/80 backdrop-blur-sm rounded-3xl p-6 shadow-xl border-2 border-gray-200">
        <div className="relative mb-6">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <Input
            placeholder="חיפוש לפי שם או קוד..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pr-10 border-2 border-gray-200 focus:border-gray-500 text-right rounded-xl"
          />
        </div>

        {isLoading ? (
          <div className="text-center py-12">
            <div className="inline-block w-12 h-12 border-4 border-gray-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filteredVouchers.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg">
              {searchQuery ? "לא נמצאו שוברים מתאימים" : "אין שוברים בארכיון"}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredVouchers.map((voucher) => (
              <Card key={voucher.id} className="border-none shadow-lg hover:shadow-xl transition-all">
                <CardContent className="p-5">
                  <div className="flex items-center gap-4">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-lg text-gray-800 truncate text-right">{voucher.name}</h3>
                      <div className="flex flex-wrap items-center gap-2 mt-2">
                        <Badge variant="outline" className="gap-1">
                          {categoryNames[voucher.category]}
                        </Badge>
                        <Badge variant="outline" className="gap-1">
                          <Calendar className="w-3 h-3" />
                          {format(new Date(voucher.expiry_date), "d MMM yyyy", { locale: he })}
                        </Badge>
                        {voucher.value && (
                          <Badge className="bg-gray-100 text-gray-700">
                            {voucher.value}
                          </Badge>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {canRestore && (
                        <Button
                          size="icon"
                          variant="outline"
                          className="hover:bg-green-50 text-green-600 border-2"
                          onClick={() => restoreVoucherMutation.mutate(voucher.id)}
                        >
                          <RefreshCw className="w-4 h-4" />
                        </Button>
                      )}
                      {canDelete && (
                        <Button
                          size="icon"
                          variant="outline"
                          className="hover:bg-red-50 text-red-600 border-2"
                          onClick={() => {
                            if (confirm("האם אתה בטוח? המחיקה היא לצמיתות!")) {
                              deleteVoucherMutation.mutate(voucher.id);
                            }
                          }}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}