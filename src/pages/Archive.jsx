
import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Archive as ArchiveIcon, RotateCcw, Trash2, Search } from "lucide-react";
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

export default function Archive() {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me(),
  });

  const { data: archivedVouchers, isLoading } = useQuery({
    queryKey: ['archived-vouchers', user?.family_id],
    queryFn: () => base44.entities.Voucher.filter({ 
      is_archived: true,
      family_id: user?.family_id 
    }, '-updated_date'),
    initialData: [],
    enabled: !!user?.family_id,
  });

  const restoreVoucherMutation = useMutation({
    mutationFn: (id) => base44.entities.Voucher.update(id, { is_archived: false }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['archived-vouchers', user?.family_id] });
      queryClient.invalidateQueries({ queryKey: ['vouchers', user?.family_id] });
    },
  });

  const deleteVoucherMutation = useMutation({
    mutationFn: (id) => base44.entities.Voucher.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['archived-vouchers', user?.family_id] });
    },
  });

  const filteredVouchers = archivedVouchers.filter(voucher =>
    voucher.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    voucher.code?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      <div className="bg-gradient-to-r from-gray-700 to-gray-900 rounded-3xl p-8 shadow-2xl text-white">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center">
            <ArchiveIcon className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-bold">ארכיון שוברים</h1>
            <p className="text-gray-300">שוברים משפחתיים שנוצלו או שפג תוקפם</p>
          </div>
        </div>
      </div>

      <Card className="border-none shadow-lg">
        <CardHeader>
          <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
            <CardTitle>שוברים בארכיון ({filteredVouchers.length})</CardTitle>
            <div className="relative w-full md:w-80">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <Input
                placeholder="חיפוש בארכיון..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pr-10 border-gray-300"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-12">
              <div className="inline-block w-12 h-12 border-4 border-gray-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : filteredVouchers.length === 0 ? (
            <div className="text-center py-12">
              <ArchiveIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 text-lg">
                {searchQuery ? "לא נמצאו תוצאות" : "הארכיון ריק"}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredVouchers.map((voucher) => (
                <Card key={voucher.id} className="border-gray-200 hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-4">
                      {voucher.image_url && (
                        <img
                          src={voucher.image_url}
                          alt={voucher.name}
                          className="w-20 h-20 rounded-lg object-cover opacity-70"
                        />
                      )}
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-lg text-gray-700 truncate">{voucher.name}</h3>
                        <div className="flex flex-wrap items-center gap-2 mt-2">
                          <Badge variant="outline" className="bg-gray-50">
                            {categoryNames[voucher.category]}
                          </Badge>
                          <span className="text-sm text-gray-500">
                            פג תוקף: {format(new Date(voucher.expiry_date), "d MMM yyyy", { locale: he })}
                          </span>
                        </div>
                      </div>
                      <div className="text-left">
                        <p className="text-xl font-bold text-gray-400 line-through">
                          ₪{voucher.value.toLocaleString()}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="icon"
                          variant="outline"
                          className="hover:bg-green-50 text-green-600"
                          onClick={() => restoreVoucherMutation.mutate(voucher.id)}
                        >
                          <RotateCcw className="w-4 h-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="outline"
                          className="hover:bg-red-50 text-red-600"
                          onClick={() => {
                            if (confirm("האם אתה בטוח שברצונך למחוק את השובר לצמיתות?")) {
                              deleteVoucherMutation.mutate(voucher.id);
                            }
                          }}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
