import React from 'react';
import { Minus, Plus, Trash2, X } from 'lucide-react';
import { NALA_SETTINGS, NalaSettings } from '../data/nalaCatalog';

export interface BagItem {
  key: string;
  productId: string;
  name: string;
  arabic: string;
  variantLabel: string;
  unitPrice: number;
  quantity: number;
}

interface BagDrawerProps {
  open: boolean;
  items: BagItem[];
  settings?: NalaSettings;
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemove: (key: string) => void;
}

export function BagDrawer({
  open,
  items,
  settings = NALA_SETTINGS,
  onClose,
  onUpdateQty,
  onRemove,
}: BagDrawerProps) {
  if (!open) return null;

  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

  const buildOrderMessage = () => {
    const lines = items.map(
      (i) => `- ${i.name} (${i.variantLabel}) x${i.quantity} = ${(i.unitPrice * i.quantity).toLocaleString()} ETB`,
    );
    return encodeURIComponent(
      `Hello NALA | نالا,\nI would like to order:\n${lines.join('\n')}\nTotal: ${subtotal.toLocaleString()} ETB`,
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-l border-white/15 bg-[#060D1E] text-[#F5F0E6]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/15 px-6 py-5">
          <div>
            <p className="text-[11px] tracking-[0.18em] text-[#DFC58B]">Addis Ababa Apothecary</p>
            <h2 className="font-display text-3xl font-medium">Your Bag</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close bag"
            className="flex h-9 w-9 items-center justify-center border border-white/20 text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <p className="font-display text-2xl text-[#F5F0E6]">Your bag is empty</p>
              <p className="mt-2 max-w-xs text-xs leading-relaxed text-slate-400">
                Add IGNEUS Eau de Mist, Ma&apos;amoul Dossari, or Scented Mastic Gems to prepare your
                order.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/12">
              {items.map((item) => (
                <div key={item.key} className="flex flex-col gap-3 py-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="font-display text-xl leading-tight text-[#F5F0E6]">
                        {item.name}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        <span className="font-arabic text-sm text-[#DFC58B]">{item.arabic}</span>
                        <span className="mx-2 text-white/25">·</span>
                        <span>{item.variantLabel}</span>
                      </p>
                    </div>
                    <p className="shrink-0 text-sm font-medium text-[#F5F0E6] tabular-nums">
                      {(item.unitPrice * item.quantity).toLocaleString()} ETB
                    </p>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center border border-white/20">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.key, -1)}
                        aria-label={`Decrease quantity of ${item.name}`}
                        className="flex h-8 w-8 items-center justify-center text-slate-300 hover:bg-white/10 hover:text-white"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-8 text-center text-xs tabular-nums">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.key, 1)}
                        aria-label={`Increase quantity of ${item.name}`}
                        className="flex h-8 w-8 items-center justify-center text-slate-300 hover:bg-white/10 hover:text-white"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemove(item.key)}
                      aria-label={`Remove ${item.name}`}
                      className="flex items-center gap-1.5 text-[11px] text-slate-400 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-3 border-t border-white/15 bg-[#050B18] px-6 py-5">
          <div className="flex items-baseline justify-between">
            <span className="text-xs tracking-[0.12em] text-slate-400">Subtotal</span>
            <span className="font-display text-2xl font-medium text-[#F5F0E6] tabular-nums">
              {subtotal.toLocaleString()} ETB
            </span>
          </div>

          <a
            href={`https://wa.me/${settings.whatsapp}?text=${buildOrderMessage()}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-disabled={items.length === 0}
            className={`flex h-11 w-full items-center justify-center text-xs font-semibold tracking-[0.14em] transition-colors ${
              items.length === 0
                ? 'pointer-events-none bg-white/20 text-white/50'
                : 'bg-[#F5F0E6] text-[#050B18] hover:bg-[#DFC58B]'
            }`}
          >
            Order via WhatsApp
          </a>

          <div className="grid grid-cols-2 gap-2">
            <a
              href={`tel:${settings.phone}`}
              className="flex h-10 items-center justify-center border border-white/20 text-[11px] font-medium text-slate-200 transition-colors hover:bg-white/10"
            >
              Call Store
            </a>
            <a
              href={`https://www.instagram.com/${settings.instagram}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-10 items-center justify-center border border-white/20 text-[11px] font-medium text-slate-200 transition-colors hover:bg-white/10"
            >
              Instagram DM
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
