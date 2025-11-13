import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Filter, X } from "lucide-react";

const categoryNames = {
  all: "כל הקטגוריות",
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
  all: "כל הסטטוסים",
  unused: "לא נוצל",
  partially_used: "נוצל חלקית",
  fully_used: "נוצל במלואו",
  expired: "פג תוקף"
};

export default function VoucherFilters({ filters, setFilters }) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const clearAdvancedFilters = () => {
    setFilters(prev => ({
      ...prev,
      minValue: undefined,
      maxValue: undefined,
      expiryDays: undefined
    }));
  };

  const hasAdvancedFilters = filters.minValue || filters.maxValue || filters.expiryDays;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-4">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-gray-500" />
          <Select value={filters.category} onValueChange={(value) => handleFilterChange("category", value)}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="קטגוריה" />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(categoryNames).map(([key, value]) => (
                <SelectItem key={key} value={key}>
                  {value}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-gray-500" />
          <Select value={filters.status} onValueChange={(value) => handleFilterChange("status", value)}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="סטטוס" />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(statusNames).map(([key, value]) => (
                <SelectItem key={key} value={key}>
                  {value}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="mr-auto"
        >
          {showAdvanced ? "הסתר" : "סינון מתקדם"}
        </Button>
      </div>

      {showAdvanced && (
        <div className="bg-gray-50 rounded-lg p-4 border border-gray-200 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-medium text-gray-700">סינון מתקדם</h4>
            {hasAdvancedFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearAdvancedFilters}
                className="text-red-600 hover:text-red-700"
              >
                <X className="w-4 h-4 ml-1" />
                נקה
              </Button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="text-sm text-gray-600">שווי מינימום (ש"ח)</label>
              <Input
                type="number"
                placeholder="0"
                value={filters.minValue || ""}
                onChange={(e) => handleFilterChange("minValue", e.target.value ? Number(e.target.value) : undefined)}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm text-gray-600">שווי מקסימום (ש"ח)</label>
              <Input
                type="number"
                placeholder="1000"
                value={filters.maxValue || ""}
                onChange={(e) => handleFilterChange("maxValue", e.target.value ? Number(e.target.value) : undefined)}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm text-gray-600">פוקע תוך (ימים)</label>
              <Input
                type="number"
                placeholder="30"
                value={filters.expiryDays || ""}
                onChange={(e) => handleFilterChange("expiryDays", e.target.value ? Number(e.target.value) : undefined)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}