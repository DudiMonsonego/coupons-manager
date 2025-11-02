import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Save, Bell, Globe, LogOut } from "lucide-react";
import { toast } from "sonner";

export default function Settings() {
  const queryClient = useQueryClient();
  const [settings, setSettings] = useState({
    notification_email: "",
    notification_frequency: "week",
    language: "he",
  });

  const { data: user, isLoading } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me(),
    onSuccess: (data) => {
      setSettings({
        notification_email: data.notification_email || data.email || "",
        notification_frequency: data.notification_frequency || "week",
        language: data.language || "he",
      });
    },
  });

  const updateSettingsMutation = useMutation({
    mutationFn: (data) => base44.auth.updateMe(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user'] });
      toast.success("ההגדרות נשמרו בהצלחה");
    },
  });

  const handleSave = () => {
    updateSettingsMutation.mutate(settings);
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
        <CardHeader className="bg-gray-800 text-white rounded-t-2xl">
          <CardTitle>פרטי חשבון</CardTitle>
        </CardHeader>
        <CardContent className="p-6 space-y-4">
          <div>
            <Label>שם מלא</Label>
            <p className="text-lg font-medium mt-1">{user?.full_name}</p>
          </div>
          <div>
            <Label>אימייל</Label>
            <p className="text-lg font-medium mt-1">{user?.email}</p>
          </div>
          <div>
            <Label>תפקיד</Label>
            <p className="text-lg font-medium mt-1">{user?.role === 'admin' ? 'מנהל' : 'משתמש'}</p>
          </div>
        </CardContent>
      </Card>

      <div className="flex gap-3">
        <Button
          onClick={handleSave}
          disabled={updateSettingsMutation.isPending}
          size="lg"
          className="flex-1 bg-gradient-to-r from-sky-500 to-teal-500 hover:from-sky-600 hover:to-teal-600"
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
        
        <Button
          onClick={handleLogout}
          variant="outline"
          size="lg"
          className="gap-2"
        >
          <LogOut className="w-5 h-5" />
          התנתק
        </Button>
      </div>
    </div>
  );
}