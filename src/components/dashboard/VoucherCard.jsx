import React, { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Eye, Trash2, Calendar, Tag, ExternalLink, Pencil, UtensilsCrossed, Pill, PartyPopper, Fuel, Gift, Shirt, Palmtree, Banknote, Tag as TagIcon } from "lucide-react";
import { format, differenceInDays } from "date-fns";
import { he } from "date-fns/locale";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle } from
"@/components/ui/dialog";

const categoryConfig = {
  food_drink: { name: "מזון ומשקאות", icon: UtensilsCrossed, gradient: "from-green-500 to-emerald-600", color: "text-green-600", bgColor: "bg-green-50" },
  pharmacy: { name: "פארם", icon: Pill, gradient: "from-blue-500 to-cyan-600", color: "text-blue-600", bgColor: "bg-blue-50" },
  entertainment: { name: "בילויים", icon: PartyPopper, gradient: "from-purple-500 to-pink-600", color: "text-purple-600", bgColor: "bg-purple-50" },
  fuel: { name: "דלק", icon: Fuel, gradient: "from-orange-500 to-red-600", color: "text-orange-600", bgColor: "bg-orange-50" },
  gifts: { name: "מתנות", icon: Gift, gradient: "from-pink-500 to-rose-600", color: "text-pink-600", bgColor: "bg-pink-50" },
  clothing: { name: "ביגוד", icon: Shirt, gradient: "from-indigo-500 to-blue-600", color: "text-indigo-600", bgColor: "bg-indigo-50" },
  attractions: { name: "אטרקציות", icon: Palmtree, gradient: "from-yellow-500 to-amber-600", color: "text-yellow-600", bgColor: "bg-yellow-50" },
  cash_voucher: { name: "שובר כספי", icon: Banknote, gradient: "from-emerald-500 to-teal-600", color: "text-emerald-600", bgColor: "bg-emerald-50" },
  other: { name: "אחר", icon: TagIcon, gradient: "from-gray-500 to-slate-600", color: "text-gray-600", bgColor: "bg-gray-50" }
};

const statusNames = {
  unused: "לא נוצל",
  partially_used: "נוצל חלקית",
  fully_used: "נוצל במלואו",
  expired: "פג תוקף"
};

const statusColors = {
  unused: "bg-emerald-100 text-emerald-700 border-emerald-300",
  partially_used: "bg-amber-100 text-amber-700 border-amber-300",
  fully_used: "bg-gray-100 text-gray-700 border-gray-300",
  expired: "bg-red-100 text-red-700 border-red-300"
};

