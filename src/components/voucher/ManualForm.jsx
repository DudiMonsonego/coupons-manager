import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Save, UtensilsCrossed, Pill, PartyPopper, Fuel, Gift, Shirt, Palmtree, Banknote, Tag, MessageSquare, Image as ImageIcon, Eye } from "lucide-react";
import { base44 } from "@/api/base44Client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const categoryConfig = {
  food_drink: { 
    name: "מזון ומשקאות", 
    icon: UtensilsCrossed,
    gradient: "from-green-500 to-emerald-600",
    color: "text-green-600"
  },
  pharmacy: { 
    name: "פארם", 
    icon: Pill,
    gradient: "from-blue-500 to-cyan-600",
    color: "text-blue-600"
  },
  entertainment: { 
    name: "בילויים", 
    icon: PartyPopper,
    gradient: "from-purple-500 to-pink-600",
    color: "text-purple-600"
  },
  fuel: { 
    name: "דלק", 
    icon: Fuel,
    gradient: "from-orange-500 to-red-600",
    color: "text-orange-600"
  },
  gifts: { 
    name: "מתנות", 
    icon: Gift,
    gradient: "from-pink-500 to-rose-600",
    color: "text-pink-600"
  },
  clothing: { 
    name: "ביגוד", 
    icon: Shirt,
    gradient: "from-indigo-500 to-blue-600",
    color: "text-indigo-600"
  },
  attractions: { 
    name: "אטרקציות", 
    icon: Palmtree,
    gradient: "from-yellow-500 to-amber-600",
    color: "text-yellow-600"
  },
  cash_voucher: { 
    name: "שובר כספי", 
    icon: Banknote,
    gradient: "from-emerald-500 to-teal-600",
    color: "text-emerald-600"
  },
  other: { 
    name: "אחר", 
    icon: Tag,
    gradient: "from-gray-500 to-slate-600",
    color: "text-gray-600"
  }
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
    sms_image_url: "",
    brand_logo_url: "",
  });
  const [uploading, setUploading] = useState(false);
  const [uploadingSms, setUploadingSms] = useState(false);
  const [showSmsImage, setShowSmsImage] = useState(false);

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

  const handleSmsImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingSms(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setFormData(prev => ({ ...prev, sms_image_url: file_url }));
    } catch (error) {
      console.error("Error uploading SMS image:", error);
    }
    setUploadingSms(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Extract numeric value from text or use value_numeric if provided
    let valueNumeric = null;
    if (formData.value_numeric) {
      valueNumeric = parseFloat(formData.value_numeric);
    } else if (formData.value) {
      const numericMatch = formData.value.match(/\d+(\.\d+)?/);
      if (numericMatch) {
        valueNumeric = parseFloat(numericMatch[0]);
      }
    }
    
    // Calculate remaining amount if value is numeric
    let remaining = null;
    if (valueNumeric !== null && !isNaN(valueNumeric)) {
      remaining = formData.is_partial 
        ? valueNumeric - (formData.used_amount ? parseFloat(formData.used_amount) : 0)
        : valueNumeric;
    }
    
    // Prepare data for submission
    const dataToSubmit = {
      name: formData.name,
      category: formData.category,
      expiry_date: formData.expiry_date,
    };
    
    // Add optional fields only if they have values
    if (formData.value) dataToSubmit.value = formData.value;
    if (valueNumeric !== null && !isNaN(valueNumeric)) dataToSubmit.value_numeric = valueNumeric;
    if (remaining !== null && !isNaN(remaining)) dataToSubmit.remaining_amount = remaining;
    if (formData.cost) dataToSubmit.cost = parseFloat(formData.cost);
    if (formData.tag) dataToSubmit.tag = formData.tag;
    if (formData.code) dataToSubmit.code = formData.code;
    if (formData.link) dataToSubmit.link = formData.link;
    if (formData.notes) dataToSubmit.notes = formData.notes;
    if (formData.image_url) dataToSubmit.image_url = formData.image_url;
    if (formData.sms_image_url) dataToSubmit.sms_image_url = formData.sms_image_url;
    if (formData.brand_logo_url) dataToSubmit.brand_logo_url = formData.brand_logo_url;
    
    dataToSubmit.is_partial = formData.is_partial || false;
    dataToSubmit.used_amount = formData.is_partial && formData.used_amount ? parseFloat(formData.used_amount) : 0;
    
    onSubmit(dataToSubmit);
  };

  const CategoryIcon = categoryConfig[formData.category]?.icon || Tag;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <Label htmlFor="name" className="text-right block font-semibold">שם השובר *</Label>
          <Input
            id="name"
            value={formData.name}
            onChange={(e) => handleChange("name", e.target.value)}
            placeholder="לדוגמה: שובר לריבר"
            required
            className="border-2 border-violet-200 focus:border-violet-500 text-right text-lg"
            dir="rtl"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="category" className="text-right block font-semibold">קטגוריה</Label>
          <Select value={formData.category} onValueChange={(value) => handleChange("category", value)}>
            <SelectTrigger className="border-2 border-violet-200 focus:border-violet-500">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(categoryConfig).map(([key, config]) => (
                <SelectItem key={key} value={key}>
                  <div className="flex items-center gap-2">
                    <config.icon className={`w-4 h-4 ${config.color}`} />
                    {config.name}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          <div className={`mt-3 p-4 rounded-xl bg-gradient-to-br ${categoryConfig[formData.category].gradient} flex items-center gap-3`}>
            <div className="w-12 h-12 bg-white/20 backdrop-blur rounded-xl flex items-center justify-center">
              <CategoryIcon className="w-6 h-6 text-white" />
            </div>
            <div className="flex-1 text-right text-white">
              <p className="text-sm font-medium opacity-90">אייקון הקטגוריה</p>
              <p className="text-xs opacity-75">יוצג בכרטיס השובר</p>
            </div>
          </div>
        </div>

        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="value" className="text-right block font-semibold">שווי הקופון</Label>
          <Input
            id="value"
            value={formData.value}
            onChange={(e) => handleChange("value", e.target.value)}
            placeholder='למשל: "100" או "כוס משקה בגודל M"'
            className="border-2 border-violet-200 focus:border-violet-500 text-right text-lg"
            dir="rtl"
          />
          <p className="text-xs text-gray-500 text-right">
            ניתן להזין סכום בש"ח (למשל: 100) או טקסט חופשי (למשל: "כוס קפה גדולה")
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="cost" className="text-right block font-semibold">כמה עלה (ש"ח)</Label>
          <Input
            id="cost"
            type="number"
            step="any"
            value={formData.cost}
            onChange={(e) => handleChange("cost", e.target.value)}
            placeholder="0"
            className="border-2 border-violet-200 focus:border-violet-500 text-right"
            dir="rtl"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="tag" className="text-right block font-semibold">תגית</Label>
          <Input
            id="tag"
            value={formData.tag}
            onChange={(e) => handleChange("tag", e.target.value)}
            placeholder='לדוגמה: "חג", "עבודה"'
            className="border-2 border-violet-200 focus:border-violet-500 text-right"
            dir="rtl"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="code" className="text-right block font-semibold">קוד קופון</Label>
          <Input
            id="code"
            value={formData.code}
            onChange={(e) => handleChange("code", e.target.value)}
            placeholder="קוד הקופון"
            className="border-2 border-violet-200 focus:border-violet-500 text-right"
            dir="rtl"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="link" className="text-right block font-semibold">קישור לקופון</Label>
          <Input
            id="link"
            type="url"
            value={formData.link}
            onChange={(e) => handleChange("link", e.target.value)}
            placeholder="https://example.com/voucher"
            className="border-2 border-violet-200 focus:border-violet-500 text-right"
            dir="ltr"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="expiry_date" className="text-right block font-semibold">תאריך תוקף *</Label>
          <Input
            id="expiry_date"
            type="date"
            value={formData.expiry_date}
            onChange={(e) => handleChange("expiry_date", e.target.value)}
            required
            className="border-2 border-violet-200 focus:border-violet-500"
          />
        </div>

        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="image" className="text-right block font-semibold flex items-center gap-2">
            <ImageIcon className="w-4 h-4" />
            תמונת הקופון
          </Label>
          <div className="flex items-center gap-2">
            <Input
              id="image"
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              disabled={uploading}
              className="border-2 border-violet-200"
            />
            {uploading && <div className="w-5 h-5 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />}
          </div>
          {formData.image_url && (
            <div className="relative">
              <img src={formData.image_url} alt="תצוגה מקדימה" className="w-full h-32 object-cover rounded-xl mt-2 border-2 border-violet-200" />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => handleChange("image_url", "")}
                className="absolute top-4 left-2 bg-red-500 text-white hover:bg-red-600"
              >
                הסר
              </Button>
            </div>
          )}
        </div>

        <div className="space-y-2 md:col-span-2 bg-gradient-to-br from-blue-50 to-indigo-50 p-4 rounded-xl border-2 border-blue-200">
          <Label htmlFor="sms_image" className="text-right block font-semibold flex items-center gap-2">
            <MessageSquare className="w-4 h-4" />
            תמונת הודעת SMS (אופציונלי)
          </Label>
          <p className="text-xs text-gray-600 text-right mb-2">
            העלה תמונה של ההודעה SMS שקיבלת - זה יעזור לך לזכור את מקור השובר
          </p>
          <div className="flex items-center gap-2">
            <Input
              id="sms_image"
              type="file"
              accept="image/*"
              onChange={handleSmsImageUpload}
              disabled={uploadingSms}
              className="border-2 border-blue-300 bg-white"
            />
            {uploadingSms && <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />}
          </div>
          {formData.sms_image_url && (
            <div className="relative mt-2">
              <img 
                src={formData.sms_image_url} 
                alt="תצוגה מקדימה SMS" 
                className="w-full h-48 object-contain rounded-xl border-2 border-blue-300 bg-white cursor-pointer hover:opacity-80 transition-opacity"
                onClick={() => setShowSmsImage(true)}
              />
              <div className="flex gap-2 mt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowSmsImage(true)}
                  className="flex-1 border-2 border-blue-300 hover:bg-blue-50"
                >
                  <Eye className="w-4 h-4 ml-2" />
                  הצג במסך מלא
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleChange("sms_image_url", "")}
                  className="bg-red-500 text-white hover:bg-red-600"
                >
                  הסר
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="space-y-4 bg-gradient-to-br from-violet-50 to-purple-50 rounded-xl p-6 border-2 border-violet-200 text-right">
        <div className="flex items-center gap-2">
          <Checkbox
            id="is_partial"
            checked={formData.is_partial}
            onCheckedChange={(checked) => handleChange("is_partial", checked)}
          />
          <Label htmlFor="is_partial" className="font-semibold cursor-pointer">
            שובר ניתן לניצול חלקי
          </Label>
        </div>

        {formData.is_partial && (
          <div className="space-y-2 mr-6">
            <Label htmlFor="used_amount" className="text-right block font-semibold">כמה נוצל (ש"ח)</Label>
            <Input
              id="used_amount"
              type="number"
              step="any"
              value={formData.used_amount}
              onChange={(e) => handleChange("used_amount", e.target.value)}
              placeholder="0"
              className="border-2 border-violet-200 focus:border-violet-500 bg-white text-right"
              dir="rtl"
            />
            {(() => {
              const valueNumeric = formData.value_numeric || (formData.value ? parseFloat(formData.value.match(/\d+(\.\d+)?/)?.[0]) : null);
              return valueNumeric && formData.used_amount && parseFloat(formData.used_amount) > 0 && (
                <p className="text-sm text-violet-700 font-medium">
                  יתרה: ₪{(valueNumeric - parseFloat(formData.used_amount)).toFixed(2)}
                </p>
              );
            })()}
          </div>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes" className="text-right block font-semibold">הערות</Label>
        <Textarea
          id="notes"
          value={formData.notes}
          onChange={(e) => handleChange("notes", e.target.value)}
          placeholder="הערות נוספות..."
          className="border-2 border-violet-200 focus:border-violet-500 text-right"
          rows={3}
          dir="rtl"
        />
      </div>

      <Button
        type="submit"
        size="lg"
        disabled={isLoading}
        className="w-full bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 text-white shadow-xl hover:shadow-2xl transition-all duration-300"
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

      {/* SMS Image Full Screen Dialog */}
      <Dialog open={showSmsImage} onOpenChange={setShowSmsImage}>
        <DialogContent className="max-w-4xl max-h-[90vh] p-0">
          <DialogHeader className="p-4 pb-0">
            <DialogTitle>הודעת SMS</DialogTitle>
          </DialogHeader>
          <div className="relative w-full h-full overflow-auto p-4 pt-0">
            <img src={formData.sms_image_url} alt="הודעת SMS" className="w-full h-auto rounded-lg" />
          </div>
        </DialogContent>
      </Dialog>
    </form>
  );
}