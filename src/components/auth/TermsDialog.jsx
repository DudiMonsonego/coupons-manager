import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Shield, AlertTriangle } from "lucide-react";

export default function TermsDialog({ open, onAccept, onDecline }) {
  const [agreed, setAgreed] = useState(false);

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onDecline()}>
      <DialogContent className="max-w-3xl max-h-[90vh] p-0" dir="rtl">
        <DialogHeader className="p-6 pb-4 bg-gradient-to-r from-sky-500 to-teal-500 text-white">
          <div className="flex items-center gap-3 mb-2">
            <Shield className="w-8 h-8" />
            <DialogTitle className="text-2xl">תנאי שימוש והגבלת אחריות</DialogTitle>
          </div>
          <DialogDescription className="text-sky-50">
            אנא קרא בעיון את תנאי השימוש לפני שימוש באפליקציה
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="h-[400px] px-6">
          <div className="space-y-6 text-right py-4">
            <section>
              <h3 className="text-lg font-bold text-gray-800 mb-3 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-orange-500" />
                1. הגבלת אחריות
              </h3>
              <div className="space-y-2 text-gray-700">
                <p>
                  <strong>האפליקציה מסופקת "כמות שהיא" (AS IS)</strong> וללא כל אחריות, מפורשת או משתמעת.
                </p>
                <p>
                  אנו <strong>לא נושאים באחריות</strong> לכל אובדן, נזק או פגיעה הנובעים מ:
                </p>
                <ul className="list-disc list-inside mr-4 space-y-1">
                  <li>אובדן מידע על שוברים, קופונים או כל נתון אחר</li>
                  <li>שגיאות בקריאת או עיבוד תמונות ו-SMS</li>
                  <li>תקלות טכניות, שיבושים או הפסקות בשירות</li>
                  <li>שימוש לא נכון באפליקציה</li>
                  <li>אי-תשלום, פקיעת תוקף או אובדן שוברים</li>
                  <li>נזקים עקיפים, תוצאתיים או מיוחדים</li>
                </ul>
              </div>
            </section>

            <section>
              <h3 className="text-lg font-bold text-gray-800 mb-3">
                2. אחריות המשתמש
              </h3>
              <div className="space-y-2 text-gray-700">
                <p>
                  <strong>אתה האחראי הבלעדי</strong> על:
                </p>
                <ul className="list-disc list-inside mr-4 space-y-1">
                  <li>גיבוי והעתקת כל המידע החשוב</li>
                  <li>בדיקת נכונות הנתונים שהאפליקציה מחלצת</li>
                  <li>מעקב אחר תאריכי תוקף ושימוש בשוברים בזמן</li>
                  <li>שמירה על פרטי הגישה והאבטחה שלך</li>
                  <li>כל פעולה שמתבצעת דרך חשבון המשתמש שלך</li>
                </ul>
              </div>
            </section>

            <section>
              <h3 className="text-lg font-bold text-gray-800 mb-3">
                3. שימוש באפליקציה
              </h3>
              <div className="space-y-2 text-gray-700">
                <p>
                  על ידי שימוש באפליקציה, אתה מסכים:
                </p>
                <ul className="list-disc list-inside mr-4 space-y-1">
                  <li>להשתמש באפליקציה באופן חוקי ואחראי בלבד</li>
                  <li>לא להעתיק, לשנות או להפיץ את האפליקציה</li>
                  <li>לא לנסות לפגוע במערכת או לגשת למידע של משתמשים אחרים</li>
                  <li>לעדכן את פרטיך באופן מדויק ועדכני</li>
                </ul>
              </div>
            </section>

            <section>
              <h3 className="text-lg font-bold text-gray-800 mb-3">
                4. פרטיות ואבטחה
              </h3>
              <div className="space-y-2 text-gray-700">
                <p>
                  אנו מתחייבים לשמור על פרטיותך, אך:
                </p>
                <ul className="list-disc list-inside mr-4 space-y-1">
                  <li>לא ניתן להבטיח אבטחה מוחלטת</li>
                  <li>מומלץ להשתמש בקוד PIN לאבטחה נוספת</li>
                  <li>אל תשתף את פרטי הגישה שלך עם אחרים</li>
                  <li>הנתונים מאוחסנים בשרתים מאובטחים אך עלולים להיות חשופים לסיכונים</li>
                </ul>
              </div>
            </section>

            <section>
              <h3 className="text-lg font-bold text-gray-800 mb-3">
                5. שינויים בשירות
              </h3>
              <p className="text-gray-700">
                אנו שומרים את הזכות לשנות, להשעות או להפסיק את האפליקציה בכל עת,
                ללא התראה מוקדמת וללא אחריות כלפיך.
              </p>
            </section>

            <section className="bg-red-50 border border-red-200 rounded-lg p-4">
              <h3 className="text-lg font-bold text-red-800 mb-2 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" />
                הצהרת משתמש
              </h3>
              <p className="text-red-700 font-medium">
                אני מבין ומאשר שהאפליקציה היא כלי עזר בלבד, ושאני האחראי הבלעדי על 
                המידע שלי ועל השימוש בשוברים. אני מוותר על כל טענה או תביעה כלפי 
                מפתחי האפליקציה בגין כל נזק או אובדן.
              </p>
            </section>

            <section className="text-sm text-gray-500 border-t pt-4">
              <p>תאריך עדכון אחרון: {new Date().toLocaleDateString('he-IL')}</p>
              <p>גרסה: 1.0</p>
            </section>
          </div>
        </ScrollArea>

        <DialogFooter className="p-6 bg-gray-50 border-t">
          <div className="w-full space-y-4">
            <div className="flex items-start gap-3">
              <Checkbox
                id="agree"
                checked={agreed}
                onCheckedChange={setAgreed}
                className="mt-1"
              />
              <Label htmlFor="agree" className="text-sm cursor-pointer leading-relaxed">
                קראתי והבנתי את תנאי השימוש והגבלת האחריות. אני מסכים לתנאים אלה 
                ומקבל על עצמי את האחריות המלאה לשימוש באפליקציה.
              </Label>
            </div>

            <div className="flex gap-3">
              <Button
                onClick={onAccept}
                disabled={!agreed}
                className="flex-1 bg-gradient-to-r from-sky-500 to-teal-500"
                size="lg"
              >
                אני מאשר ומסכים
              </Button>
              <Button
                variant="outline"
                onClick={onDecline}
                size="lg"
              >
                לא מאשר
              </Button>
            </div>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}