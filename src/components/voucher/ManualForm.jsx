import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Save, UtensilsCrossed, Pill, PartyPopper, Fuel, Gift, Shirt, Palmtree, Banknote, Tag, MessageSquare, Image as ImageIcon, Eye, AlertTriangle, Check, X } from "lucide-react";
// REMOVED: import { base44 } from "@/api/base44Client"; // הוסר ייבוא שגוי
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { isPast, parseISO } from "date-fns"; // **ייבוא חדש** לבדיקת תאריך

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

// ** קומפוננטת מודאל אזהרת תוקף **
const ExpiryWarningModal = ({ isOpen, onClose, onConfirm, expiryDate }) => {
  if (!isOpen) return null;

  // פונקציה פנימית להצגת תאריך בצורה יפה (אופציונלי)
  const getReadableDate = (dateStr) => {
    try {
      return new Date(dateStr).toLocaleDateString('he-IL');
    } catch (e) {
      return dateStr;
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md max-w-[95%] rounded-xl p-6 bg-white border-4 border-red-500 shadow-2xl">
        <DialogHeader className="text-center">
          <AlertTriangle className="w-16 h-16 text-red-600 mx-auto mb-4 animate-pulse" />
          <DialogTitle className="text-2xl font-bold text-red-700">אזהרת פג תוקף!</DialogTitle>
        </DialogHeader>
        <div className="text-center text-gray-700 mt-2 space-y-3">
          <p className="text-lg">
            ⚠️ תאריך התוקף שהוזן ({getReadableDate(expiryDate)}) כבר עבר.
          </p>
          <p className="font-semibold">
            האם ברצונך לשמור את השובר בכל זאת?
          </p>
        </div>
        <div className="flex justify-center space-x-4 space-x-reverse mt-6">
          <Button 
            variant="outline" 
            onClick={onClose} 
            className="flex items-center gap-1 border-gray-300 hover:bg-gray-100"
          >
            <X className="w-4 h-4" /> ביטול
          </Button>
          <Button 
            variant="destructive" 
            onClick={onConfirm} 
            className="flex items-center gap-1 bg-red-600 hover:bg-red-700"
          >
            <Check className="w-4 h-4" /> המשך שמירה
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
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
    expiry_date: "", // תאריך בפורמט YYYY-MM-DD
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

  // ** מצבים חדשים לטיפול באזהרת פג תוקף **
  const [showExpiryWarning, setShowExpiryWarning] = useState(false);
  const [pendingSubmissionData, setPendingSubmissionData] = useState(null);
  const [submitMessage, setSubmitMessage] = useState(null); // הודעת פידבק למשתמש

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setSubmitMessage(null); // נקה הודעה בעת שינוי שדה
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      // NOTE: Assuming 'base44' is globally available after removing the problematic import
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
      // NOTE: Assuming 'base44' is globally available after removing the problematic import
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setFormData(prev => ({ ...prev, sms_image_url: file_url }));
    } catch (error) {
      console.error("Error uploading SMS image:", error);
    }
    setUploadingSms(false);
  };

  // ** פונקציה שמבצעת את השליחה הסופית **
  const submitFinalData = (data) => {
    setSubmitMessage({ type: 'success', text: `השובר '${data.name}' נשלח לשמירה.` });
    setShowExpiryWarning(false);
    setPendingSubmissionData(null);
    onSubmit(data);
    setTimeout(() => setSubmitMessage(null), 5000);
  };

  // ** פונקציה להכנת הנתונים ובדיקת התוקף **
  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitMessage(null);

    // 0. בדיקת שדות חובה בסיסית
    if (!formData.name || !formData.expiry_date) {
      setSubmitMessage({ type: 'error', text: 'אנא מלא שם שובר ותאריך תוקף.' });
      setTimeout(() => setSubmitMessage(null), 5000);
      return;
    }

    // 1. חישוב ואיסוף נתונים
    let valueNumeric = null;
    if (formData.value_numeric) {
      valueNumeric = parseFloat(formData.value_numeric);
    } else if (formData.value) {
      const numericMatch = formData.value.match(/\d+(\.\d+)?/);
      if (numericMatch) {
        valueNumeric = parseFloat(numericMatch[0]);
      }
    }
    
    let remaining = null;
    if (valueNumeric !== null && !isNaN(valueNumeric)) {
      remaining = formData.is_partial 
        ? valueNumeric - (formData.used_amount ? parseFloat(formData.used_amount) : 0)
        : valueNumeric;
    }
    
    const dataToSubmit = {
      name: formData.name,
      category: formData.category,
      expiry_date: formData.expiry_date,
      is_partial: formData.is_partial || false,
      used_amount: formData.is_partial && formData.used_amount ? parseFloat(formData.used_amount) : 0,
    };
    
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

    // 2. **בדיקת תאריך תוקף**
    const expiryDate = formData.expiry_date;
    if (expiryDate) {
      try {
        const dateObj = parseISO(expiryDate);
        if (isPast(dateObj)) {
          // פג תוקף! הצג אזהרה
          setPendingSubmissionData(dataToSubmit);
          setShowExpiryWarning(true);
          return; 
        }
      } catch (error) {
        console.error("Invalid date format check:", error);
        // אם הפורמט לא תקין, נניח שהכל בסדר ונמשיך לשמירה
      }
    }

    // 3. אם לא פג תוקף, המשך שמירה רגילה
    submitFinalData(dataToSubmit);
  };

  // ** פונקציה להמשך שמירה לאחר אישור אזהרת פג תוקף **
  const handleConfirmExpirySubmit = () => {
    if (pendingSubmissionData) {
      submitFinalData(pendingSubmissionData);
    }
  };

  const CategoryIcon = categoryConfig[formData.category]?.icon || Tag;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {submitMessage && (
        <div 
          className={`p-3 rounded-lg text-center font-medium ${
            submitMessage.type === 'success' ? 'bg-green-100 text-green-700 border border-green-300' : 'bg-red-100 text-red-700 border border-red-300'
          }`}
        >
          {submitMessage.text}
        </div>
      )}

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

      {/* ** מודאל אזהרת פג תוקף ** */}
      <ExpiryWarningModal
        isOpen={showExpiryWarning}
        onClose={() => setShowExpiryWarning(false)}
        onConfirm={handleConfirmExpirySubmit}
        expiryDate={formData.expiry_date}
      />
    </form>
  );
}