import React, { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Eye, Edit, Trash2, Calendar, Tag, X, ExternalLink } from "lucide-react";
import { format, differenceInDays } from "date-fns";
import { he } from "date-fns/locale";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const categoryNames = {
  food_drink: "מזון ומשקאות",
  pharmacy: "פארם",
  entertainment: "בילויים",
  fuel: "דלק",
  gifts: "מתנות",
  clothing: "ביגוד",
  attractions: "אטרקציות",
  cash_voucher: "שובר כספי",
  other: "אחר"
};

const categoryColors = {
  food_drink: "bg-green-100 text-green-800 border-green-200",
  pharmacy: "bg-blue-100 text-blue-800 border-blue-200",
  entertainment: "bg-purple-100 text-purple-800 border-purple-200",
  fuel: "bg-orange-100 text-orange-800 border-orange-200",
  gifts: "bg-pink-100 text-pink-800 border-pink-200",
  clothing: "bg-indigo-100 text-indigo-800 border-indigo-200",
  attractions: "bg-yellow-100 text-yellow-800 border-yellow-200",
  cash_voucher: "bg-emerald-100 text-emerald-800 border-emerald-200",
  other: "bg-gray-100 text-gray-800 border-gray-200"
};

const statusNames = {
  unused: "לא נוצל",
  partially_used: "נוצל חלקית",
  fully_used: "נוצל במלואו",
  expired: "פג תוקף"
};

const statusColors = {
  unused: "bg-green-50 text-green-700 border-green-200",
  partially_used: "bg-yellow-50 text-yellow-700 border-yellow-200",
  fully_used: "bg-gray-50 text-gray-700 border-gray-200",
  expired: "bg-red-50 text-red-700 border-red-200"
};

