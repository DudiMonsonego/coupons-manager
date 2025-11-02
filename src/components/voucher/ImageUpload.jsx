
import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Upload, Camera, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import ManualForm from "./ManualForm";

export default function ImageUpload({ onSubmit, isLoading, user }) {
  const [extractedData, setExtractedData] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState(null);

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setProcessing(true);
    setError(null);

    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      
      const result = await base44.integrations.Core.InvokeLLM({
        prompt: `חלץ מהתמונה את פרטי השובר/קופון.
זהה ותחלץ:
- שם העסק/החנות בלבד (רק השם, ללא פרטים נוספים)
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
          },
        },
        file_urls: [file_url],
      });

      if (result && result.name) {
        setExtractedData({
          ...result,
          image_url: file_url,
          category: result.category || "other",
          is_partial: false,
          used_amount: "",
          notes: "", // Added notes as empty string to match ManualForm expected props
          is_family_coupon: false, // Keep existing property
        });
      } else {
        throw new Error("לא הצלחנו לחלץ את הנתונים מהתמונה");
      }
    } catch (err) {
      setError("שגיאה בעיבוד התמונה. אנא נסה שוב או הזן את הפרטים ידנית.");
      console.error(err);
    }

    setProcessing(false);
  };

  if (extractedData) {
    return (
      <div>
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
          <p className="text-green-800 font-medium">✓ הנתונים חולצו בהצלחה! אנא בדוק ותקן במידת הצורך.</p>
        </div>
        <ManualForm onSubmit={onSubmit} isLoading={isLoading} initialData={extractedData} user={user} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="text-center">
        <div className="border-2 border-dashed border-sky-300 rounded-2xl p-12 bg-sky-50/50 hover:bg-sky-50 transition-colors">
          <div className="flex flex-col items-center gap-4">
            <div className="w-20 h-20 bg-gradient-to-br from-sky-400 to-teal-500 rounded-full flex items-center justify-center">
              {processing ? (
                <Loader2 className="w-10 h-10 text-white animate-spin" />
              ) : (
                <Camera className="w-10 h-10 text-white" />
              )}
            </div>
            
            <div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">
                {processing ? "מעבד את התמונה..." : "העלה תמונה של הקופון"}
              </h3>
              <p className="text-gray-600">
                {processing 
                  ? "אנחנו מזהים את הפרטים בשבילך, רגע..."
                  : "נזהה אוטומטית את הפרטים מהתמונה"}
              </p>
            </div>

            {!processing && (
              <div className="flex gap-3">
                <Button
                  type="button"
                  size="lg"
                  className="bg-gradient-to-r from-sky-500 to-teal-500"
                  onClick={() => document.getElementById('image-upload').click()}
                >
                  <Upload className="w-5 h-5 ml-2" />
                  בחר תמונה
                </Button>
                <input
                  id="image-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </div>
            )}
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mt-4">
            <p className="text-red-800">{error}</p>
          </div>
        )}

        <div className="text-sm text-gray-500 mt-4">
          <p>תומך ב: JPG, PNG, HEIC</p>
          <p>גודל מקסימלי: 10MB</p>
        </div>
      </div>
    </div>
  );
}
