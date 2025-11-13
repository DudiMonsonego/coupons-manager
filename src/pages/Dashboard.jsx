import React, { useState, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Plus, Grid3x3, List, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { differenceInDays } from "date-fns";
import { toast } from "sonner";

import VoucherStats from "../components/dashboard/VoucherStats";
import ExpiringVouchers from "../components/dashboard/ExpiringVouchers";
import VoucherCard from "../components/dashboard/VoucherCard";
import VoucherFilters from "../components/dashboard/VoucherFilters";
import TermsDialog from "../components/auth/TermsDialog";
import PinDialog from "../components/auth/PinDialog";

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
  const [showTerms, setShowTerms] = useState(false);
  const [showPin, setShowPin] = useState(false);
  const [pinVerified, setPinVerified] = useState(false);
  const initializingRef = useRef(false);

  const { data: user, refetch: refetchUser } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me(),
    initialData: null,
  });

  useEffect(() => {
    if (user && !user.terms_accepted) {
      setShowTerms(true);
    }
  }, [user]);

  useEffect(() => {
    if (user && user.terms_accepted && user.require_pin && !pinVerified) {
      setShowPin(true);
    }
  }, [user, pinVerified]);

  const acceptTermsMutation = useMutation({
    mutationFn: async () => {
      await base44.auth.updateMe({
        terms_accepted: true,
        terms_accepted_date: new Date().toISOString(),
      });
      
      await base44.entities.TermsAcceptance.create({
        user_email: user.email,
        version: "1.0",
        accepted_date: new Date().toISOString(),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user'] });
      setShowTerms(false);
      toast.success("תנאי השימוש אושרו בהצלחה");
    },
  });

  const handleTermsDecline = () => {
    toast.error("חובה לאשר את תנאי השימוש");
    base44.auth.logout();
  };

  const handlePinVerify = async (pin) => {
    if (user.pin_code === pin) {
      setPinVerified(true);
      setShowPin(false);
      toast.success("אומת בהצלחה");
    } else {
      toast.error("קוד PIN שגוי");
    }
  };

  useEffect(() => {
    const initializeFamily = async () => {
      if (!user || user.family_id || initializingRef.current) return;
      if (!user.terms_accepted) return;

      initializingRef.current = true;

      try {
        const invitations = await base44.entities.FamilyInvitation.filter({
          invited_email: user.email,
          status: 'pending'
        });

        if (invitations.length > 0) {
          const invitation = invitations[0];
          await base44.entities.FamilyInvitation.update(invitation.id, { status: 'accepted' });
          await base44.auth.updateMe({
            family_id: invitation.family_id,
            role: 'editor',
          });
          await refetchUser();
          toast.success("הצטרפת למשפחה בהצלחה!");
          initializingRef.current = false;
          return;
        }

        const familyName = `המשפחה של ${user.custom_name || user.full_name || 'משתמש'}`;
        const family = await base44.entities.FamilyGroup.create({
          family_name: familyName,
          created_by: user.email,
          invite_code: Math.random().toString(36).substring(2, 10).toUpperCase(),
        });

        await base44.auth.updateMe({
          family_id: family.id,
          role: 'owner',
        });

        await refetchUser();
        toast.success("משפחה חדשה נוצרה עבורך!");
        initializingRef.current = false;
      } catch (error) {
        console.error("Error initializing family:", error);
        toast.error(`שגיאה: ${error.message || 'לא ניתן ליצור משפחה'}`);
        initializingRef.current = false;
      }
    };

    initializeFamily();
  }, [user, refetchUser]);

  const { data: allVouchers, isLoading } = useQuery({
    queryKey: ['vouchers', user?.family_id],
    queryFn: () => base44.entities.Voucher.filter({ 
      is_archived: false,
      family_id: user?.family_id 
    }, '-created_date'),
    initialData: [],
    enabled: !!user?.family_id && (!user?.require_pin || pinVerified),
  });

  const archiveVoucherMutation = useMutation({
    mutationFn: (id) => base44.entities.Voucher.update(id, { is_archived: true }),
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

  const filteredVouchers = allVouchers.filter(voucher => {
    const matchesSearch = 
      voucher.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      voucher.code?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      voucher.notes?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      voucher.tag?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesCategory = filters.category === "all" || voucher.category === filters.category;
    const matchesStatus = filters.status === "all" || voucher.status === filters.status;
    
    const voucherValue = voucher.value_numeric || 0;
    const matchesMinValue = !filters.minValue || voucherValue >= filters.minValue;
    const matchesMaxValue = !filters.maxValue || voucherValue <= filters.maxValue;
    
    let matchesExpiryDays = true;
    if (filters.expiryDays) {
      const daysUntilExpiry = differenceInDays(new Date(voucher.expiry_date), new Date());
      matchesExpiryDays = daysUntilExpiry >= 0 && daysUntilExpiry <= filters.expiryDays;
    }
    
    return matchesSearch && matchesCategory && matchesStatus && matchesMinValue && matchesMaxValue && matchesExpiryDays;
  });

  const activeVouchersCount = allVouchers.filter(v => v.status === 'unused').length;

  if (!user?.family_id || (user?.require_pin && !pinVerified)) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-sky-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">
            {!user?.family_id ? "מקים את המשפחה שלך..." : "ממתין לאימות PIN..."}
          </p>
        </div>
        <TermsDialog
          open={showTerms}
          onAccept={() => acceptTermsMutation.mutate()}
          onDecline={handleTermsDecline}
        />
        <PinDialog
          open={showPin}
          mode="verify"
          onVerify={handlePinVerify}
          onCancel={() => {}}
        />
      </div>
    );
  }

  const canAddVoucher = ['owner', 'admin', 'editor'].includes(user?.role);
  const canDeleteVoucher = ['owner', 'admin'].includes(user?.role);

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      <TermsDialog
        open={showTerms}
        onAccept={() => acceptTermsMutation.mutate()}
        onDecline={handleTermsDecline}
      />

      <PinDialog
        open={showPin}
        mode="verify"
        onVerify={handlePinVerify}
        onCancel={() => {}}
      />

      <div className="relative overflow-hidden bg-gradient-to-br from-violet-500 via-purple-600 to-pink-600 rounded-3xl p-8 md:p-12 shadow-2xl">
        <div className="absolute top-0 left-0 w-full h-full opacity-20">
          <div className="absolute top-10 right-10 w-40 h-40 bg-white rounded-full blur-3xl animate-pulse" />
          <div className="absolute bottom-10 left-10 w-56 h-56 bg-white rounded-full blur-3xl animate-pulse delay-300" />
        </div>
        <div className="relative z-10 text-right">
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-4 drop-shadow-lg">
            שלום {(user?.custom_name || user?.full_name || 'משתמש').split(' ')[0]} 👋
          </h2>
          <p className="text-purple-100 text-lg md:text-xl mb-8">
            יש לך <span className="font-bold text-2xl text-white">{activeVouchersCount}</span> שוברים פעילים במשפחה
          </p>
          {canAddVoucher && (
            <Link to={createPageUrl("AddVoucher")}>
              <Button size="lg" className="bg-white text-purple-600 hover:bg-purple-50 shadow-xl hover:shadow-2xl transition-all duration-300 text-lg px-8 py-6">
                <Plus className="w-6 h-6 ml-2" />
                הוסף שובר חדש
              </Button>
            </Link>
          )}
        </div>
      </div>

      <VoucherStats vouchers={allVouchers} />
      <ExpiringVouchers vouchers={allVouchers} />

      <div className="bg-white/80 backdrop-blur-sm rounded-3xl p-6 shadow-xl border-2 border-purple-200">
        <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between mb-6">
          <div className="relative flex-1 w-full">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <Input
              placeholder="חיפוש לפי שם, קוד, הערות או תגית..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pr-10 border-2 border-purple-200 focus:border-purple-500 text-right rounded-xl"
            />
          </div>
          <div className="flex gap-2">
            <Button
              variant={viewMode === "grid" ? "default" : "outline"}
              size="icon"
              onClick={() => handleViewModeChange("grid")}
              className={viewMode === "grid" ? "bg-gradient-to-r from-violet-500 to-purple-600" : "border-2"}
            >
              <Grid3x3 className="w-5 h-5" />
            </Button>
            <Button
              variant={viewMode === "list" ? "default" : "outline"}
              size="icon"
              onClick={() => handleViewModeChange("list")}
              className={viewMode === "list" ? "bg-gradient-to-r from-violet-500 to-purple-600" : "border-2"}
            >
              <List className="w-5 h-5" />
            </Button>
          </div>
        </div>

        <VoucherFilters filters={filters} setFilters={setFilters} />
      </div>

      <div className="bg-white/80 backdrop-blur-sm rounded-3xl p-6 shadow-xl border-2 border-purple-200">
        <h3 className="text-2xl font-bold bg-gradient-to-r from-violet-600 to-purple-600 bg-clip-text text-transparent mb-6 text-right">
          השוברים של המשפחה ({filteredVouchers.length})
        </h3>
        
        {isLoading ? (
          <div className="text-center py-12">
            <div className="inline-block w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filteredVouchers.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg">
              {searchQuery || filters.category !== "all" || filters.status !== "all" || filters.minValue || filters.maxValue || filters.expiryDays
                ? "לא נמצאו תוצאות מתאימות לסינון" 
                : "אין עדיין שוברים במשפחה"}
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
                onDelete={canDeleteVoucher ? () => archiveVoucherMutation.mutate(voucher.id) : undefined}
                canEdit={['owner', 'admin', 'editor'].includes(user?.role)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}