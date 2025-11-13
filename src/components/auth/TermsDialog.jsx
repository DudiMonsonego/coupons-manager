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
      <DialogContent className="max-w-2xl max-h-[85vh] p-0" dir="rtl">
        <DialogHeader className="p-4 pb-3 bg-gradient-to-r from-sky-500 to-teal-500 text-white">
          <div className="flex items-center gap-2 mb-1 justify-end">
            <DialogTitle className="text-xl">תנאי שימוש והגבלת אחריות</DialogTitle>
            <Shield className="w-6 h-6" />
          </div>
          <DialogDescription className="text-sky-50 text-right text-sm">
            אנא קרא בעיון את תנאי השימוש לפני שימוש באפליקציה
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="h-[45vh] px-4">
          <div className="space-y-4 text-right py-3">
            <section>
              <h3 className="text-base font-bold text-gray-800 mb-2 flex items-center gap-2 justify-end">
                1. הגבלת אחריות
                <AlertTriangle className="w-4 h-4 text-orange-500" />
              </h3>
              <div className="space-y-1.5 text-gray-700 text-sm">
                <p>
                  <strong>האפליקציה מסופקת "כמות שהיא" (AS IS)</strong> וללא כל אחריות, מפורשת או משתמעת.
                </p>
                <p>
                  אנו <strong>לא נושאים באחריות</strong> לכל אובדן, נזק או פגיעה הנובעים מ:
                </p>
                <ul className="list-disc list-inside mr-4 space-y-0.5 text-xs">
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
              <h3 className="text-base font-bold text-gray-800 mb-2 text-right">
                2. אחריות המשתמש
              </h3>
              <div className="space-y-1.5 text-gray-700 text-sm">
                <p>
                  <strong>אתה האחראי הבלעדי</strong> על:
                </p>
                <ul className="list-disc list-inside mr-4 space-y-0.5 text-xs">
                  <li>גיבוי והעתקת כל המידע החשוב</li>
                  <li>בדיקת נכונות הנתונים שהאפליקציה מחלצת</li>
                  <li>מעקב אחר תאריכי תוקף ושימוש בשוברים בזמן</li>
                  <li>שמירה על פרטי הגישה והאבטחה שלך</li>
                  <li>כל פעולה שמתבצעת דרך חשבון המשתמש שלך</li>
                </ul>
              </div>
            </section>

            <section>
              <h3 className="text-base font-bold text-gray-800 mb-2 text-right">
                3. שימוש באפליקציה
              </h3>
              <div className="space-y-1.5 text-gray-700 text-sm">
                <p>
                  על ידי שימוש באפליקציה, אתה מסכים:
                </p>
                <ul className="list-disc list-inside mr-4 space-y-0.5 text-xs">
                  <li>להשתמש באפליקציה באופן חוקי ואחראי בלבד</li>
                  <li>לא להעתיק, לשנות או להפיץ את האפליקציה</li>
                  <li>לא לנסות לפגוע במערכת או לגשת למידע של משתמשים אחרים</li>
                  <li>לעדכן את פרטיך באופן מדויק ועדכני</li>
                </ul>
              </div>
            </section>

            <section>
              <h3 className="text-base font-bold text-gray-800 mb-2 text-right">
                4. פרטיות ואבטחה
              </h3>
              <div className="space-y-1.5 text-gray-700 text-sm">
                <p>
                  אנו מתחייבים לשמור על פרטיותך, אך:
                </p>
                <ul className="list-disc list-inside mr-4 space-y-0.5 text-xs">
                  <li>לא ניתן להבטיח אבטחה מוחלטת</li>
                  <li>מומלץ להשתמש בקוד PIN לאבטחה נוספת</li>
                  <li>אל תשתף את פרטי הגישה שלך עם אחרים</li>
                  <li>הנתונים מאוחסנים בשרתים מאובטחים אך עלולים להיות חשופים לסיכונים</li>
                </ul>
              </div>
            </section>

            <section>
              <h3 className="text-base font-bold text-gray-800 mb-2 text-right">
                5. שינויים בשירות
              </h3>
              <p className="text-gray-700 text-sm">
                אנו שומרים את הזכות לשנות, להשעות או להפסיק את האפליקציה בכל עת,
                ללא התראה מוקדמת וללא אחריות כלפיך.
              </p>
            </section>

            <section className="bg-red-50 border border-red-200 rounded-lg p-3">
              <h3 className="text-base font-bold text-red-800 mb-1.5 flex items-center gap-2 justify-end">
                הצהרת משתמש
                <AlertTriangle className="w-4 h-4" />
              </h3>
              <p className="text-red-700 font-medium text-sm leading-relaxed">
                אני מבין ומאשר שהאפליקציה היא כלי עזר בלבד, ושאני האחראי הבלעדי על 
                המידע שלי ועל השימוש בשוברים. אני מוותר על כל טענה או תביעה כלפי 
                מפתחי האפליקציה בגין כל נזק או אובדן.
              </p>
            </section>

            <section className="text-xs text-gray-500 border-t pt-2 text-right">
              <p>תאריך עדכון אחרון: {new Date().toLocaleDateString('he-IL')}</p>
              <p>גרסה: 1.0</p>
            </section>
          </div>
        </ScrollArea>

        <DialogFooter className="p-4 bg-gray-50 border-t" dir="rtl">
          <div className="w-full space-y-3">
            <div className="flex items-start gap-2 justify-end">
              <Label htmlFor="agree" className="text-xs cursor-pointer leading-relaxed text-right flex-1">
                קראתי והבנתי את תנאי השימוש והגבלת האחריות. אני מסכים לתנאים אלה 
                ומקבל על עצמי את האחריות המלאה לשימוש באפליקציה.
              </Label>
              <Checkbox
                id="agree"
                checked={agreed}
                onCheckedChange={setAgreed}
                className="mt-0.5"
              />
            </div>

            <div className="flex gap-2 flex-row-reverse">
              <Button
                onClick={onAccept}
                disabled={!agreed}
                className="flex-1 bg-gradient-to-r from-sky-500 to-teal-500"
              >
                אני מאשר ומסכים
              </Button>
              <Button
                variant="outline"
                onClick={onDecline}
                className="flex-1"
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