export default function VoucherCard({ voucher, viewMode, onDelete, canEdit = true }) {
  const [showImageDialog, setShowImageDialog] = useState(false);
  const daysUntilExpiry = differenceInDays(new Date(voucher.expiry_date), new Date());
  const isExpiringSoon = daysUntilExpiry >= 0 && daysUntilExpiry <= 7;

  const displayValue = voucher.value || (
  voucher.value_numeric !== null && voucher.value_numeric !== undefined ?
  `₪${voucher.value_numeric.toLocaleString()}` :
  "לא צוין");


  const categoryInfo = categoryConfig[voucher.category] || categoryConfig.other;
  const CategoryIcon = categoryInfo.icon;

  if (viewMode === "list") {
    return (
      <>
        <Card className="border-none shadow-lg hover:shadow-xl transition-all duration-300 bg-white overflow-hidden">
          <CardContent className="p-4">
            {/* Desktop Layout */}
            <div className="hidden md:flex items-center gap-4">
              {voucher.image_url ?
              <img
                src={voucher.image_url}
                alt={voucher.name}
                className="w-16 h-16 rounded-xl object-cover cursor-pointer hover:opacity-80 transition-opacity flex-shrink-0"
                onClick={() => setShowImageDialog(true)} /> :


              <div
                className={`w-16 h-16 rounded-xl bg-gradient-to-br ${categoryInfo.gradient} flex items-center justify-center cursor-pointer hover:scale-105 transition-transform flex-shrink-0`}
                onClick={() => setShowImageDialog(true)}>

                  <CategoryIcon className="w-8 h-8 text-white" />
                </div>
              }
              
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-base text-gray-800 truncate">{voucher.name}</h3>
                <div className="flex flex-wrap items-center gap-2 mt-1">
                  <Badge className={`${statusColors[voucher.status]} border text-xs`}>
                    {statusNames[voucher.status]}
                  </Badge>
                  {voucher.tag &&
                  <Badge variant="outline" className="gap-1 text-xs">
                      <Tag className="w-3 h-3" />
                      {voucher.tag}
                    </Badge>
                  }
                  {isExpiringSoon &&
                  <Badge className="bg-red-100 text-red-700 border-red-300 text-xs">פג בקרוב</Badge>
                  }
                </div>
              </div>
              <div className="text-left flex-shrink-0">
                <p className="text-lg font-bold bg-gradient-to-r from-violet-600 to-purple-600 bg-clip-text text-transparent">
                  {displayValue}
                </p>
                <p className="text-gray-500 text-xs flex items-center gap-1 mt-1">
                  <Calendar className="w-3 h-3" />
                  {format(new Date(voucher.expiry_date), "d MMM yyyy", { locale: he })}
                </p>
              </div>
              <div className="flex gap-2 flex-shrink-0">
                {voucher.link &&
                <a href={voucher.link} target="_blank" rel="noopener noreferrer">
                    <Button size="icon" variant="outline" className="hover:bg-purple-50 border-2 h-9 w-9">
                      <ExternalLink className="w-4 h-4" />
                    </Button>
                  </a>
                }
                {canEdit &&
                <>
                    <Link to={createPageUrl(`VoucherDetails?id=${voucher.id}`)}>
                      <Button size="icon" variant="outline" className="hover:bg-violet-50 border-2 h-9 w-9">
                        <Eye className="w-4 h-4" />
                      </Button>
                    </Link>
                    <Link to={createPageUrl(`VoucherDetails?id=${voucher.id}`)}>
                      <Button size="icon" variant="outline" className="hover:bg-blue-50 border-2 text-blue-600 h-9 w-9">
                        <Pencil className="w-4 h-4" />
                      </Button>
                    </Link>
                  </>
                }
                {onDelete &&
                <Button
                  size="icon"
                  variant="outline"
                  className="hover:bg-red-50 text-red-600 border-2 h-9 w-9"
                  onClick={onDelete}>

                    <Trash2 className="w-4 h-4" />
                  </Button>
                }
              </div>
            </div>

            {/* Mobile Layout */}
            <div className="md:hidden">
              <div className="flex items-start gap-3">
                {voucher.image_url ?
                <img
                  src={voucher.image_url}
                  alt={voucher.name}
                  className="w-14 h-14 rounded-xl object-cover cursor-pointer flex-shrink-0"
                  onClick={() => setShowImageDialog(true)} /> :


                <div
                  className={`w-14 h-14 rounded-xl bg-gradient-to-br ${categoryInfo.gradient} flex items-center justify-center flex-shrink-0`}
                  onClick={() => setShowImageDialog(true)}>

                    <CategoryIcon className="w-7 h-7 text-white" />
                  </div>
                }
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold text-base text-gray-800 leading-tight truncate" title={voucher.name}>
                      {voucher.name?.length > 12 ? voucher.name.slice(0, 12) + '...' : voucher.name}
                    </h3>
                    <p className="text-base font-bold bg-gradient-to-r from-violet-600 to-purple-600 bg-clip-text text-transparent flex-shrink-0" title={displayValue}>
                      {displayValue?.length > 12 ? displayValue.slice(0, 12) + '...' : displayValue}
                    </p>
                  </div>
                  
                  <div className="flex flex-wrap items-center gap-1.5 mt-2">
                    <Badge className={`${statusColors[voucher.status]} border text-xs px-2 py-0.5`}>
                      {statusNames[voucher.status]}
                    </Badge>
                    {isExpiringSoon &&
                    <Badge className="bg-red-100 text-red-700 border-red-300 text-xs px-2 py-0.5">פג בקרוב</Badge>
                    }
                    <span className="text-gray-500 text-xs flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {format(new Date(voucher.expiry_date), "d MMM", { locale: he })}
                    </span>
                  </div>
                </div>
              </div>
              
              {/* Mobile Action Buttons - Always visible with compact layout */}
              <div className="grid grid-cols-4 gap-1 mt-3 pt-3 border-t border-gray-100">
                {canEdit && (
                  <>
                    <Link to={createPageUrl(`VoucherDetails?id=${voucher.id}`)}>
                      <Button variant="outline" size="sm" className="w-full hover:bg-violet-50 border text-xs h-7 px-1">
                        <Eye className="w-3 h-3" />
                      </Button>
                    </Link>
                    <Link to={createPageUrl(`VoucherDetails?id=${voucher.id}`)}>
                      <Button variant="outline" size="sm" className="w-full hover:bg-blue-50 border text-blue-600 text-xs h-7 px-1">
                        <Pencil className="w-3 h-3" />
                      </Button>
                    </Link>
                  </>
                )}
                {!canEdit && (
                  <Link to={createPageUrl(`VoucherDetails?id=${voucher.id}`)} className="col-span-2">
                    <Button variant="outline" size="sm" className="w-full hover:bg-violet-50 border text-xs h-7 px-1">
                      <Eye className="w-3 h-3 ml-1" />
                      צפה
                    </Button>
                  </Link>
                )}
                {voucher.link ? (
                  <a href={voucher.link} target="_blank" rel="noopener noreferrer">
                    <Button variant="outline" size="sm" className="w-full hover:bg-purple-50 border text-xs h-7 px-1">
                      <ExternalLink className="w-3 h-3" />
                    </Button>
                  </a>
                ) : (
                  <div></div>
                )}
                {onDelete ? (
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full hover:bg-red-50 text-red-600 border text-xs h-7 px-1"
                    onClick={(e) => { e.stopPropagation(); onDelete(); }}>
                    <Trash2 className="w-3 h-3" />
                  </Button>
                ) : (
                  <div></div>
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
              {voucher.image_url ?
              <img src={voucher.image_url} alt={voucher.name} className="w-full h-auto rounded-lg" /> :

              <div className={`w-full h-64 rounded-xl bg-gradient-to-br ${categoryInfo.gradient} flex items-center justify-center`}>
                  <CategoryIcon className="w-32 h-32 text-white" />
                </div>
              }
            </div>
          </DialogContent>
        </Dialog>
      </>);

  }

  return (
    <>
      <Card className="border-none shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden group bg-white">
        <div className="relative h-48 overflow-hidden">
          {voucher.image_url ?
          <img
            src={voucher.image_url}
            alt={voucher.name}
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500 cursor-pointer"
            onClick={() => setShowImageDialog(true)} /> :


          <div
            className={`w-full h-full bg-gradient-to-br ${categoryInfo.gradient} flex items-center justify-center cursor-pointer group-hover:scale-105 transition-transform duration-300`}
            onClick={() => setShowImageDialog(true)}>

              <CategoryIcon className="w-20 h-20 text-white opacity-90" />
            </div>
          }
          {isExpiringSoon &&
          <Badge className="absolute top-3 left-3 bg-red-100 text-red-700 border-red-300">
              פג בקרוב
            </Badge>
          }
        </div>
        
        <CardContent className="p-5">
          <div className="flex items-start justify-between mb-3 flex-wrap gap-2">
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-lg text-gray-800 truncate">{voucher.name}</h3>
              <div className="flex flex-wrap gap-2 mt-2">
                <Badge className={`${categoryInfo.bgColor} ${categoryInfo.color} border-2`}>
                  <CategoryIcon className="w-3 h-3 ml-1" />
                  {categoryInfo.name}
                </Badge>
                {voucher.tag &&
                <Badge variant="outline" className="gap-1">
                    <Tag className="w-3 h-3" />
                    {voucher.tag}
                  </Badge>
                }
              </div>
            </div>
            <Badge className={`${statusColors[voucher.status]} border-2 text-xs flex-shrink-0`}>
              {statusNames[voucher.status]}
            </Badge>
          </div>

          <div className="space-y-2 mb-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">שווי:</span>
              <span className="text-2xl font-bold bg-gradient-to-r from-violet-600 to-purple-600 bg-clip-text text-transparent">
                {displayValue}
              </span>
            </div>
            
            {voucher.is_partial && voucher.used_amount > 0 && voucher.value_numeric !== null && voucher.value_numeric !== undefined &&
            <div className="bg-amber-50 rounded-lg p-2 border border-amber-200">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-600">נוצל:</span>
                  <span className="font-medium text-amber-700">₪{(voucher.used_amount || 0).toLocaleString()}</span>
                </div>
                <div className="w-full bg-amber-200 rounded-full h-1.5 mt-1">
                  <div
                  className="bg-gradient-to-r from-amber-500 to-orange-500 h-1.5 rounded-full transition-all"
                  style={{ width: `${voucher.used_amount / voucher.value_numeric * 100}%` }} />

                </div>
              </div>
            }

            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600 flex items-center gap-1">
                <Calendar className="w-4 h-4" />
                תוקף:
              </span>
              <span className={`font-medium ${isExpiringSoon ? 'text-red-600' : 'text-gray-800'}`}>
                {format(new Date(voucher.expiry_date), "d MMM yyyy", { locale: he })}
              </span>
            </div>
          </div>

          <div className="flex gap-2">
            {voucher.link &&
            <a href={voucher.link} target="_blank" rel="noopener noreferrer" className="flex-1">
                <Button variant="outline" className="bg-background px-2 text-xs font-medium rounded-md inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 border-input shadow-sm hover:text-accent-foreground h-8 w-full hover:bg-purple-50 border-2" size="sm">
                  <ExternalLink className="w-4 h-4 ml-2" />
                  קישור
                </Button>
              </a>
            }
            {canEdit &&
            <>
                <Link to={createPageUrl(`VoucherDetails?id=${voucher.id}`)} className="flex-1">
                  <Button variant="outline" className="bg-background px-2 text-xs font-medium rounded-md inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 border-input shadow-sm hover:text-accent-foreground h-8 w-full hover:bg-violet-50 border-2" size="sm">
                    <Eye className="w-4 h-4 ml-2" />
                    צפה
                  </Button>
                </Link>
                <Link to={createPageUrl(`VoucherDetails?id=${voucher.id}`)} className="flex-1">
                  <Button variant="outline" className="bg-background text-blue-600 px-2 text-xs font-medium rounded-md inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 border-input shadow-sm hover:text-accent-foreground h-8 w-full hover:bg-blue-50 border-2" size="sm">
                    <Pencil className="w-4 h-4 ml-2" />
                    ערוך
                  </Button>
                </Link>
              </>
            }
            {onDelete &&
            <Button
              variant="outline"
              size="sm"
              className="hover:bg-red-50 text-red-600 border-2"
              onClick={onDelete}>

                <Trash2 className="w-4 h-4" />
              </Button>
            }
          </div>
        </CardContent>
      </Card>

      <Dialog open={showImageDialog} onOpenChange={setShowImageDialog}>
        <DialogContent className="max-w-4xl max-h-[90vh] p-0">
          <DialogHeader className="p-4 pb-0">
            <DialogTitle>{voucher.name}</DialogTitle>
          </DialogHeader>
          <div className="relative w-full h-full overflow-auto p-4 pt-0">
            {voucher.image_url ?
            <img src={voucher.image_url} alt={voucher.name} className="w-full h-auto rounded-lg" /> :

            <div className={`w-full h-96 rounded-xl bg-gradient-to-br ${categoryInfo.gradient} flex items-center justify-center`}>
                <CategoryIcon className="w-32 h-32 text-white" />
              </div>
            }
          </div>
        </DialogContent>
      </Dialog>
    </>);

}