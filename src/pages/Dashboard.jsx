
import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Plus, Grid3x3, List, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { differenceInDays } from "date-fns";

import VoucherStats from "../components/dashboard/VoucherStats";
import ExpiringVouchers from "../components/dashboard/ExpiringVouchers";
import VoucherCard from "../components/dashboard/VoucherCard";
import VoucherFilters from "../components/dashboard/VoucherFilters";

export default function Dashboard() {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState("grid");
  const [filters, setFilters] = useState({
    category: "all",
    status: "all",
    minValue: undefined,
    maxValue: undefined,
    expiryDays: undefined,
  });
  const [activeTab, setActiveTab] = useState("personal");

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me(),
    initialData: null,
  });

  const { data: allVouchers, isLoading } = useQuery({
    queryKey: ['vouchers'],
    queryFn: () => base44.entities.Voucher.filter({ is_archived: false }, '-created_date'),
    initialData: [],
  });

  const deleteVoucherMutation = useMutation({
    mutationFn: (id) => base44.entities.Voucher.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vouchers'] });
    },
  });

  useEffect(() => {
    if (user?.view_mode) {
      setViewMode(user.view_mode);
    }
  }, [user]);

  const handleViewModeChange = async (mode) => {
    setViewMode(mode);
    if (user) {
      await base44.auth.updateMe({ view_mode: mode });
    }
  };

  const personalVouchers = allVouchers.filter(v => 
    v.owner_email === user?.email && !v.is_family_coupon
  );

  const familyVouchers = allVouchers.filter(v => 
    v.is_family_coupon && v.family_group_id === user?.family_group_id && user?.family_group_id
  );

  const currentVouchers = activeTab === "personal" ? personalVouchers : familyVouchers;

  const filteredVouchers = currentVouchers.filter(voucher => {
    const matchesSearch = 
      voucher.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      voucher.code?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      voucher.notes?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      voucher.tag?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesCategory = filters.category === "all" || voucher.category === filters.category;
    const matchesStatus = filters.status === "all" || voucher.status === filters.status;
    
    const voucherValue = voucher.remaining_amount || voucher.value;
    const matchesMinValue = !filters.minValue || voucherValue >= filters.minValue;
    const matchesMaxValue = !filters.maxValue || voucherValue <= filters.maxValue;
    
    let matchesExpiryDays = true;
    if (filters.expiryDays) {
      const daysUntilExpiry = differenceInDays(new Date(voucher.expiry_date), new Date());
      matchesExpiryDays = daysUntilExpiry >= 0 && daysUntilExpiry <= filters.expiryDays;
    }
    
    return matchesSearch && matchesCategory && matchesStatus && matchesMinValue && matchesMaxValue && matchesExpiryDays;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      {/* Hero Section */}
      <div className="relative overflow-hidden bg-gradient-to-br from-sky-500 via-teal-500 to-emerald-500 rounded-3xl p-6 md:p-8 shadow-2xl">
        <div className="relative z-10">
          <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold text-white mb-3">
            שלום {(user?.custom_name || user?.full_name || 'משתמש').split(' ')[0]} 👋
          </h2>
          <p className="text-sky-50 text-base md:text-lg mb-6">
            יש לך {personalVouchers.filter(v => v.status === 'unused').length} שוברים אישיים פעילים
            {user?.family_group_id && ` ו-${familyVouchers.filter(v => v.status === 'unused').length} שוברים משפחתיים`}
          </p>
          <Link to={createPageUrl("AddVoucher")}>
            <Button size="lg" className="bg-white text-sky-600 hover:bg-sky-50 shadow-xl">
              <Plus className="w-5 h-5 ml-2" />
              הוסף שובר חדש
            </Button>
          </Link>
        </div>
        <div className="absolute top-0 left-0 w-full h-full opacity-10">
          <div className="absolute top-10 right-10 w-32 h-32 bg-white rounded-full blur-3xl" />
          <div className="absolute bottom-10 left-10 w-40 h-40 bg-white rounded-full blur-3xl" />
        </div>
      </div>

      {/* Stats */}
      <VoucherStats vouchers={currentVouchers} />

      {/* Expiring Soon */}
      <ExpiringVouchers vouchers={currentVouchers} />

      {/* Tabs for Personal vs Family */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-6">
          <TabsTrigger value="personal" className="text-base">
            השוברים שלי ({personalVouchers.length})
          </TabsTrigger>
          <TabsTrigger value="family" className="text-base" disabled={!user?.family_group_id}>
            שוברים משפחתיים ({familyVouchers.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="space-y-6">
          {/* Search and Filters */}
          <div className="bg-white rounded-2xl p-6 shadow-lg border border-sky-100">
            <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between mb-6">
              <div className="relative flex-1 w-full">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <Input
                  placeholder="חיפוש לפי שם, קוד, הערות או תגית..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pr-10 border-sky-200 focus:border-sky-400"
                />
              </div>
              <div className="flex gap-2">
                <Button
                  variant={viewMode === "grid" ? "default" : "outline"}
                  size="icon"
                  onClick={() => handleViewModeChange("grid")}
                  className={viewMode === "grid" ? "bg-sky-500" : ""}
                >
                  <Grid3x3 className="w-5 h-5" />
                </Button>
                <Button
                  variant={viewMode === "list" ? "default" : "outline"}
                  size="icon"
                  onClick={() => handleViewModeChange("list")}
                  className={viewMode === "list" ? "bg-sky-500" : ""}
                >
                  <List className="w-5 h-5" />
                </Button>
              </div>
            </div>

            <VoucherFilters filters={filters} setFilters={setFilters} />
          </div>

          {/* Vouchers Grid/List */}
          <div className="bg-white rounded-2xl p-6 shadow-lg border border-sky-100">
            <h3 className="text-xl font-bold text-gray-800 mb-4">
              {activeTab === "personal" ? "השוברים האישיים שלי" : "שוברים משפחתיים"} ({filteredVouchers.length})
            </h3>
            
            {isLoading ? (
              <div className="text-center py-12">
                <div className="inline-block w-12 h-12 border-4 border-sky-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : filteredVouchers.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-gray-500 text-lg">
                  {searchQuery || filters.category !== "all" || filters.status !== "all" || filters.minValue || filters.maxValue || filters.expiryDays
                    ? "לא נמצאו תוצאות מתאימות לסינון" 
                    : activeTab === "personal" 
                      ? "אין לך עדיין שוברים אישיים" 
                      : user?.family_group_id 
                        ? "אין עדיין שוברים משפחתיים"
                        : "הצטרף למשפחה כדי לראות שוברים משפחתיים"}
                </p>
              </div>
            ) : (
              <div className={
                viewMode === "grid"
                  ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
                  : "space-y-4"
              }>
                {filteredVouchers.map((voucher) => (
                  <VoucherCard
                    key={voucher.id}
                    voucher={voucher}
                    viewMode={viewMode}
                    onDelete={() => deleteVoucherMutation.mutate(voucher.id)}
                  />
                ))}
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
