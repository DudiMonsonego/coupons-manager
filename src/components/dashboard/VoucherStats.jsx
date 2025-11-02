import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Ticket, DollarSign, AlertCircle, CheckCircle } from "lucide-react";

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

export default function VoucherStats({ vouchers }) {
  const totalValue = vouchers.reduce((sum, v) => {
    if (v.status === 'expired' || v.status === 'fully_used') return sum;
    return sum + (v.remaining_amount || v.value || 0);
  }, 0);

  const unusedCount = vouchers.filter(v => v.status === 'unused').length;
  const partiallyUsedCount = vouchers.filter(v => v.status === 'partially_used').length;

  const categoryBreakdown = vouchers.reduce((acc, v) => {
    if (v.status !== 'expired' && v.status !== 'fully_used') {
      acc[v.category] = (acc[v.category] || 0) + 1;
    }
    return acc;
  }, {});

  const topCategory = Object.entries(categoryBreakdown).sort((a, b) => b[1] - a[1])[0];

  const stats = [
    {
      title: "סה\"כ שוברים פעילים",
      value: unusedCount + partiallyUsedCount,
      icon: Ticket,
      color: "from-sky-400 to-sky-600",
      bgColor: "bg-sky-50",
    },
    {
      title: "שווי כולל",
      value: `₪${totalValue.toLocaleString()}`,
      icon: DollarSign,
      color: "from-emerald-400 to-emerald-600",
      bgColor: "bg-emerald-50",
    },
    {
      title: "שוברים שלמים",
      value: unusedCount,
      icon: CheckCircle,
      color: "from-teal-400 to-teal-600",
      bgColor: "bg-teal-50",
    },
    {
      title: "קטגוריה מובילה",
      value: topCategory ? categoryNames[topCategory[0]] : "-",
      icon: AlertCircle,
      color: "from-purple-400 to-purple-600",
      bgColor: "bg-purple-50",
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat, index) => (
        <Card key={index} className="border-none shadow-lg hover:shadow-xl transition-shadow">
          <CardContent className="p-6">
            <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${stat.color} ${stat.bgColor} flex items-center justify-center mb-4`}>
              <stat.icon className="w-6 h-6 text-white" />
            </div>
            <p className="text-sm text-gray-500 mb-1">{stat.title}</p>
            <p className="text-2xl font-bold text-gray-800">{stat.value}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}