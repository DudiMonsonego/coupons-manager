import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Lock, Shield } from "lucide-react";

export default function PinDialog({ open, onVerify, onCancel, mode = "verify" }) {
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");

    if (mode === "setup") {
      if (pin.length !== 4) {
        setError("הקוד חייב להכיל 4 ספרות");
        return;
      }
      if (pin !== confirmPin) {
        setError("הקודים אינם תואמים");
        return;
      }
    }

    onVerify(pin);
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onCancel()}>
      <DialogContent className="max-w-md" dir="rtl">
        <DialogHeader>
          <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-full flex items-center justify-center mx-auto mb-4">
            {mode === "setup" ? (
              <Shield className="w-8 h-8 text-white" />
            ) : (
              <Lock className="w-8 h-8 text-white" />
            )}
          </div>
          <DialogTitle className="text-2xl text-center">
            {mode === "setup" ? "הגדר קוד PIN" : "הזן קוד PIN"}
          </DialogTitle>
          <DialogDescription className="text-center">
            {mode === "setup" 
              ? "צור קוד בן 4 ספרות לאבטחת החשבון שלך"
              : "הזן את קוד ה-PIN שלך כדי להמשיך"}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
              placeholder="הזן 4 ספרות"
              className="text-center text-2xl tracking-widest h-14 text-right"
              autoFocus
              dir="ltr"
            />
          </div>

          {mode === "setup" && (
            <div className="space-y-2">
              <Input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
                placeholder="אשר את הקוד"
                className="text-center text-2xl tracking-widest h-14 text-right"
                dir="ltr"
              />
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-center">
              <p className="text-red-800 text-sm">{error}</p>
            </div>
          )}

          <div className="flex gap-2">
            <Button
              type="submit"
              disabled={pin.length !== 4 || (mode === "setup" && confirmPin.length !== 4)}
              className="flex-1 bg-gradient-to-r from-indigo-500 to-purple-500"
              size="lg"
            >
              {mode === "setup" ? "שמור קוד" : "אמת"}
            </Button>
            {mode === "verify" && (
              <Button
                type="button"
                variant="outline"
                onClick={onCancel}
                size="lg"
              >
                ביטול
              </Button>
            )}
          </div>

          {mode === "setup" && (
            <p className="text-xs text-gray-500 text-center">
              זכור את הקוד! לא ניתן לשחזר אותו אם תשכח
            </p>
          )}
        </form>
      </DialogContent>
    </Dialog>
  );
}