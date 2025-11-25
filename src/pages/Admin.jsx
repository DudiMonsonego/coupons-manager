import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Shield, Users, Ticket, Database, Search, Trash2, Eye, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function Admin() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [searchEmail, setSearchEmail] = useState("");

  const { data: currentUser, isLoading: loadingCurrentUser } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me(),
  });

  const { data: allUsers, isLoading: loadingUsers } = useQuery({
    queryKey: ['all-users'],
    queryFn: () => base44.entities.User.list(),
    enabled: currentUser?.role === 'admin',
  });

  const { data: allFamilies, isLoading: loadingFamilies } = useQuery({
    queryKey: ['all-families'],
    queryFn: () => base44.entities.FamilyGroup.list('-created_date'),
    enabled: currentUser?.role === 'admin',
  });

  const { data: allVouchers, isLoading: loadingVouchers } = useQuery({
    queryKey: ['all-vouchers-admin'],
    queryFn: () => base44.entities.Voucher.list('-created_date', 50), 
    enabled: currentUser?.role === 'admin',
  });

  const updateUserRoleMutation = useMutation({
    mutationFn: ({ userId, role }) => base44.entities.User.update(userId, { role }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-users'] });
      toast.success("התפקיד עודכן בהצלחה");
    },
    onError: (error) => {
      toast.error(`שגיאה בעדכון תפקיד: ${error.message}`);
    }
  });

  const deleteVoucherMutation = useMutation({
    mutationFn: (id) => base44.entities.Voucher.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-vouchers-admin'] });
      toast.success("השובר נמחק בהצלחה");
    },
    onError: (error) => {
      toast.error(`שגיאה במחיקת שובר: ${error.message}`);
    }
  });

  if (loadingCurrentUser) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-16 h-16 text-violet-500 animate-spin" />
      </div>
    );
  }
  
  if (!currentUser || currentUser.role !== 'admin') {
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
    {
      title: "סך משתמשים",
      value: allUsers?.length || 0,
      icon: Users,
      gradient: "from-blue-500 to-cyan-600",
    },
    {
      title: "משפחות",
      value: allFamilies?.length || 0,
      icon: Database,
      gradient: "from-purple-500 to-pink-600",
    },
    {
      title: "שוברים",
      value: allVouchers?.length || 0,
      icon: Ticket,
      gradient: "from-green-500 to-emerald-600",
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6" dir="rtl">
      <Card className="border-none shadow-2xl bg-gradient-to-br from-violet-500 to-purple-600 text-white">
        <CardHeader>
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center">
              <Shield className="w-8 h-8" />
            </div>
            <div>
              <CardTitle className="text-3xl">פאנל ניהול</CardTitle>
              <p className="text-purple-100 mt-1">ברוך הבא, {currentUser.full_name}</p>
            </div>
          </div>
        </CardHeader>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {stats.map((stat, index) => (
          <Card key={index} className="border-none shadow-xl">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="text-right">
                  <p className="text-sm text-gray-600 mb-2">{stat.title}</p>
                  <p className={`text-4xl font-bold bg-gradient-to-r ${stat.gradient} bg-clip-text text-transparent`}>
                    {stat.value}
                  </p>
                </div>
                <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${stat.gradient} flex items-center justify-center shadow-lg`}>
                  <stat.icon className="w-8 h-8 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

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
                <div key={user.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border-2">
                  <div className="text-right flex-1">
                    <p className="font-semibold">{user.full_name || 'משתמש ללא שם'}</p>
                    <p className="text-sm text-gray-600">{user.email}</p>
                    <div className="flex gap-2 mt-2">
                      <Badge variant="outline" className={user.role === 'admin' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}>
                        {user.role || 'user'}
                      </Badge>
                      {user.family_id && <Badge variant="outline" className="bg-blue-50 text-blue-700">יש משפחה</Badge>}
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
                      disabled={updateUserRoleMutation.isPending}
                    >
                      {updateUserRoleMutation.isPending ? 
                        <Loader2 className="w-4 h-4 animate-spin" /> : 
                        (user.role === 'admin' ? 'הסר מנהל' : 'הפוך למנהל')
                      }
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-none shadow-2xl">
        <CardHeader className="bg-gradient-to-r from-violet-500 to-purple-600 text-white">
          <CardTitle className="text-2xl text-right">משפחות במערכת</CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          {loadingFamilies ? (
            <div className="text-center py-8">
              <div className="inline-block w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <div className="space-y-4">
              {allFamilies?.map((family) => (
                <div key={family.id} className="p-4 bg-gray-50 rounded-xl border-2">
                  <div className="flex items-center justify-between">
                    <div className="text-right">
                      <p className="font-semibold">{family.family_name}</p>
                      <p className="text-sm text-gray-600">נוצר על ידי: {family.created_by}</p>
                      <Badge variant="outline" className="mt-2">קוד: {family.invite_code}</Badge>
                    </div>
                    <div className="text-left">
                      <p className="text-sm text-gray-500">
                        {new Date(family.created_date).toLocaleDateString('he-IL')}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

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
                      disabled={deleteVoucherMutation.isPending}
                      onClick={() => {
                        if (confirm(`בטוח למחוק את השובר: ${voucher.name}?`)) {
                          deleteVoucherMutation.mutate(voucher.id);
                        }
                      }}
                    >
                      {deleteVoucherMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}