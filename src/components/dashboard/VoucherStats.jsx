import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Ticket, AlertCircle } from "lucide-react";
import { differenceInDays } from "date-fns";

export default function VoucherStats({ vouchers }) {
  const unusedCount = vouchers.filter(v => v.status === 'unused').length;
  const partiallyUsedCount = vouchers.filter(v => v.status === 'partially_used').length;

  // Calculate expiring soon
  const today = new Date();
  const expiringSoonCount = vouchers.filter(v => {
    if (v.status === 'expired' || v.status === 'fully_used') return false;
    const daysUntilExpiry = differenceInDays(new Date(v.expiry_date), today);
    return daysUntilExpiry >= 0 && daysUntilExpiry <= 30;
  }).length;

  const stats = [
    {
      title: "שוברים פעילים",
      value: unusedCount + partiallyUsedCount,
      icon: Ticket,
      gradient: "from-violet-500 to-purple-600",
      bgGradient: "from-violet-50 to-purple-50",
      iconBg: "bg-gradient-to-br from-violet-400 to-purple-500",
    },
    {
      title: "פוקעים בחודש הקרוב",
      value: expiringSoonCount,
      icon: AlertCircle,
      gradient: "from-amber-500 to-orange-600",
      bgGradient: "from-amber-50 to-orange-50",
      iconBg: "bg-gradient-to-br from-amber-400 to-orange-500",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {stats.map((stat, index) => (
        <Card 
          key={index} 
          className={`border-none shadow-xl hover:shadow-2xl transition-all duration-300 bg-gradient-to-br ${stat.bgGradient} overflow-hidden relative group`}
        >
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-16 translate-x-16 group-hover:scale-150 transition-transform duration-500" />
          <CardContent className="p-8 relative z-10">
            <div className="flex items-center justify-between">
              <div className="text-right flex-1">
                <p className="text-sm font-medium text-gray-600 mb-2">{stat.title}</p>
                <p className={`text-5xl font-bold bg-gradient-to-r ${stat.gradient} bg-clip-text text-transparent`}>
                  {stat.value}
                </p>
              </div>
              <div className={`w-20 h-20 rounded-2xl ${stat.iconBg} flex items-center justify-center shadow-lg`}>
                <stat.icon className="w-10 h-10 text-white" />
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}