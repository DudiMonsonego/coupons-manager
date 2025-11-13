import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Shield, UserPlus, Eye } from "lucide-react";

export default function HowItWorks() {
  return (
    <Card className="border-none shadow-xl bg-gradient-to-br from-sky-50 to-teal-50">
      <CardHeader className="bg-gradient-to-r from-sky-500 to-teal-500 text-white rounded-t-2xl">
        <CardTitle className="text-2xl text-right flex items-center gap-2">
          <Shield className="w-6 h-6" />
          איך זה עובד?
        </CardTitle>
      </CardHeader>
      <CardContent className="p-6 space-y-6 text-right">
        <div className="space-y-4">
          <div className="flex items-start gap-4 bg-white p-4 rounded-xl shadow-sm">
            <div className="w-12 h-12 bg-gradient-to-br from-green-400 to-green-600 rounded-full flex items-center justify-center flex-shrink-0">
              <Users className="w-6 h-6 text-white" />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-lg text-gray-800 mb-2">1. משתמש חדש = משפחה חדשה</h3>
              <p className="text-gray-600 leading-relaxed">
                כשאתה נכנס לראשונה עם חשבון Google, אנחנו יוצרים עבורך משפחה חדשה אוטומטית. 
                כל הנתונים שלך שייכים רק לך ולמשפחתך - <strong>לא נראים לאף אחד אחר</strong>.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4 bg-white p-4 rounded-xl shadow-sm">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center flex-shrink-0">
              <UserPlus className="w-6 h-6 text-white" />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-lg text-gray-800 mb-2">2. הוסף את המשפחה שלך</h3>
              <p className="text-gray-600 leading-relaxed">
                רוצה שגם אשתך והילדים יראו את השוברים? הזמן אותם דרך מסך "משפחה".
                הם נכנסים עם חשבון Google שלהם, ואוטומטית רואים את <strong>אותם השוברים המשותפים</strong>.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4 bg-white p-4 rounded-xl shadow-sm">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-400 to-purple-600 rounded-full flex items-center justify-center flex-shrink-0">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-lg text-gray-800 mb-2">3. כל משפחה מבודדת</h3>
              <p className="text-gray-600 leading-relaxed">
                כל משפחה היא instance נפרד לחלוטין. 
                אתה רואה רק את השוברים של המשפחה שלך, <strong>אף אחד אחר לא יכול לראות או לגשת</strong> אליהם.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4 bg-white p-4 rounded-xl shadow-sm">
            <div className="w-12 h-12 bg-gradient-to-br from-orange-400 to-orange-600 rounded-full flex items-center justify-center flex-shrink-0">
              <Eye className="w-6 h-6 text-white" />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-lg text-gray-800 mb-2">4. בלי קודי שיתוף מסובכים</h3>
              <p className="text-gray-600 leading-relaxed">
                לא צריך להזין קודים בכל פעם שנכנסים. 
                פעם אחת מצטרפים למשפחה, ומכאן והלאה - <strong>פשוט נכנסים עם Google ורואים הכל</strong>.
              </p>
            </div>
          </div>
        </div>

        <div className="bg-sky-100 border-2 border-sky-300 rounded-xl p-4 text-right">
          <h4 className="font-bold text-sky-800 mb-2 text-lg">✅ לסיכום:</h4>
          <ul className="space-y-2 text-sky-900">
            <li className="flex items-start gap-2">
              <span className="text-sky-600 font-bold mt-1">•</span>
              <span>משתמש חדש → אפליקציה ריקה משלו</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-sky-600 font-bold mt-1">•</span>
              <span>אותה משפחה → אותם שוברים משותפים</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-sky-600 font-bold mt-1">•</span>
              <span>כניסה רגילה דרך Google - בלי סיבוכים</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-sky-600 font-bold mt-1">•</span>
              <span>מאובטח לחלוטין - רק המשפחה שלך רואה את הנתונים</span>
            </li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}