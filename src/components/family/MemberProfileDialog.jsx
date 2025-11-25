import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { User as UserIcon, Mail, Crown, Calendar } from "lucide-react";
import { format } from "date-fns";
import { he } from "date-fns/locale";

const getRoleBadgeClass = (role) => {
  switch (role) {
    case 'owner': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    case 'admin': return 'bg-blue-100 text-blue-800 border-blue-200';
    case 'editor': return 'bg-green-100 text-green-800 border-green-200';
    case 'viewer': return 'bg-gray-100 text-gray-800 border-gray-200';
    default: return 'bg-gray-100 text-gray-800 border-gray-200';
  }
};

const getRoleLabel = (role) => {
  switch (role) {
    case 'owner': return 'בעלים';
    case 'admin': return 'מנהל';
    case 'editor': return 'עורך';
    case 'viewer': return 'צופה';
    default: return 'חבר';
  }
};

export default function MemberProfileDialog({ member, open, onClose }) {
  if (!member) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-right">פרופיל חבר משפחה</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4 text-right">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-gradient-to-br from-sky-400 to-teal-500 rounded-full flex items-center justify-center flex-shrink-0">
              <UserIcon className="w-8 h-8 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-xl font-bold text-gray-800 truncate">
                {member.custom_name || member.full_name || 'משתמש ללא שם'}
              </h3>
              <Badge className={`${getRoleBadgeClass(member.family_role)} mt-1`}>
                {member.family_role === 'owner' && <Crown className="w-3 h-3 ml-1" />}
                {getRoleLabel(member.family_role)}
              </Badge>
            </div>
          </div>

          <div className="space-y-3 bg-gray-50 rounded-xl p-4">
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-gray-500" />
              <span className="text-sm text-gray-600">אימייל:</span>
              <span className="text-sm font-medium text-gray-800 truncate" dir="ltr">
                {member.email}
              </span>
            </div>
            
            {member.created_date && (
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-gray-500" />
                <span className="text-sm text-gray-600">הצטרף:</span>
                <span className="text-sm font-medium text-gray-800">
                  {format(new Date(member.created_date), "d MMMM yyyy", { locale: he })}
                </span>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}