import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Calendar } from "lucide-react";
import { differenceInDays, format } from "date-fns";
import { he } from "date-fns/locale";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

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

export default function ExpiringVouchers({ vouchers }) {
  const today = new Date();
  
  const expiringVouchers = vouchers
    .filter(v => {
      if (v.status === 'expired' || v.status === 'fully_used') return false;
      const daysUntilExpiry = differenceInDays(new Date(v.expiry_date), today);
      return daysUntilExpiry >= 0 && daysUntilExpiry <= 30;
    })
    .sort((a, b) => new Date(a.expiry_date) - new Date(b.expiry_date))
    .slice(0, 5);

  if (expiringVouchers.length === 0) return null;

  return (
    <Card className="border-none shadow-lg bg-gradient-to-br from-orange-50 to-red-50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-orange-800">
          <AlertTriangle className="w-5 h-5" />
          שוברים שעומדים לפקוע בקרוב
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {expiringVouchers.map((voucher) => {
            const daysLeft = differenceInDays(new Date(voucher.expiry_date), today);
            const displayValue = voucher.value || (voucher.value_numeric ? `₪${voucher.value_numeric.toLocaleString()}` : "");
            
            return (
              <Link
                key={voucher.id}
                to={createPageUrl(`VoucherDetails?id=${voucher.id}`)}
                className="block"
              >
                <div className="bg-white rounded-xl p-4 border border-orange-200 hover:shadow-md transition-all">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <h4 className="font-semibold text-gray-800 mb-1">{voucher.name}</h4>
                      <div className="flex items-center gap-2 text-sm text-gray-500">
                        <Calendar className="w-4 h-4" />
                        <span>{format(new Date(voucher.expiry_date), "d MMMM yyyy", { locale: he })}</span>
                        <Badge variant={daysLeft <= 7 ? "destructive" : "secondary"} className="mr-2">
                          {daysLeft === 0 ? "פוקע היום!" : `נשארו ${daysLeft} ימים`}
                        </Badge>
                      </div>
                    </div>
                    <div className="text-left">
                      <p className="text-lg font-bold text-sky-600">
                        {displayValue}
                      </p>
                      <Badge variant="outline" className="text-xs">
                        {categoryNames[voucher.category]}
                      </Badge>
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}