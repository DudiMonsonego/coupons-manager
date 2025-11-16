
import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Save, Bell, Globe, LogOut, User as UserIcon, Lock, Shield, Info } from "lucide-react";
import { toast } from "sonner";

import PinDialog from "../components/auth/PinDialog";
import HowItWorks from "../components/onboarding/HowItWorks";

export default function Settings() {
  const queryClient = useQueryClient();
  const [settings, setSettings] = useState({
    notification_email: "",
    notification_frequency: "week",
    language: "he",
  });
  const [profileData, setProfileData] = useState({
    custom_name: "",
    email: "",
  });

  const [showPinDialog, setShowPinDialog] = useState(false);
  const [pinMode, setPinMode] = useState("setup");
  const [showHowItWorks, setShowHowItWorks] = useState(false);

  const { data: user, isLoading } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me(),
  });

  useEffect(() => {
    if (user) {
      setSettings({
        notification_email: user.notification_email || user.email || "",
        notification_frequency: user.notification_frequency || "week",
        language: user.language || "he",
      });
      setProfileData({
        custom_name: user.custom_name || user.full_name || "",
        email: user.email || "",
      });
    }
  }, [user]);

  const updateSettingsMutation = useMutation({
    mutationFn: (data) => base44.auth.updateMe(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user'] });
      toast.success("ההגדרות נשמרו בהצלחה");
    },
    onError: (error) => {
      toast.error("שגיאה בשמירת הגדרות: " + (error.message || "נסה שוב."));
    },
  });

  const updateProfileMutation = useMutation({
    mutationFn: (data) => base44.auth.updateMe(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user'] });
      toast.success("פרטי החשבון עודכנו בהצלחה");
    },
    onError: (error) => {
      toast.error("שגיאה בעדכון פרטי חשבון: " + (error.message || "נסה שוב."));
    },
  });

  const updatePinMutation = useMutation({
    mutationFn: (pin) => base44.auth.updateMe({
      pin_code: pin,
      require_pin: true,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user'] });
      setShowPinDialog(false);
      toast.success("קוד PIN הוגדר בהצלחה");
    },
    onError: (error) => {
      toast.error("שגיאה בעת הגדרת קוד PIN: " + (error.message || "נסה שוב."));
    }
  });

  const handleSaveSettings = () => {
    updateSettingsMutation.mutate(settings);
  };

  const handleSaveProfile = () => {
    updateProfileMutation.mutate({ custom_name: profileData.custom_name });
  };

  const handlePinSetup = (pin) => {
    updatePinMutation.mutate(pin);
  };

  const handleLogout = () => {
    base44.auth.logout();
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-16 h-16 border-4 border-sky-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-800 mb-2">הגדרות</h1>
        <p className="text-gray-600">נהל את ההעדפות והחשבון שלך</p>
      </div>

      <Card className="border-none shadow-lg bg-gradient-to-br from-blue-50 to-indigo-50">
        <CardContent className="p-6">
          <Button
            onClick={() => setShowHowItWorks(!showHowItWorks)}
            variant="outline"
            className="w-full mb-4 justify-start gap-3 h-auto py-4"
          >
            <Info className="w-6 h-6 text-blue-600" />
            <div className="text-right flex-1">
              <p className="font-bold text-lg">איך עובדת מערכת המשפחות?</p>
              <p className="text-sm text-gray-600">לחץ כאן להסבר מפורט</p>
            </div>
          </Button>
          {showHowItWorks && <HowItWorks />}
        </CardContent>
      </Card>

      <Card className="border-none shadow-lg">
        <CardHeader className="bg-gradient-to-r from-indigo-500 to-purple-500 text-white rounded-t-2xl">
          <CardTitle className="flex items-center gap-2">
            <UserIcon className="w-5 h-5" />
            פרטי חשבון
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 space-y-6">
          <div className="space-y-2">
            <Label htmlFor="custom_name">שם מותאם אישית</Label>
            <Input
              id="custom_name"
              value={profileData.custom_name}
              onChange={(e) => setProfileData({ ...profileData, custom_name: e.target.value })}
              placeholder="השם שיוצג באפליקציה"
              className="border-indigo-200"
            />
            <p className="text-sm text-gray-500">
              זה השם שיוצג לך באפליקציה. אם תשאיר ריק, יוצג שם המשתמש מ-Google
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="google_name">שם מחשבון Google (לקריאה בלבד)</Label>
            <Input
              id="google_name"
              value={user?.full_name || ""}
              disabled
              className="border-indigo-200 bg-gray-50"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">כתובת אימייל (לקריאה בלבד)</Label>
            <Input
              id="email"
              type="email"
              value={user?.email || ""}
              disabled
              className="border-indigo-200 bg-gray-50"
            />
          </div>

          <Button
            onClick={handleSaveProfile}
            disabled={updateProfileMutation.isPending}
            className="w-full bg-gradient-to-r from-indigo-500 to-purple-500"
          >
            {updateProfileMutation.isPending ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin ml-2" />
                שומר...
              </>
            ) : (
              <>
                <Save className="w-5 h-5 ml-2" />
                שמור שינויים
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      <Card className="border-none shadow-lg">
        <CardHeader className="bg-gradient-to-r from-sky-500 to-teal-500 text-white rounded-t-2xl">
          <CardTitle className="flex items-center gap-2">
            <Bell className="w-5 h-5" />
            התראות
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 space-y-6">
          <div className="space-y-2">
            <Label htmlFor="notification_email">כתובת אימייל להתראות</Label>
            <Input
              id="notification_email"
              type="email"
              value={settings.notification_email}
              onChange={(e) => setSettings({ ...settings, notification_email: e.target.value })}
              placeholder="your@email.com"
              className="border-sky-200"
            />
            <p className="text-sm text-gray-500">
              נשלח לך התראות לפני שהשוברים שלך עומדים לפקוע
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notification_frequency">תדירות התראות</Label>
            <Select
              value={settings.notification_frequency}
              onValueChange={(value) => setSettings({ ...settings, notification_frequency: value })}
            >
              <SelectTrigger className="border-sky-200">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="day">יום לפני פקיעה</SelectItem>
                <SelectItem value="week">שבוע לפני פקיעה</SelectItem>
                <SelectItem value="month">חודש לפני פקיעה</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button
            onClick={handleSaveSettings}
            disabled={updateSettingsMutation.isPending}
            className="w-full bg-gradient-to-r from-sky-500 to-teal-500"
          >
            {updateSettingsMutation.isPending ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin ml-2" />
                שומר...
              </>
            ) : (
              <>
                <Save className="w-5 h-5 ml-2" />
                שמור שינויים
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      <Card className="border-none shadow-lg">
        <CardHeader className="bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-t-2xl">
          <CardTitle className="flex items-center gap-2">
            <Globe className="w-5 h-5" />
            שפה ואזור
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 space-y-6">
          <div className="space-y-2">
            <Label htmlFor="language">שפת הממשק</Label>
            <Select
              value={settings.language}
              onValueChange={(value) => setSettings({ ...settings, language: value })}
            >
              <SelectTrigger className="border-purple-200">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="he">עברית</SelectItem>
                <SelectItem value="en">English</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card className="border-none shadow-lg">
        <CardHeader className="bg-gradient-to-r from-indigo-500 to-purple-500 text-white rounded-t-2xl">
          <CardTitle className="flex items-center gap-2">
            <Lock className="w-5 h-5" />
            אבטחה
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label className="font-medium">קוד PIN</Label>
                <p className="text-sm text-gray-500">
                  הגדר קוד בן 4 ספרות לאבטחת החשבון
                </p>
              </div>
              <Button
                variant="outline"
                onClick={() => {
                  setPinMode("setup");
                  setShowPinDialog(true);
                }}
                className="whitespace-nowrap"
              >
                {user?.pin_code ? "שנה PIN" : "הגדר PIN"}
              </Button>
            </div>

            {user?.pin_code && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-center gap-2 text-green-800">
                  <Shield className="w-5 h-5" />
                  <span className="font-medium">קוד PIN פעיל</span>
                </div>
                <p className="text-sm text-green-700 mt-1">
                  החשבון שלך מוגן בקוד PIN
                </p>
              </div>
            )}

            <div className="flex items-center justify-between pt-4 border-t">
              <div>
                <Label className="font-medium">תפקיד במשפחה</Label>
                <p className="text-sm text-gray-500">
                  {user?.family_role === 'owner' && 'בעל המשפחה - הרשאות מלאות'}
                  {user?.family_role === 'admin' && 'מנהל - יכול להזמין, לערוך ולמחוק'}
                  {user?.family_role === 'editor' && 'עורך - יכול להוסיף ולערוך שוברים'}
                  {user?.family_role === 'viewer' && 'צופה - רק צפייה'}
                </p>
              </div>
              <Badge className={
                user?.family_role === 'owner' ? 'bg-yellow-100 text-yellow-800' :
                user?.family_role === 'admin' ? 'bg-blue-100 text-blue-800' :
                user?.family_role === 'editor' ? 'bg-green-100 text-green-800' :
                'bg-gray-100 text-gray-800'
              }>
                {user?.family_role === 'owner' && 'בעלים'}
                {user?.family_role === 'admin' && 'מנהל'}
                {user?.family_role === 'editor' && 'עורך'}
                {user?.family_role === 'viewer' && 'צופה'}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      <Button
        onClick={handleLogout}
        variant="outline"
        size="lg"
        className="w-full gap-2 border-red-200 text-red-600 hover:bg-red-50"
      >
        <LogOut className="w-5 h-5" />
        התנתק מהחשבון
      </Button>

      <PinDialog
        open={showPinDialog}
        mode={pinMode}
        onVerify={handlePinSetup}
        onCancel={() => setShowPinDialog(false)}
      />
    </div>
  );
}
