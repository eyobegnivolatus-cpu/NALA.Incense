import React, { useEffect, useRef, useState } from 'react';
import { Lock, X } from 'lucide-react';

interface AdminGateModalProps {
  open: boolean;
  onClose: () => void;
  onUnlock: () => void;
}

const ADMIN_PASSCODE = 'nala2026';

export function AdminGateModal({ open, onClose, onUnlock }: AdminGateModalProps) {
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setPasscode('');
      setError(false);
      window.setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [open]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (passcode.trim() === ADMIN_PASSCODE) {
      setError(false);
      onUnlock();
    } else {
      setError(true);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-gate-title"
    >
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#040812]/85 backdrop-blur-md"
      />
      <form
        onSubmit={handleSubmit}
        className="relative z-10 w-full max-w-md space-y-5 border border-white/20 bg-[#070E20]/95 p-6 shadow-2xl sm:p-8"
      >
        <div className="flex items-start justify-between border-b border-white/15 pb-4">
          <div>
            <span className="flex items-center gap-1.5 text-[10px] tracking-[0.22em] text-[#DFC58B]">
              <Lock className="h-3 w-3" />
              <span>RESTRICTED CONSOLE</span>
            </span>
            <h2
              id="admin-gate-title"
              className="font-display mt-1 text-3xl text-[#F5F0E6]"
            >
              Admin Access
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close admin access dialog"
            className="flex h-8 w-8 items-center justify-center border border-white/15 text-slate-300 transition-colors hover:border-white hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="admin-passcode-input"
            className="block text-[11px] tracking-[0.18em] text-slate-300"
          >
            Passcode
          </label>
          <input
            ref={inputRef}
            id="admin-passcode-input"
            type="password"
            autoComplete="current-password"
            value={passcode}
            onChange={(e) => {
              setPasscode(e.target.value);
              if (error) setError(false);
            }}
            placeholder="Enter passcode"
            className="h-11 w-full border border-white/20 bg-[#050B18] px-3.5 text-sm text-white placeholder-slate-500 focus:border-[#DFC58B] focus:outline-none"
          />
          {error && (
            <p className="text-xs text-rose-300">Invalid passcode. Please try again.</p>
          )}
        </div>

        <div className="flex gap-2.5 pt-1">
          <button
            type="submit"
            className="h-11 flex-1 bg-[#F5F0E6] text-xs font-semibold tracking-[0.16em] text-[#050B18] transition-colors hover:bg-[#DFC58B]"
          >
            UNLOCK
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-11 border border-white/20 px-5 text-xs tracking-[0.14em] text-slate-200 transition-colors hover:border-white hover:text-white"
          >
            CANCEL
          </button>
        </div>
      </form>
    </div>
  );
}
