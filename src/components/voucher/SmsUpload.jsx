import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { MessageSquare, Sparkles } from "lucide-react";
import { base44 } from "@/api/base44Client";
import ManualForm from "./ManualForm";

export default function SmsUpload({ onSubmit, isLoading, user }) {
  const [smsText, setSmsText] = useState("");
  const [extractedData, setExtractedData] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState(null);

  const handleExtract = async () => {
    if (!smsText.trim()) return;

    setProcessing(true);
    setError(null);

    try {
      const result = await base44.integrations.Core.InvokeLLM({
        prompt: `חלץ מהטקסט הבא את פרטי השובר/קופון. הטקסט הוא הודעת SMS:

${smsText}

אנא זהה ותחלץ:
- שם השובר/עסק
- שווי הקופון (במספר)
- תאריך תוקף (בפורמט YYYY-MM-DD)
- קוד קופון (אם יש)
- קטגוריה מתאימה (בחר מ: food, pharmacy, entertainment, fuel, gifts, clothing, attractions, other)

אם לא מצאת מידע מסוים, השאר null.`,
        response_json_schema: {
          type: "object",
          properties: {
            name: { type: "string" },
            value: { type: "number" },
            expiry_date: { type: "string" },
            code: { type: "string" },
            category: { type: "string" },
            notes: { type: "string" },
          },
        },
      });

      if (result && result.name) {
        setExtractedData({
          ...result,
          category: result.category || "other",
          is_partial: false,
          used_amount: "",
          notes: result.notes || smsText,
          is_family_coupon: false,
        });
      } else {
        throw new Error("לא הצלחנו לחלץ את הפרטים מהטקסט");
      }
    } catch (err) {
      setError("שגיאה בעיבוד הטקסט. אנא ודא שהטקסט מכיל פרטי שובר ונסה שוב.");
      console.error(err);
    }

    setProcessing(false);
  };

  if (extractedData) {
    return (
      <div>
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
          <p className="text-green-800 font-medium text-right">✓ הנתונים חולצו בהצלחה! אנא בדוק ותקן במידת הצורך.</p>
        </div>
        <ManualForm onSubmit={onSubmit} isLoading={isLoading} initialData={extractedData} user={user} />
      </div>
    );
  }

  return (
    <div className="space-y-6" dir="rtl">
      <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-2xl p-6 border border-purple-200">
        <div className="flex flex-col md:flex-row items-start gap-4">
          <div className="w-12 h-12 bg-gradient-to-br from-purple-400 to-pink-500 rounded-xl flex items-center justify-center flex-shrink-0">
            <MessageSquare className="w-6 h-6 text-white" />
          </div>
          <div className="text-right w-full">
            <h3 className="font-bold text-gray-800 mb-2 text-lg">זיהוי מ-SMS</h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              העתק את תוכן הודעת ה-SMS שקיבלת עם פרטי השובר, ואנחנו נזהה אוטומטית את הפרטים
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="sms-text" className="text-right block text-base font-semibold">טקסט ההודעה</Label>
        <Textarea
          id="sms-text"
          value={smsText}
          onChange={(e) => setSmsText(e.target.value)}
          placeholder='לדוגמה: "קיבלת שובר בשווי 100 ש״ח תקף עד 31/12/2024 קוד: ABC123"'
          rows={6}
          className="border-sky-200 text-right"
          dir="rtl"
        />
      </div>

      <Button
        onClick={handleExtract}
        disabled={!smsText.trim() || processing}
        size="lg"
        className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
      >
        {processing ? (
          <>
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin ml-2" />
            מעבד...
          </>
        ) : (
          <>
            <Sparkles className="w-5 h-5 ml-2" />
            חלץ פרטים מההודעה
          </>
        )}
      </Button>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-800 text-right">{error}</p>
        </div>
      )}
    </div>
  );
}