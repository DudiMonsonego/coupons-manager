import React, { useState, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Plus, Grid3x3, List, Search, ChevronLeft, ChevronRight, LayoutList } from "lucide-react"; // הוספתי LayoutList
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Card } from "@/components/ui/card"; // ודא שיש רכיב Card זמין

// רכיבים חיצוניים
import VoucherStats from "../components/dashboard/VoucherStats";
import ExpiringVouchers from "../components/dashboard/ExpiringVouchers";
import VoucherCard from "../components/dashboard/VoucherCard";
import VoucherFilters from "../components/dashboard/VoucherFilters";
import TermsDialog from "../components/auth/TermsDialog";
import PinDialog from "../components/auth/PinDialog";

export default function Dashboard() {
  const navigate = useNavigate();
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
  const debounceTimerRef = useRef(null);

  // ... (כל ה-useQuery וה-useEffect נשארים ללא שינוי מהותי) ...

  const { data: user, isLoading: isUserLoading } = useQuery({
    queryKey: ['user'],
    queryFn: async () => {
      const userData = await base44.auth.me();
      return userData;
    },
  });

  // נווט לדף יצירת משפחה אם אין family_id
  useEffect(() => {
    if (user && user.terms_accepted && !user.family_id) {
      navigate(createPageUrl("CreateFamily"), { replace: true });
    }
  }, [user, navigate]);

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

  const { data: allVouchers, isLoading: isVouchersLoading } = useQuery({
    queryKey: ['vouchers', user?.family_id],
    queryFn: async () => {
      const vouchers = await base44.entities.Voucher.filter({
        family_id: user?.family_id,
        is_archived: false
      });
      return vouchers;
    },
    initialData: [],
    enabled: !!user?.family_id && (!user?.require_pin || pinVerified),
  });

  // Filter vouchers based on search and filters
  const filteredVouchers = React.useMemo(() => {
    let result = [...allVouchers];
    
    // Search filter (שאר הקוד נשאר כפי שהוא)
    if (debouncedSearch) {
      const search = debouncedSearch.toLowerCase();
      result = result.filter(v => 
        v.name?.toLowerCase().includes(search) ||
        v.code?.toLowerCase().includes(search) ||
        v.notes?.toLowerCase().includes(search) ||
        v.tag?.toLowerCase().includes(search)
      );
    }
    
    // Category filter
    if (filters.category !== 'all') {
      result = result.filter(v => v.category === filters.category);
    }
    
    // Status filter
    if (filters.status !== 'all') {
      result = result.filter(v => v.status === filters.status);
    }
    
    // Value filters
    if (filters.minValue) {
      result = result.filter(v => v.value_numeric >= parseFloat(filters.minValue));
    }
    if (filters.maxValue) {
      result = result.filter(v => v.value_numeric <= parseFloat(filters.maxValue));
    }
    
    // Expiry days filter
    if (filters.expiryDays) {
      const daysMs = parseInt(filters.expiryDays) * 24 * 60 * 60 * 1000;
      const futureDate = new Date(Date.now() + daysMs);
      result = result.filter(v => new Date(v.expiry_date) <= futureDate);
    }
    
    return result;
  }, [allVouchers, debouncedSearch, filters]);

  // Pagination
  const voucherData = React.useMemo(() => {
    const limit = 12;
    const total = filteredVouchers.length;
    const totalPages = Math.ceil(total / limit);
    const start = (currentPage - 1) * limit;
    const end = start + limit;
    const vouchers = filteredVouchers.slice(start, end);
    
    return {
      vouchers,
      pagination: {
        page: currentPage,
        limit,
        total,
        totalPages,
        hasNext: currentPage < totalPages,
        hasPrev: currentPage > 1
      }
    };
  }, [filteredVouchers, currentPage]);

  const allVouchersData = { vouchers: allVouchers };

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

  if (isUserLoading || !user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }
  
  // ... (טיפול בהפניה ו-Dialogs נשאר כפי שהיה) ...

  // אם אין family_id - לא מציגים כלום, הניווט יקרה ב-useEffect
  if (user.terms_accepted && !user.family_id) {
    return null;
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


  const canAddVoucher = ['owner', 'admin', 'editor'].includes(user?.family_role);
  const canDeleteVoucher = ['owner', 'admin'].includes(user?.family_role);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
      {/*         1. כרטיס ברכה - Greeting Card 
        שינוי: מעבר לשיפוע נקי, צל רך יותר ופריסה אנכית כדי לתפוס פחות מקום אנכי. 
        המיקום של כפתור ההוספה הועבר למעלה כדי להיות נגיש יותר.
      */}
      <Card className="relative overflow-hidden bg-gradient-to-tr from-indigo-600 to-purple-700 rounded-3xl p-6 md:p-8 shadow-xl border-none">
        
        {/* Background texture (עדין ופחות מנצנץ) */}
        <div className="absolute top-0 left-0 w-full h-full opacity-10">
          <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg" fill="url(#pattern)" viewBox="0 0 100 100" preserveAspectRatio="none">
            <defs>
              <pattern id="pattern" patternUnits="userSpaceOnUse" width="10" height="10">
                <circle cx="5" cy="5" r="1" fill="white" opacity="0.5" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#pattern)" />
          </svg>
        </div>

        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between text-right">
          <div className="mb-4 md:mb-0">
            <h2 className="text-3xl md:text-4xl font-extrabold text-white drop-shadow-md">
              שלום {(user?.custom_name || user?.full_name || 'משתמש').split(' ')[0]} 👋
            </h2>
            <p className="text-indigo-100 text-lg mt-1">
              נמצאו <span className="font-extrabold text-xl text-white">{activeVouchersCount}</span> שוברים פעילים לניצול.
            </p>
          </div>

          {canAddVoucher && (
            <Link to={createPageUrl("AddVoucher")}>
              {/* שינוי כפתור: צבעוניות הפוכה, שימוש בצל עמוק */}
              <Button size="lg" className="w-full md:w-auto bg-white text-indigo-700 hover:bg-indigo-50 shadow-2xl hover:shadow-3xl transition-all duration-300 text-base font-semibold px-6 py-3 rounded-xl">
                <Plus className="w-5 h-5 ml-2" />
                הוסף שובר
              </Button>
            </Link>
          )}
        </div>
      </Card>

      {/* 2. מדדי שוברים ושוברים פוקעים */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <VoucherStats vouchers={allVouchersData.vouchers} />
        </div>
        <div className="lg:col-span-1">
          {/* עבר לרכיב צר יותר */}
          <ExpiringVouchers vouchers={allVouchersData.vouchers} />
        </div>
      </div>

      {/* 3. סרגל חיפוש וסינון ראשי */}
      <Card className="rounded-3xl p-6 shadow-lg border border-gray-100 bg-white">
        <h3 className="text-xl font-bold text-gray-800 mb-4 text-right">סנן ושלוף שוברים</h3>
        
        <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between mb-6">
          
          {/* קטע חיפוש */}
          <div className="relative flex-1 w-full">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
            <Input
              placeholder="חיפוש לפי שם, קוד, הערות או תגית..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pr-10 border border-gray-300 focus:border-indigo-500 text-right rounded-xl h-12" // גובה שדה אחיד
            />
          </div>

          {/* מתג תצוגה */}
          <div className="flex gap-2">
            <Button
              variant={viewMode === "grid" ? "default" : "outline"}
              size="icon"
              onClick={() => handleViewModeChange("grid")}
              className={viewMode === "grid" ? "bg-indigo-600 hover:bg-indigo-700 text-white" : "border-gray-300 text-gray-600 hover:bg-gray-50"}
            >
              <Grid3x3 className="w-5 h-5" />
            </Button>
            <Button
              variant={viewMode === "list" ? "default" : "outline"}
              size="icon"
              onClick={() => handleViewModeChange("list")}
              className={viewMode === "list" ? "bg-indigo-600 hover:bg-indigo-700 text-white" : "border-gray-300 text-gray-600 hover:bg-gray-50"}
            >
              <LayoutList className="w-5 h-5" /> {/* שימוש באייקון רשימה מודרני יותר */}
            </Button>
          </div>
        </div>

        {/* פילטרים מורחבים */}
        <VoucherFilters filters={filters} setFilters={(newFilters) => {
          setFilters(newFilters);
          setCurrentPage(1);
        }} />
      </Card>

      {/* 4. רשימת השוברים */}
      <Card className="rounded-3xl p-6 shadow-xl border border-gray-100 bg-white">
        <div className="flex items-center justify-between mb-6 border-b pb-4 border-gray-100">
          <h3 className="text-2xl font-bold text-gray-800 text-right">
            כל השוברים ({voucherData.pagination.total})
          </h3>
          
          {voucherData.pagination.totalPages > 1 && (
            <div className="flex items-center gap-2">
              {/* עיצוב כפתורי ניווט עמודים נקי יותר */}
              <Button
                variant="outline"
                size="icon"
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={!voucherData.pagination.hasPrev}
                className="border-gray-300 text-gray-700 hover:bg-indigo-50"
              >
                <ChevronRight className="w-5 h-5" />
              </Button>
              <span className="text-sm text-gray-500 px-3">
                עמוד {currentPage} מתוך {voucherData.pagination.totalPages}
              </span>
              <Button
                variant="outline"
                size="icon"
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={!voucherData.pagination.hasNext}
                className="border-gray-300 text-gray-700 hover:bg-indigo-50"
              >
                <ChevronLeft className="w-5 h-5" />
              </Button>
            </div>
          )}
        </div>
        
        {isVouchersLoading ? ( // שימוש ב-isVouchersLoading
          <div className="text-center py-12">
            <div className="inline-block w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : voucherData.vouchers.length === 0 ? (
          <div className="text-center py-12 bg-gray-50 rounded-xl border border-dashed border-gray-200">
            <p className="text-gray-500 text-lg font-medium">
              {searchQuery || filters.category !== "all" || filters.status !== "all" || filters.minValue || filters.maxValue || filters.expiryDays
                ? "לא נמצאו תוצאות מתאימות לסינון 🧐" 
                : "אין עדיין שוברים במשפחה. הגיע הזמן להוסיף אחד!"}
            </p>
            {(!searchQuery && filters.category === "all" && filters.status === "all") && canAddVoucher && (
              <Link to={createPageUrl("AddVoucher")}>
                <Button className="mt-4 bg-indigo-600 hover:bg-indigo-700">
                  <Plus className="w-5 h-5 ml-2" />
                  הוסף שובר ראשון
                </Button>
              </Link>
            )}
          </div>
        ) : (
          <>
            <div className={
              viewMode === "grid"
                ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6" // הגדלתי ל-4 ב-xl
                : "space-y-4"
            }>
              {voucherData.vouchers.map((voucher) => (
                <VoucherCard
                  key={voucher.id}
                  voucher={voucher}
                  viewMode={viewMode}
                  onDelete={canDeleteVoucher ? () => archiveVoucherMutation.mutate(voucher.id) : undefined}
                  canEdit={['owner', 'admin', 'editor'].includes(user?.family_role)}
                />
              ))}
            </div>

            {/* פגינציה תחתונה */}
            {voucherData.pagination.totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-8">
                <Button
                  variant="outline"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={!voucherData.pagination.hasPrev}
                  className="border-gray-300 text-gray-700 hover:bg-indigo-50"
                >
                  <ChevronRight className="w-5 h-5 ml-2" />
                  הקודם
                </Button>
                <div className="flex gap-1">
                  {Array.from({ length: voucherData.pagination.totalPages }, (_, i) => i + 1)
                    .filter(page => {
                      return page === 1 || 
                             page === voucherData.pagination.totalPages || 
                             Math.abs(page - currentPage) <= 1;
                    })
                    .map((page, idx, arr) => {
                      if (idx > 0 && page - arr[idx - 1] > 1) {
                        return [
                          <span key={`ellipsis-${page}`} className="px-1 text-gray-400">...</span>,
                          <Button
                            key={page}
                            variant={page === currentPage ? "default" : "outline"}
                            onClick={() => handlePageChange(page)}
                            size="icon"
                            className={page === currentPage ? "bg-indigo-600 hover:bg-indigo-700" : "border-gray-300 hover:bg-indigo-50"}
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
                          size="icon"
                          className={page === currentPage ? "bg-indigo-600 hover:bg-indigo-700" : "border-gray-300 hover:bg-indigo-50"}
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
                  className="border-gray-300 text-gray-700 hover:bg-indigo-50"
                >
                  הבא
                  <ChevronLeft className="w-5 h-5 mr-2" />
                </Button>
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  );
}