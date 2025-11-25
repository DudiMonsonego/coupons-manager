import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Shield, Users, Ticket, Database, Search, Trash2, Eye, Loader2 } from "lucide-react"; // הוספת Loader2
import { toast } from "sonner";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";

// 💡 רכיב עזר לניהול משתמש בודד (לשמירה על קריאות ופיצול)
const UserManagementItem = ({ user, updateUserRoleMutation }) => {
  return (
    <div key={user.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border-2">
      <div className="text-right flex-1">
        <p className="font-semibold">{user.full_name || 'משתמש ללא שם'}</p>
        <p className="text-sm text-gray-600">{user.email}</p>
        <div className="flex gap-2 mt-2">
          <Badge variant="outline" className={user.role === 'admin' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}>
            {user.role || 'user'}
          </Badge>
          {user.family_id && <Badge variant="outline" className="bg-blue-50 text-blue-700">👤 יש משפחה</Badge>}
        </div>
      </div>
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => updateUserRoleMutation.mutate({
            userId: user.id,
            role: user.role === 'admin' ? 'user' : 'admin'
          })}
          disabled={updateUserRoleMutation.isPending} // 💡 מניעת קליקים כפולים בזמן טעינה
        >
          {updateUserRoleMutation.isPending ? 
            <Loader2 className="w-4 h-4 animate-spin" /> : 
            (user.role === 'admin' ? 'הסר מנהל' : 'הפוך למנהל')
          }
        </Button>
      </div>
    </div>
  );
};

// 💡 רכיב עזר לניהול שובר בודד
const VoucherManagementItem = ({ voucher, deleteVoucherMutation }) => {
  const isDeleting = deleteVoucherMutation.isPending;

  return (
    <div key={voucher.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border-2">
      <div className="text-right flex-1">
        <p className="font-semibold">{voucher.name}</p>
        <p className="text-sm text-gray-600">משפחה: {voucher.family_id}</p>
        <div className="flex gap-2 mt-2">
          <Badge variant="outline">{voucher.category}</Badge>
          <Badge variant="outline">{voucher.status}</Badge>
        </div>
      </div>
      <div className="flex gap-2">
        <Link to={createPageUrl(`VoucherDetails?id=${voucher.id}`)}>
          <Button variant="outline" size="icon">
            <Eye className="w-4 h-4" />
          </Button>
        </Link>
        <Button
          variant="outline"
          size="icon"
          className="text-red-600 hover:bg-red-50"
          disabled={isDeleting}
          onClick={() => {
            if (confirm(`בטוח למחוק את השובר: ${voucher.name}?`)) {
              deleteVoucherMutation.mutate(voucher.id);
            }
          }}
        >
          {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
        </Button>
      </div>
    </div>
  );
};

export default function Admin() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [searchEmail, setSearchEmail] = useState("");

  // 1. שליפת המשתמש הנוכחי
  const { data: currentUser, isLoading: loadingCurrentUser } = useQuery({ // 💡 שינוי: הוספת isLoading
    queryKey: ['user'],
    queryFn: () => base44.auth.me(),
  });

  // 2. שליפת כל המשתמשים
  const { data: allUsers, isLoading: loadingUsers } = useQuery({
    queryKey: ['all-users'],
    queryFn: () => base44.entities.User.list(),
    enabled: currentUser?.role === 'admin',
  });

  // 3. שליפת כל המשפחות
  const { data: allFamilies, isLoading: loadingFamilies } = useQuery({
    queryKey: ['all-families'],
    queryFn: () => base44.entities.FamilyGroup.list('-created_date'),
    enabled: currentUser?.role === 'admin',
  });

  // 4. שליפת שוברים
  const { data: allVouchers, isLoading: loadingVouchers } = useQuery({
    queryKey: ['all-vouchers-admin'],
    // 💡 שיפור: הגבלת כמות השוברים המוצגת כדי לא להעמיס על הדף, אבל אפשר להעלות את ה-limit אם צריך
    queryFn: () => base44.entities.Voucher.list('-created_date', 50), 
    enabled: currentUser?.role === 'admin',
  });

  // 5. Mutation: עדכון תפקיד משתמש
  const updateUserRoleMutation = useMutation({
    mutationFn: ({ userId, role }) => base44.entities.User.update(userId, { role }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-users'] });
      toast.success("✅ התפקיד עודכן בהצלחה");
    },
    onError: (error) => {
      toast.error(`❌ שגיאה בעדכון תפקיד: ${error.message}`);
    }
  });

  // 6. Mutation: מחיקת שובר
  const deleteVoucherMutation = useMutation({
    mutationFn: (id) => base44.entities.Voucher.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-vouchers-admin'] });
      toast.success("🗑️ השובר נמחק בהצלחה");
    },
    onError: (error) => {
      toast.error(`❌ שגיאה במחיקת שובר: ${error.message}`);
    }
  });

  // --- Render Guards ---

  if (loadingCurrentUser) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-16 h-16 text-violet-500 animate-spin" />
      </div>
    );
  }
  
  if (!currentUser || currentUser.role !== 'admin') {
    // ... קוד אין הרשאה ...
    return (
      <div className="max-w-4xl mx-auto px-4 py-6" dir="rtl">
        <Card className="border-none shadow-2xl bg-white">
          <CardContent className="p-12 text-center">
            <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Shield className="w-10 h-10 text-red-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">אין הרשאה</h2>
            <p className="text-gray-600 mb-6">
              רק מנהלי מערכת יכולים לגשת לדף זה
            </p>
            <Button onClick={() => navigate(createPageUrl("Dashboard"))}>
              חזור לדשבורד
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const filteredUsers = allUsers?.filter(u => 
    !searchEmail || u.email.toLowerCase().includes(searchEmail.toLowerCase())
  ) || [];

  const stats = [
    // ... נתוני סטטיסטיקה ...
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6" dir="rtl">
      {/* כותרת פאנל ניהול */}
      {/* ... */}

      {/* סטטיסטיקות */}
      {/* ... */}

      {/* ניהול משתמשים */}
      <Card className="border-none shadow-2xl">
        <CardHeader className="bg-gradient-to-r from-violet-500 to-purple-600 text-white">
          <CardTitle className="text-2xl text-right">ניהול משתמשים</CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="relative mb-6">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <Input
              placeholder="חיפוש לפי מייל..."
              value={searchEmail}
              onChange={(e) => setSearchEmail(e.target.value)}
              className="pr-10 border-2 text-right"
            />
          </div>

          {loadingUsers ? (
            <div className="text-center py-8">
              <div className="inline-block w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <div className="space-y-4">
              {filteredUsers.map((user) => (
                <UserManagementItem 
                  key={user.id} 
                  user={user} 
                  updateUserRoleMutation={updateUserRoleMutation} 
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* משפחות במערכת */}
      <Card className="border-none shadow-2xl">
        {/* ... קוד לכרטיס משפחות (ללא שינוי מהותי) ... */}
      </Card>

      {/* שוברים אחרונים */}
      <Card className="border-none shadow-2xl">
        <CardHeader className="bg-gradient-to-r from-violet-500 to-purple-600 text-white">
          <CardTitle className="text-2xl text-right">שוברים אחרונים</CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          {loadingVouchers ? (
            <div className="text-center py-8">
              <div className="inline-block w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <div className="space-y-4">
              {allVouchers?.map((voucher) => (
                <VoucherManagementItem 
                  key={voucher.id} 
                  voucher={voucher} 
                  deleteVoucherMutation={deleteVoucherMutation} 
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}