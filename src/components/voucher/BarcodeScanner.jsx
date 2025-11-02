import React, { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Barcode, Camera, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import ManualForm from "./ManualForm";

export default function BarcodeScanner({ onSubmit, isLoading, user }) {
  const [extractedData, setExtractedData] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState(null);
  const [scanning, setScanning] = useState(false);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' },
        audio: false 
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setScanning(true);
    } catch (err) {
      setError("לא ניתן לגשת למצלמה. אנא בדוק את ההרשאות.");
      console.error("Error accessing camera:", err);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setScanning(false);
  };

  const captureBarcode = async () => {
    if (!videoRef.current || !scanning) return;

    setProcessing(true);
    setError(null);

    try {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(videoRef.current, 0, 0);

      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.8));
      const file = new File([blob], `barcode-${Date.now()}.jpg`, { type: 'image/jpeg' });
      
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      
      const result = await base44.integrations.Core.InvokeLLM({
        prompt: `נא לזהות את הברקוד או QR code בתמונה זו ולחלץ את המידע הבא על השובר/קופון:
- שם השובר/עסק
- שווי הקופון (במספר)
- תאריך תוקף (בפורמט YYYY-MM-DD)
- קוד קופון/ברקוד
- קטגוריה מתאימה (בחר מ: food, pharmacy, entertainment, fuel, gifts, clothing, attractions, other)

אם לא ניתן לזהות מידע מסוים, השאר null.`,
        file_urls: [file_url],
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

      if (result && result.code) {
        setExtractedData({
          ...result,
          image_url: file_url,
          category: result.category || "other",
          is_partial: false,
          used_amount: "",
          is_family_coupon: false,
        });
        stopCamera();
      } else {
        throw new Error("לא הצלחנו לזהות ברקוד בתמונה");
      }
    } catch (err) {
      setError("שגיאה בסריקת הברקוד. אנא נסה שוב או הזן את הפרטים ידנית.");
      console.error(err);
    }

    setProcessing(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  if (extractedData) {
    return (
      <div>
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
          <p className="text-green-800 font-medium">✓ הברקוד נסרק בהצלחה! אנא בדוק ותקן במידת הצורך.</p>
        </div>
        <ManualForm onSubmit={onSubmit} isLoading={isLoading} initialData={extractedData} user={user} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-br from-indigo-50 to-blue-50 rounded-2xl p-6 border border-indigo-200">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 bg-gradient-to-br from-indigo-400 to-blue-500 rounded-xl flex items-center justify-center flex-shrink-0">
            <Barcode className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="font-bold text-gray-800 mb-2">סריקת ברקוד</h3>
            <p className="text-sm text-gray-600">
              סרוק את הברקוד או QR code של השובר כדי לחלץ את הפרטים אוטומטית
            </p>
          </div>
        </div>
      </div>

      {!scanning ? (
        <div className="text-center">
          <div className="border-2 border-dashed border-indigo-300 rounded-2xl p-12 bg-indigo-50/50 hover:bg-indigo-50 transition-colors">
            <div className="flex flex-col items-center gap-4">
              <div className="w-20 h-20 bg-gradient-to-br from-indigo-400 to-blue-500 rounded-full flex items-center justify-center">
                <Camera className="w-10 h-10 text-white" />
              </div>
              
              <div>
                <h3 className="text-xl font-bold text-gray-800 mb-2">
                  הפעל מצלמה לסריקה
                </h3>
                <p className="text-gray-600">
                  כוון את המצלמה לברקוד או QR code
                </p>
              </div>

              <Button
                type="button"
                size="lg"
                className="bg-gradient-to-r from-indigo-500 to-blue-500"
                onClick={startCamera}
              >
                <Camera className="w-5 h-5 ml-2" />
                הפעל מצלמה
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="relative aspect-video bg-black rounded-2xl overflow-hidden">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="absolute inset-0 w-full h-full object-cover"
            />
            {processing && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                <div className="flex flex-col items-center gap-3 text-white">
                  <Loader2 className="w-12 h-12 animate-spin" />
                  <p>מעבד את הברקוד...</p>
                </div>
              </div>
            )}
            <div className="absolute inset-0 border-4 border-indigo-400 rounded-2xl pointer-events-none">
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-32 border-2 border-white/80 rounded-lg" />
            </div>
          </div>

          <div className="flex gap-3">
            <Button
              onClick={captureBarcode}
              disabled={processing}
              size="lg"
              className="flex-1 bg-gradient-to-r from-indigo-500 to-blue-500"
            >
              {processing ? (
                <>
                  <Loader2 className="w-5 h-5 ml-2 animate-spin" />
                  מסרוק...
                </>
              ) : (
                <>
                  <Barcode className="w-5 h-5 ml-2" />
                  סרוק ברקוד
                </>
              )}
            </Button>
            <Button
              variant="outline"
              onClick={stopCamera}
              disabled={processing}
            >
              ביטול
            </Button>
          </div>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-800">{error}</p>
        </div>
      )}

      <div className="text-sm text-gray-500 text-center">
        <p>תומך ב: ברקודים, QR codes, ועוד</p>
        <p>עבודות עם רוב סוגי השוברים והקופונים</p>
      </div>
    </div>
  );
}