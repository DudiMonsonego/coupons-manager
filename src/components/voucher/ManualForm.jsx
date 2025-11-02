
import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Save } from "lucide-react";
import { base44 } from "@/api/base44Client";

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

export default function ManualForm({ onSubmit, isLoading, initialData, user }) {
  const [formData, setFormData] = useState(initialData || {
    name: "",
    category: "other",
    value: "",
    cost: "",
    tag: "",
    is_partial: false,
    used_amount: "",
    expiry_date: "",
    code: "",
    notes: "",
    image_url: "",
    is_family_coupon: false,
  });
  const [uploading, setUploading] = useState(false);

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setFormData(prev => ({ ...prev, image_url: file_url }));
    } catch (error) {
      console.error("Error uploading image:", error);
    }
    setUploading(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      ...formData,
      value: formData.value ? parseFloat(formData.value) : 0,
      cost: formData.cost ? parseFloat(formData.cost) : undefined,
      used_amount: formData.is_partial && formData.used_amount ? parseFloat(formData.used_amount) : 0,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <Label htmlFor="name" className="text-right block">שם השובר *</Label>
          <Input
            id="name"
            value={formData.name}
            onChange={(e) => handleChange("name", e.target.value)}
            placeholder="לדוגמה: מתנה למסעדה"
            required
            className="border-sky-200 text-right"
            dir="rtl"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="category" className="text-right block">קטגוריה *</Label>
          <Select value={formData.category} onValueChange={(value) => handleChange("category", value)}>
            <SelectTrigger className="border-sky-200">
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

        <div className="space-y-2">
          <Label htmlFor="value" className="text-right block">שווי הקופון (ש"ח) *</Label>
          <Input
            id="value"
            type="number"
            step="any"
            value={formData.value}
            onChange={(e) => handleChange("value", e.target.value)}
            placeholder="0"
            required
            className="border-sky-200 text-right"
            dir="rtl"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="cost" className="text-right block">כמה עלה (ש"ח)</Label>
          <Input
            id="cost"
            type="number"
            step="any"
            value={formData.cost}
            onChange={(e) => handleChange("cost", e.target.value)}
            placeholder="0"
            className="border-sky-200 text-right"
            dir="rtl"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="tag" className="text-right block">תגית</Label>
          <Input
            id="tag"
            value={formData.tag}
            onChange={(e) => handleChange("tag", e.target.value)}
            placeholder='לדוגמה: "חג", "עבודה"'
            className="border-sky-200 text-right"
            dir="rtl"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="code" className="text-right block">קוד קופון</Label>
          <Input
            id="code"
            value={formData.code}
            onChange={(e) => handleChange("code", e.target.value)}
            placeholder="קוד הקופון"
            className="border-sky-200 text-right"
            dir="rtl"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="expiry_date" className="text-right block">תאריך תוקף *</Label>
          <Input
            id="expiry_date"
            type="date"
            value={formData.expiry_date}
            onChange={(e) => handleChange("expiry_date", e.target.value)}
            required
            className="border-sky-200"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="image" className="text-right block">תמונת הקופון</Label>
          <div className="flex items-center gap-2">
            <Input
              id="image"
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              disabled={uploading}
              className="border-sky-200"
            />
            {uploading && <div className="w-5 h-5 border-2 border-sky-500 border-t-transparent rounded-full animate-spin" />}
          </div>
          {formData.image_url && (
            <img src={formData.image_url} alt="תצוגה מקדימה" className="w-full h-32 object-cover rounded-lg mt-2" />
          )}
        </div>
      </div>

      {user?.family_group_id && (
        <div className="bg-purple-50 rounded-lg p-4 border border-purple-200 text-right">
          <div className="flex items-center gap-2">
            <Checkbox
              id="is_family_coupon"
              checked={formData.is_family_coupon}
              onCheckedChange={(checked) => handleChange("is_family_coupon", checked)}
            />
            <Label htmlFor="is_family_coupon" className="font-medium cursor-pointer">
              שובר משפחתי (יהיה זמין לכל בני המשפחה)
            </Label>
          </div>
        </div>
      )}

      <div className="space-y-4 bg-sky-50 rounded-lg p-4 border border-sky-200 text-right">
        <div className="flex items-center gap-2">
          <Checkbox
            id="is_partial"
            checked={formData.is_partial}
            onCheckedChange={(checked) => handleChange("is_partial", checked)}
          />
          <Label htmlFor="is_partial" className="font-medium cursor-pointer">
            שובר ניתן לניצול חלקי
          </Label>
        </div>

        {formData.is_partial && (
          <div className="space-y-2 mr-6">
            <Label htmlFor="used_amount" className="text-right block">כמה נוצל (ש"ח)</Label>
            <Input
              id="used_amount"
              type="number"
              step="any"
              value={formData.used_amount}
              onChange={(e) => handleChange("used_amount", e.target.value)}
              placeholder="0"
              className="border-sky-200 bg-white text-right"
              dir="rtl"
            />
            {formData.value && formData.used_amount && parseFloat(formData.used_amount) > 0 && (
              <p className="text-sm text-gray-600">
                יתרה: ₪{(parseFloat(formData.value) - parseFloat(formData.used_amount)).toFixed(2)}
              </p>
            )}
          </div>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes" className="text-right block">הערות</Label>
        <Textarea
          id="notes"
          value={formData.notes}
          onChange={(e) => handleChange("notes", e.target.value)}
          placeholder="הערות נוספות..."
          className="border-sky-200 text-right"
          rows={3}
          dir="rtl"
        />
      </div>

      <Button
        type="submit"
        size="lg"
        disabled={isLoading}
        className="w-full bg-gradient-to-r from-sky-500 to-teal-500 hover:from-sky-600 hover:to-teal-600"
      >
        {isLoading ? (
          <>
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin ml-2" />
            שומר...
          </>
        ) : (
          <>
            <Save className="w-5 h-5 ml-2" />
            שמור שובר
          </>
        )}
      </Button>
    </form>
  );
}
