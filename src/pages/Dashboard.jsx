import React, { useState, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Plus, Grid3x3, List, Search, ChevronLeft, ChevronRight } from "lucide-react";
import { Input } from "@/components/ui/input";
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
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [viewMode, setViewMode] = useState("grid");
  const [currentPage, setCurrentPage] = useState(1);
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
  const hasInitializedRef = useRef(false);
  const debounceTimerRef = useRef(null);

  const { data: user, refetch: refetchUser } = useQuery({
    queryKey: ['user'],
    queryFn: async () => {
      const userData = await base44.auth.me();
      console.log('👤 Current user:', {
        email: userData.email,
        family_id: userData.family_id,
        role: userData.role,
        terms_accepted: userData.terms_accepted
      });
      return userData;
    },
    initialData: null,
  });

  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    
    debounceTimerRef.current = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setCurrentPage(1);
    }, 500);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [searchQuery]);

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
      console.log('✅ Accepting terms...');
      await base44.auth.updateMe({
        terms_accepted: true,
        terms_accepted_date: new Date().toISOString(),
      });
      
      await base44.entities.TermsAcceptance.create({
        user_email: user.email,
        version: "1.0",
        accepted_date: new Date().toISOString(),
      });
      console.log('✅ Terms accepted');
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
      if (hasInitializedRef.current) {
        console.log('⏭️ Already initialized, skipping');
        return;
      }
      
      if (!user) {
        console.log('⏸️ No user yet');
        return;
      }
      
      console.log('🔍 Init check:', {
        email: user.email,
        family_id: user.family_id,
        terms_accepted: user.terms_accepted,
        initialized: hasInitializedRef.current
      });
      
      if (user.family_id) {
        console.log('✅ User already has family_id:', user.family_id);
        hasInitializedRef.current = true;
        return;
      }
      
      if (!user.terms_accepted) {
        console.log('⏸️ Waiting for terms acceptance');
        return;
      }

      console.log('🚀 Starting family initialization');
      hasInitializedRef.current = true;

      try {
        console.log('📧 Checking for invitations for:', user.email);
        const invitations = await base44.entities.FamilyInvitation.filter({
          invited_email: user.email,
          status: 'pending'
        });

        console.log('📬 Invitations found:', invitations.length, invitations);

        if (invitations.length > 0) {
          const invitation = invitations[0];
          console.log('✉️ Processing invitation:', {
            id: invitation.id,
            family_id: invitation.family_id,
            invited_role: invitation.invited_role,
            invited_by: invitation.invited_by
          });
          
          await base44.entities.FamilyInvitation.update(invitation.id, { status: 'accepted' });
          console.log('✅ Invitation marked as accepted');
          
          const roleToAssign = invitation.invited_role || 'member';
          console.log('👤 Assigning role:', roleToAssign);
          
          await base44.auth.updateMe({
            family_id: invitation.family_id,
            role: roleToAssign,
          });
          console.log('✅ User updated with family_id:', invitation.family_id, 'and role:', roleToAssign);
          
          await new Promise(resolve => setTimeout(resolve, 1000));
          
          const updatedUser = await refetchUser();
          console.log('✅ User refetched:', {
            family_id: updatedUser.data?.family_id,
            role: updatedUser.data?.role
          });
          
          toast.success(`הצטרפת למשפחה בהצלחה כ${roleToAssign === 'admin' ? 'מנהל' : roleToAssign === 'editor' ? 'עורך' : 'חבר'}!`);
          return;
        }

        console.log('🏠 No invitation found, creating new family');
        const familyName = `המשפחה של ${user.custom_name || user.full_name || 'משתמש'}`;
        
        const family = await base44.entities.FamilyGroup.create({
          family_name: familyName,
          created_by: user.email,
          invite_code: Math.random().toString(36).substring(2, 10).toUpperCase(),
        });
        
        console.log('✅ Family created:', family.id);

        await base44.auth.updateMe({
          family_id: family.id,
          role: 'owner',
        });
        console.log('✅ User updated as owner of family:', family.id);
        
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        const updatedUser = await refetchUser();
        console.log('✅ User refetched:', {
          family_id: updatedUser.data?.family_id,
          role: updatedUser.data?.role
        });
        
        toast.success("משפחה חדשה נוצרה עבורך!");
      } catch (error) {
        console.error("❌ Error initializing family:", error);
        console.error("Error details:", {
          message: error.message,
          stack: error.stack,
          response: error.response
        });
        hasInitializedRef.current = false;
        toast.error(`שגיאה: ${error.message}`);
      }
    };

    initializeFamily();
  }, [user?.email, user?.family_id, user?.terms_accepted, refetchUser]);

  const { data: voucherData, isLoading } = useQuery({
    queryKey: ['vouchers', user?.family_id, currentPage, debouncedSearch, filters],
    queryFn: async () => {
      console.log('📊 Fetching vouchers for family:', user?.family_id);
      return await base44.functions.filterVouchers({
        family_id: user?.family_id,
        search: debouncedSearch,
        category: filters.category,
        status: filters.status,
        minValue: filters.minValue,
        maxValue: filters.maxValue,
        expiryDays: filters.expiryDays,
        page: currentPage,
        limit: 12
      });
    },
    initialData: { vouchers: [], pagination: { page: 1, limit: 12, total: 0, totalPages: 0, hasNext: false, hasPrev: false } },
    enabled: !!user?.family_id && (!user?.require_pin || pinVerified),
    keepPreviousData: true,
  });

  const { data: allVouchersData } = useQuery({
    queryKey: ['all-vouchers', user?.family_id],
    queryFn: async () => {
      return await base44.functions.filterVouchers({
        family_id: user?.family_id,
        search: '',
        category: 'all',
        status: 'all',
        page: 1,
        limit: 1000
      });
    },
    initialData: { vouchers: [] },
    enabled: !!user?.family_id && (!user?.require_pin || pinVerified),
  });

  const archiveVoucherMutation = useMutation({
    mutationFn: (id) => base44.entities.Voucher.update(id, { is_archived: true }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vouchers'] });
      queryClient.invalidateQueries({ queryKey: ['all-vouchers'] });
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

  const handlePageChange = (newPage) => {
    setCurrentPage(newPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeVouchersCount = allVouchersData.vouchers.filter(v => v.status === 'unused').length;

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-violet-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">טוען...</p>
        </div>
      </div>
    );
  }

  if (!user.family_id && user.terms_accepted) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-violet-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">מקים את המשפחה שלך...</p>
          <p className="text-xs text-gray-500 mt-2">פתח את Console (F12) למידע נוסף</p>
        </div>
        <TermsDialog
          open={showTerms}
          onAccept={() => acceptTermsMutation.mutate()}
          onDecline={handleTermsDecline}
        />
      </div>
    );
  }

  if (showTerms) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <TermsDialog
          open={showTerms}
          onAccept={() => acceptTermsMutation.mutate()}
          onDecline={handleTermsDecline}
        />
      </div>
    );
  }

  if (user.require_pin && !pinVerified) {
    return (
      <div className="flex items-center justify-center min-h-screen">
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

      <VoucherStats vouchers={allVouchersData.vouchers} />
      <ExpiringVouchers vouchers={allVouchersData.vouchers} />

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

        <VoucherFilters filters={filters} setFilters={(newFilters) => {
          setFilters(newFilters);
          setCurrentPage(1);
        }} />
      </div>

      <div className="bg-white/80 backdrop-blur-sm rounded-3xl p-6 shadow-xl border-2 border-purple-200">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-2xl font-bold bg-gradient-to-r from-violet-600 to-purple-600 bg-clip-text text-transparent text-right">
            השוברים של המשפחה ({voucherData.pagination.total})
          </h3>
          
          {voucherData.pagination.totalPages > 1 && (
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={!voucherData.pagination.hasPrev}
                className="border-2"
              >
                <ChevronRight className="w-5 h-5" />
              </Button>
              <span className="text-sm text-gray-600 px-3">
                עמוד {currentPage} מתוך {voucherData.pagination.totalPages}
              </span>
              <Button
                variant="outline"
                size="icon"
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={!voucherData.pagination.hasNext}
                className="border-2"
              >
                <ChevronLeft className="w-5 h-5" />
              </Button>
            </div>
          )}
        </div>
        
        {isLoading ? (
          <div className="text-center py-12">
            <div className="inline-block w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : voucherData.vouchers.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg">
              {searchQuery || filters.category !== "all" || filters.status !== "all" || filters.minValue || filters.maxValue || filters.expiryDays
                ? "לא נמצאו תוצאות מתאימות לסינון" 
                : "אין עדיין שוברים במשפחה"}
            </p>
          </div>
        ) : (
          <>
            <div className={
              viewMode === "grid"
                ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
                : "space-y-4"
            }>
              {voucherData.vouchers.map((voucher) => (
                <VoucherCard
                  key={voucher.id}
                  voucher={voucher}
                  viewMode={viewMode}
                  onDelete={canDeleteVoucher ? () => archiveVoucherMutation.mutate(voucher.id) : undefined}
                  canEdit={['owner', 'admin', 'editor'].includes(user?.role)}
                />
              ))}
            </div>

            {voucherData.pagination.totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-8">
                <Button
                  variant="outline"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={!voucherData.pagination.hasPrev}
                  className="border-2"
                >
                  <ChevronRight className="w-5 h-5 ml-2" />
                  הקודם
                </Button>
                <div className="flex gap-2">
                  {Array.from({ length: voucherData.pagination.totalPages }, (_, i) => i + 1)
                    .filter(page => {
                      return page === 1 || 
                             page === voucherData.pagination.totalPages || 
                             Math.abs(page - currentPage) <= 1;
                    })
                    .map((page, idx, arr) => {
                      if (idx > 0 && page - arr[idx - 1] > 1) {
                        return [
                          <span key={`ellipsis-${page}`} className="px-2 text-gray-400">...</span>,
                          <Button
                            key={page}
                            variant={page === currentPage ? "default" : "outline"}
                            onClick={() => handlePageChange(page)}
                            className={page === currentPage ? "bg-gradient-to-r from-violet-500 to-purple-600" : "border-2"}
                          >
                            {page}
                          </Button>
                        ];
                      }
                      return (
                        <Button
                          key={page}
                          variant={page === currentPage ? "default" : "outline"}
                          onClick={() => handlePageChange(page)}
                          className={page === currentPage ? "bg-gradient-to-r from-violet-500 to-purple-600" : "border-2"}
                        >
                          {page}
                        </Button>
                      );
                    })}
                </div>
                <Button
                  variant="outline"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={!voucherData.pagination.hasNext}
                  className="border-2"
                >
                  הבא
                  <ChevronLeft className="w-5 h-5 mr-2" />
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}