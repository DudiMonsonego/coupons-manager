import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Save, Sparkles } from "lucide-react";
import { base44 } from "@/api/base44Client";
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

export default function ManualForm({ onSubmit, isLoading, initialData, user }) {
  const [formData, setFormData] = useState(initialData || {
    name: "",
    category: "other",
    value: "",
    value_numeric: "",
    cost: "",
    tag: "",
    is_partial: false,
    used_amount: "",
    expiry_date: "",
    code: "",
    link: "",
    notes: "",
    image_url: "",
    brand_logo_url: "",
  });
  const [uploading, setUploading] = useState(false);
  const [detectingBrand, setDetectingBrand] = useState(false);

  // Auto-detect brand from name
  useEffect(() => {
    const detectBrand = async () => {
      if (!formData.name || formData.name.length < 3) return;
      if (formData.brand_logo_url) return;
      
      setDetectingBrand(true);
      try {
        const result = await base44.integrations.Core.InvokeLLM({
          prompt: `
אני צריך לזהות מותג מתוך השם הבא: "${formData.name}"

אם זה מותג ידוע בישראל (כמו: סופר-פארם, רמי לוי, ויקטורי, ריבר, רולדין, פיצה האט, מקדונלדס, בורגר קינג, KFC, דומינוס פיצה, אמריקן אקספרס, ארומה וכו'), תחזיר JSON עם:
{
  "is_brand": true,
  "brand_name": "שם המותג",
  "logo_url": "כתובת URL ללוגו של המותג מגוגל או אתר רשמי"
}

אם זה לא מותג מוכר או לא ברור, תחזיר:
{
  "is_brand": false
}

חשוב: הלוגו חייב להיות URL אמיתי ועובד מהאינטרנט.
          `,
          response_json_schema: {
            type: "object",
            properties: {
              is_brand: { type: "boolean" },
              brand_name: { type: "string" },
              logo_url: { type: "string" }
            }
          }
        });

        if (result.is_brand && result.logo_url) {
          setFormData(prev => ({
            ...prev,
            brand_logo_url: result.logo_url
          }));
          toast.success(`זוהה מותג: ${result.brand_name}`);
        }
      } catch (error) {
        console.error("Error detecting brand:", error);
      }
      setDetectingBrand(false);
    };

    const timer = setTimeout(() => {
      detectBrand();
    }, 1000);

    return () => clearTimeout(timer);
  }, [formData.name]);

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
    
    // Parse numeric value if exists
    let valueNumeric = null;
    if (formData.value) {
      const numericMatch = formData.value.match(/\d+(\.\d+)?/);
      if (numericMatch) {
        valueNumeric = parseFloat(numericMatch[0]);
      }
    }
    
    // Only use explicit value_numeric if provided, otherwise use parsed
    const finalValueNumeric = formData.value_numeric ? parseFloat(formData.value_numeric) : valueNumeric;
    
    // Calculate remaining amount only if we have a numeric value
    let remaining = null;
    if (finalValueNumeric !== null) {
      remaining = formData.is_partial 
        ? finalValueNumeric - (formData.used_amount ? parseFloat(formData.used_amount) : 0)
        : finalValueNumeric;
    }
    
    onSubmit({
      ...formData,
      value_numeric: finalValueNumeric,
      remaining_amount: remaining,
      cost: formData.cost ? parseFloat(formData.cost) : undefined,
      used_amount: formData.is_partial && formData.used_amount ? parseFloat(formData.used_amount) : 0,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <Label htmlFor="name" className="text-right block">שם השובר *</Label>
          <div className="relative">
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => handleChange("name", e.target.value)}
              placeholder="לדוגמה: שובר לריבר"
              required
              className="border-sky-200 text-right"
              dir="rtl"
            />
            {detectingBrand && (
              <div className="absolute left-3 top-1/2 -translate-y-1/2">
                <Sparkles className="w-4 h-4 text-purple-500 animate-pulse" />
              </div>
            )}
          </div>
          <p className="text-xs text-gray-500 text-right">
            💡 AI יזהה אוטומטית לוגו של מותגים מוכרים
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="category" className="text-right block">קטגוריה</Label>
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

        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="value" className="text-right block">שווי הקופון</Label>
          <Input
            id="value"
            value={formData.value}
            onChange={(e) => handleChange("value", e.target.value)}
            placeholder='למשל: "100" או "כוס משקה בגודל M"'
            className="border-sky-200 text-right"
            dir="rtl"
          />
          <p className="text-xs text-gray-500 text-right">
            ניתן להזין סכום בש"ח (למשל: 100) או טקסט חופשי (למשל: "כוס קפה גדולה")
          </p>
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
          <Label htmlFor="link" className="text-right block">קישור לקופון</Label>
          <Input
            id="link"
            type="url"
            value={formData.link}
            onChange={(e) => handleChange("link", e.target.value)}
            placeholder="https://example.com/voucher"
            className="border-sky-200 text-right"
            dir="ltr"
          />
          <p className="text-xs text-gray-500 text-right">
            קישור לדף הקופון באתר
          </p>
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

        {formData.brand_logo_url && (
          <div className="space-y-2 md:col-span-2">
            <Label className="text-right block">לוגו מותג (זוהה אוטומטית)</Label>
            <div className="flex items-center gap-4 p-4 bg-purple-50 border border-purple-200 rounded-lg">
              <img 
                src={formData.brand_logo_url} 
                alt="לוגו מותג" 
                className="w-16 h-16 object-contain rounded-lg bg-white p-2"
                onError={(e) => {
                  e.target.style.display = 'none';
                  setFormData(prev => ({ ...prev, brand_logo_url: "" }));
                }}
              />
              <div className="flex-1 text-right">
                <p className="text-sm font-medium text-purple-900">לוגו מותג זוהה ✨</p>
                <p className="text-xs text-purple-700">המערכת זיהתה את המותג אוטומטית</p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setFormData(prev => ({ ...prev, brand_logo_url: "" }))}
              >
                הסר
              </Button>
            </div>
          </div>
        )}
      </div>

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
            {(() => {
              const valueNumeric = formData.value_numeric || (formData.value ? parseFloat(formData.value.match(/\d+(\.\d+)?/)?.[0]) : null);
              return valueNumeric && formData.used_amount && parseFloat(formData.used_amount) > 0 && (
                <p className="text-sm text-gray-600">
                  יתרה: ₪{(valueNumeric - parseFloat(formData.used_amount)).toFixed(2)}
                </p>
              );
            })()}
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