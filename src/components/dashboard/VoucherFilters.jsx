import React, { useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Filter, Calendar, DollarSign } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

const categoryNames = {
  all: "כל הקטגוריות",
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
  all: "כל הסטטוסים",
  unused: "לא נוצל",
  partially_used: "נוצל חלקית",
  fully_used: "נוצל במלואו",
  expired: "פג תוקף"
};

export default function VoucherFilters({ filters, setFilters }) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [minValue, setMinValue] = useState("");
  const [maxValue, setMaxValue] = useState("");
  const [expiryDays, setExpiryDays] = useState("");

  const applyAdvancedFilters = () => {
    setFilters({
      ...filters,
      minValue: minValue ? parseFloat(minValue) : undefined,
      maxValue: maxValue ? parseFloat(maxValue) : undefined,
      expiryDays: expiryDays ? parseInt(expiryDays) : undefined,
    });
    setShowAdvanced(false);
  };

  const clearAdvancedFilters = () => {
    setMinValue("");
    setMaxValue("");
    setExpiryDays("");
    setFilters({
      ...filters,
      minValue: undefined,
      maxValue: undefined,
      expiryDays: undefined,
    });
  };

  const hasAdvancedFilters = filters.minValue || filters.maxValue || filters.expiryDays;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-4">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-gray-500" />
          <Select
            value={filters.category}
            onValueChange={(value) => setFilters({ ...filters, category: value })}
          >
            <SelectTrigger className="w-40 border-sky-200">
              <SelectValue />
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
          <Select
            value={filters.status}
            onValueChange={(value) => setFilters({ ...filters, status: value })}
          >
            <SelectTrigger className="w-40 border-sky-200">
              <SelectValue />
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

        <Popover open={showAdvanced} onOpenChange={setShowAdvanced}>
          <PopoverTrigger asChild>
            <Button variant="outline" className="gap-2">
              <Filter className="w-4 h-4" />
              סינון מתקדם
              {hasAdvancedFilters && (
                <span className="w-2 h-2 bg-sky-500 rounded-full" />
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-80" align="start">
            <div className="space-y-4">
              <div>
                <h4 className="font-semibold mb-3 text-right">סינון מתקדם</h4>
              </div>

              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <DollarSign className="w-4 h-4" />
                  טווח שווי
                </Label>
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    type="number"
                    placeholder="מינימום"
                    value={minValue}
                    onChange={(e) => setMinValue(e.target.value)}
                    className="border-sky-200"
                  />
                  <Input
                    type="number"
                    placeholder="מקסימום"
                    value={maxValue}
                    onChange={(e) => setMaxValue(e.target.value)}
                    className="border-sky-200"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  תוקף עד X ימים
                </Label>
                <Input
                  type="number"
                  placeholder="מספר ימים"
                  value={expiryDays}
                  onChange={(e) => setExpiryDays(e.target.value)}
                  className="border-sky-200"
                />
                <p className="text-xs text-gray-500">
                  הצג רק שוברים שפוקעים ב-X ימים הקרובים
                </p>
              </div>

              <div className="flex gap-2 pt-2">
                <Button
                  onClick={applyAdvancedFilters}
                  className="flex-1 bg-sky-500"
                  size="sm"
                >
                  החל סינון
                </Button>
                <Button
                  variant="outline"
                  onClick={clearAdvancedFilters}
                  size="sm"
                >
                  נקה
                </Button>
              </div>
            </div>
          </PopoverContent>
        </Popover>

        {hasAdvancedFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearAdvancedFilters}
            className="text-sky-600"
          >
            נקה סינון מתקדם
          </Button>
        )}
      </div>

      {hasAdvancedFilters && (
        <div className="flex flex-wrap gap-2">
          {filters.minValue && (
            <div className="bg-sky-100 text-sky-800 px-3 py-1 rounded-full text-sm flex items-center gap-2">
              מינימום: ₪{filters.minValue}
              <button
                onClick={() => setFilters({ ...filters, minValue: undefined })}
                className="hover:bg-sky-200 rounded-full w-4 h-4 flex items-center justify-center"
              >
                ×
              </button>
            </div>
          )}
          {filters.maxValue && (
            <div className="bg-sky-100 text-sky-800 px-3 py-1 rounded-full text-sm flex items-center gap-2">
              מקסימום: ₪{filters.maxValue}
              <button
                onClick={() => setFilters({ ...filters, maxValue: undefined })}
                className="hover:bg-sky-200 rounded-full w-4 h-4 flex items-center justify-center"
              >
                ×
              </button>
            </div>
          )}
          {filters.expiryDays && (
            <div className="bg-orange-100 text-orange-800 px-3 py-1 rounded-full text-sm flex items-center gap-2">
              פוקע עד {filters.expiryDays} ימים
              <button
                onClick={() => setFilters({ ...filters, expiryDays: undefined })}
                className="hover:bg-orange-200 rounded-full w-4 h-4 flex items-center justify-center"
              >
                ×
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}