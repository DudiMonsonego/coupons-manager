import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Calendar, X, ExternalLink } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { differenceInDays, format } from "date-fns";
import { he } from "date-fns/locale";

export default function ExpiringVouchersAlert({ vouchers, user }) {
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  // Filter vouchers expiring within 7 days
  const expiringVouchers = vouchers.filter(v => {
    if (v.status === 'fully_used' || v.status === 'expired' || v.is_archived) return false;
    const daysLeft = differenceInDays(new Date(v.expiry_date), new Date());
    return daysLeft >= 0 && daysLeft <= 7;
  });

  useEffect(() => {
    // Check if already dismissed this session
    const dismissedKey = `expiring_alert_dismissed_${new Date().toDateString()}`;
    const wasDismissed = sessionStorage.getItem(dismissedKey);
    
    if (expiringVouchers.length > 0 && !wasDismissed && !dismissed) {
      setOpen(true);
    }
  }, [expiringVouchers.length, dismissed]);

  const handleDismiss = () => {
    const dismissedKey = `expiring_alert_dismissed_${new Date().toDateString()}`;
    sessionStorage.setItem(dismissedKey, 'true');
    setDismissed(true);
    setOpen(false);
  };

  if (expiringVouchers.length === 0) return null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-md max-h-[80vh] overflow-hidden">
        <DialogHeader>
          <div className="flex items-center gap-3 text-right">
            <div className="w-12 h-12 bg-amber-100 rounded-full flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="w-6 h-6 text-amber-600" />
            </div>
            <div>
              <DialogTitle className="text-xl text-amber-700">
                שוברים עומדים לפוג! ⏰
              </DialogTitle>
              <p className="text-sm text-gray-500 mt-1">
                {expiringVouchers.length} שוברים יפוגו בשבוע הקרוב
              </p>
            </div>
          </div>
        </DialogHeader>

        <div className="max-h-64 overflow-y-auto space-y-2 mt-4">
          {expiringVouchers.slice(0, 5).map(voucher => {
            const daysLeft = differenceInDays(new Date(voucher.expiry_date), new Date());
            return (
              <Link
                key={voucher.id}
                to={createPageUrl(`VoucherDetails?id=${voucher.id}`)}
                onClick={() => setOpen(false)}
                className="block"
              >
                <div className="flex items-center justify-between p-3 bg-amber-50 rounded-lg border border-amber-200 hover:bg-amber-100 transition-colors">
                  <div className="flex-1 min-w-0 text-right">
                    <p className="font-medium text-gray-800 truncate">{voucher.name}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <Calendar className="w-3 h-3 text-gray-500" />
                      <span className="text-xs text-gray-500">
                        {format(new Date(voucher.expiry_date), "d MMM", { locale: he })}
                      </span>
                    </div>
                  </div>
                  <Badge className={`flex-shrink-0 ${
                    daysLeft <= 1 ? 'bg-red-100 text-red-700 border-red-300' : 
                    daysLeft <= 3 ? 'bg-orange-100 text-orange-700 border-orange-300' :
                    'bg-amber-100 text-amber-700 border-amber-300'
                  }`}>
                    {daysLeft === 0 ? 'היום!' : daysLeft === 1 ? 'מחר' : `${daysLeft} ימים`}
                  </Badge>
                </div>
              </Link>
            );
          })}
          
          {expiringVouchers.length > 5 && (
            <p className="text-center text-sm text-gray-500 py-2">
              ועוד {expiringVouchers.length - 5} שוברים נוספים...
            </p>
          )}
        </div>

        <div className="flex gap-2 mt-4">
          <Button
            variant="outline"
            onClick={handleDismiss}
            className="flex-1"
          >
            <X className="w-4 h-4 ml-1" />
            סגור
          </Button>
          <Link to={createPageUrl("Dashboard")} className="flex-1" onClick={() => setOpen(false)}>
            <Button className="w-full bg-amber-500 hover:bg-amber-600">
              <ExternalLink className="w-4 h-4 ml-1" />
              צפה בכל השוברים
            </Button>
          </Link>
        </div>
      </DialogContent>
    </Dialog>
  );
}