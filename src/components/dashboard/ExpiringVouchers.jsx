import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Calendar, Tag } from "lucide-react";
import { differenceInDays, format } from "date-fns";
import { he } from "date-fns/locale";
import { Link } from "react-router-dom";
// הוסר הייבוא הבעייתי והוחלף בפונקציית ברירת מחדל פשוטה לצורך הפעלה עצמאית
const createPageUrl = (path) => `/${path}`; 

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
  
  // **תיקון שגיאת 'undefined':** מוודא ש-vouchers הוא מערך, אחרת משתמש במערך ריק
  const safeVouchers = vouchers || [];
  
  const expiringVouchers = safeVouchers
    .filter(v => {
      // מסנן שוברים שלא נוצלו במלואם ושפגי התוקף שלהם בטווח 30 הימים הקרובים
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
                  {/* **התיקון:** שימוש ב-flex-wrap כדי לאפשר לשווי/קטגוריה לרדת שורה במידת הצורך */}
                  <div className="flex justify-between gap-3 items-start flex-wrap">
                    {/* החלק הימני (כותרת ותאריך) */}
                    <div className="flex-1 min-w-0 pr-2">
                      {/* הוספת truncate לכותרת למניעת גלישת שורה ארוכה מדי */}
                      <h4 className="font-semibold text-gray-800 mb-1 truncate">{voucher.name}</h4>
                      <div className="flex items-center gap-2 text-sm text-gray-500 flex-wrap">
                        <Calendar className="w-4 h-4 flex-shrink-0" />
                        {/* **תיקון תאריך:** שינוי פורמט לתאריך קצר יותר (d MMM yyyy) */}
                        <span className="flex-shrink-0">{format(new Date(voucher.expiry_date), "d MMM yyyy", { locale: he })}</span>
                        <Badge 
                          variant={daysLeft <= 7 ? "destructive" : "secondary"} 
                          className="mr-2 text-xs flex-shrink-0"
                        >
                          {daysLeft === 0 ? "פוקע היום!" : `נשארו ${daysLeft} ימים`}
                        </Badge>
                      </div>
                    </div>
                    {/* החלק השמאלי (שווי וקטגוריה) */}
                    <div className="text-left flex-shrink-0">
                      <p className="text-lg font-bold text-sky-600">
                        {displayValue}
                      </p>
                      <Badge variant="outline" className="text-xs mt-1 flex items-center gap-1">
                        <Tag className="w-3 h-3" />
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