export default function VoucherCard({ voucher, viewMode, onDelete, canEdit = true }) {
  const [showImageDialog, setShowImageDialog] = useState(false);
  const daysUntilExpiry = differenceInDays(new Date(voucher.expiry_date), new Date());
  const isExpiringSoon = daysUntilExpiry >= 0 && daysUntilExpiry <= 7;

  // Safe value display - can be text or number
  const displayValue = voucher.value || (voucher.value_numeric ? `₪${voucher.value_numeric.toLocaleString()}` : "");

  if (viewMode === "list") {
    return (
      <>
        <Card className="border-none shadow-md hover:shadow-lg transition-all">
          <CardContent className="p-4">
            <div className="flex items-center gap-4">
              {(voucher.brand_logo_url || voucher.image_url) && (
                <img
                  src={voucher.brand_logo_url || voucher.image_url}
                  alt={voucher.name}
                  className="w-20 h-20 rounded-lg object-cover cursor-pointer hover:opacity-80 transition-opacity bg-white p-2"
                  onClick={() => setShowImageDialog(true)}
                />
              )}
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-lg text-gray-800 truncate">{voucher.name}</h3>
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <Badge className={`${categoryColors[voucher.category]} border`}>
                    {categoryNames[voucher.category]}
                  </Badge>
                  <Badge className={`${statusColors[voucher.status]} border`}>
                    {statusNames[voucher.status]}
                  </Badge>
                  {voucher.tag && (
                    <Badge variant="outline" className="gap-1">
                      <Tag className="w-3 h-3" />
                      {voucher.tag}
                    </Badge>
                  )}
                  {isExpiringSoon && (
                    <Badge variant="destructive">פוקע בקרוב!</Badge>
                  )}
                </div>
              </div>
              <div className="text-left">
                <p className="text-2xl font-bold text-sky-600">
                  {displayValue}
                </p>
                <p className="text-sm text-gray-500 flex items-center gap-1 mt-1">
                  <Calendar className="w-4 h-4" />
                  {format(new Date(voucher.expiry_date), "d MMM yyyy", { locale: he })}
                </p>
              </div>
              <div className="flex gap-2">
                {voucher.link && (
                  <a href={voucher.link} target="_blank" rel="noopener noreferrer">
                    <Button size="icon" variant="outline" className="hover:bg-purple-50">
                      <ExternalLink className="w-4 h-4" />
                    </Button>
                  </a>
                )}
                {canEdit && (
                  <Link to={createPageUrl(`VoucherDetails?id=${voucher.id}`)}>
                    <Button size="icon" variant="outline" className="hover:bg-sky-50">
                      <Eye className="w-4 h-4" />
                    </Button>
                  </Link>
                )}
                {onDelete && (
                  <Button
                    size="icon"
                    variant="outline"
                    className="hover:bg-red-50 text-red-600"
                    onClick={onDelete}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Dialog open={showImageDialog} onOpenChange={setShowImageDialog}>
          <DialogContent className="max-w-4xl max-h-[90vh] p-0">
            <DialogHeader className="p-4 pb-0">
              <DialogTitle>{voucher.name}</DialogTitle>
            </DialogHeader>
            <div className="relative w-full h-full overflow-auto p-4 pt-0">
              <img
                src={voucher.brand_logo_url || voucher.image_url}
                alt={voucher.name}
                className="w-full h-auto rounded-lg"
              />
            </div>
          </DialogContent>
        </Dialog>
      </>
    );
  }

  return (
    <>
      <Card className="border-none shadow-md hover:shadow-xl transition-all overflow-hidden group">
        {(voucher.brand_logo_url || voucher.image_url) && (
          <div 
            className="relative h-48 overflow-hidden bg-gradient-to-br from-sky-100 to-teal-100 cursor-pointer"
            onClick={() => setShowImageDialog(true)}
          >
            <img
              src={voucher.brand_logo_url || voucher.image_url}
              alt={voucher.name}
              className={`w-full h-full ${voucher.brand_logo_url ? 'object-contain p-8 bg-white' : 'object-cover'} group-hover:scale-110 transition-transform duration-300`}
            />
            {isExpiringSoon && (
              <Badge variant="destructive" className="absolute top-3 left-3">
                פוקע בקרוב!
              </Badge>
            )}
          </div>
        )}
        <CardContent className="p-5">
          <div className="flex items-start justify-between mb-3">
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-lg text-gray-800 truncate">{voucher.name}</h3>
              <div className="flex flex-wrap gap-2 mt-2">
                <Badge className={`${categoryColors[voucher.category]} border text-xs`}>
                  {categoryNames[voucher.category]}
                </Badge>
                {voucher.tag && (
                  <Badge variant="outline" className="gap-1 text-xs">
                    <Tag className="w-3 h-3" />
                    {voucher.tag}
                  </Badge>
                )}
              </div>
            </div>
            <Badge className={`${statusColors[voucher.status]} border text-xs`}>
              {statusNames[voucher.status]}
            </Badge>
          </div>

          <div className="space-y-2 mb-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">שווי:</span>
              <span className="text-2xl font-bold text-sky-600">
                {displayValue}
              </span>
            </div>
            
            {voucher.is_partial && voucher.used_amount > 0 && voucher.value_numeric && (
              <div className="bg-yellow-50 rounded-lg p-2 border border-yellow-200">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-600">נוצל:</span>
                  <span className="font-medium text-yellow-700">₪{(voucher.used_amount || 0).toLocaleString()}</span>
                </div>
                <div className="w-full bg-yellow-200 rounded-full h-1.5 mt-1">
                  <div
                    className="bg-yellow-500 h-1.5 rounded-full transition-all"
                    style={{ width: `${(voucher.used_amount / voucher.value_numeric) * 100}%` }}
                  />
                </div>
              </div>
            )}

            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600 flex items-center gap-1">
                <Calendar className="w-4 h-4" />
                תוקף:
              </span>
              <span className={`font-medium ${isExpiringSoon ? 'text-red-600' : 'text-gray-800'}`}>
                {format(new Date(voucher.expiry_date), "d MMMM yyyy", { locale: he })}
              </span>
            </div>
          </div>

          <div className="flex gap-2">
            {voucher.link && (
              <a href={voucher.link} target="_blank" rel="noopener noreferrer" className="flex-1">
                <Button variant="outline" className="w-full hover:bg-purple-50" size="sm">
                  <ExternalLink className="w-4 h-4 ml-2" />
                  פתח קישור
                </Button>
              </a>
            )}
            {canEdit && (
              <Link to={createPageUrl(`VoucherDetails?id=${voucher.id}`)} className="flex-1">
                <Button variant="outline" className="w-full hover:bg-sky-50" size="sm">
                  <Eye className="w-4 h-4 ml-2" />
                  צפה
                </Button>
              </Link>
            )}
            {onDelete && (
              <Button
                variant="outline"
                size="sm"
                className="hover:bg-red-50 text-red-600"
                onClick={onDelete}
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Dialog open={showImageDialog} onOpenChange={setShowImageDialog}>
        <DialogContent className="max-w-4xl max-h-[90vh] p-0">
          <DialogHeader className="p-4 pb-0">
            <DialogTitle>{voucher.name}</DialogTitle>
          </DialogHeader>
          <div className="relative w-full h-full overflow-auto p-4 pt-0">
            <img
              src={voucher.brand_logo_url || voucher.image_url}
              alt={voucher.name}
              className="w-full h-auto rounded-lg"
            />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}