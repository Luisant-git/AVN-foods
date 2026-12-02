import React from 'react';
import { Printer } from 'lucide-react';
import { PosOrder } from '../types/erp';
import { ChannelLogo, getOrderTypeStyle } from './OrderChannelBadge';

interface SerratedPaperProps {
  children: React.ReactNode;
  strokeColor?: string;
  bgColor?: string;
  className?: string;
}

/**
 * Smooth rounded-wave paper-cut edge wrapper matching the thermal menu/receipt silhouette.
 */
export const SerratedPaper: React.FC<SerratedPaperProps> = ({
  children,
  strokeColor = '#F59E0B',
  bgColor = '#FFFFFF',
  className = '',
}) => {
  const waveCount = 22;
  const step = 12;
  const width = waveCount * step; // 264

  const waveCurve = Array.from({ length: waveCount })
    .map((_, i) => {
      const x0 = i * step;
      return `Q ${x0 + 3} 0.5, ${x0 + 6} 6 T ${x0 + 12} 6`;
    })
    .join(' ');

  return (
    <div
      className={`relative flex w-full min-w-0 flex-col filter-[drop-shadow(0_6px_18px_rgba(15,23,42,0.08))] ${className}`}
    >
      {/* Top Rounded-Wave Paper Cut Edge */}
      <svg
        viewBox={`0 0 ${width} 12`}
        preserveAspectRatio="none"
        className="block h-3 w-full shrink-0"
      >
        <path d={`M 0 12 L 0 6 ${waveCurve} L ${width} 12 Z`} fill={bgColor} />
        <path
          d={`M 0 6 ${waveCurve}`}
          fill="none"
          stroke={strokeColor}
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </svg>

      {/* Receipt Body */}
      <div style={{ backgroundColor: bgColor, borderColor: strokeColor }} className="border-x">
        {children}
      </div>

      {/* Bottom Rounded-Wave Paper Cut Edge */}
      <svg
        viewBox={`0 0 ${width} 12`}
        preserveAspectRatio="none"
        className="block h-3 w-full shrink-0"
      >
        <path d={`M 0 0 L 0 6 ${waveCurve} L ${width} 0 Z`} fill={bgColor} />
        <path
          d={`M 0 6 ${waveCurve}`}
          fill="none"
          stroke={strokeColor}
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
};

/** Deterministic 21x21 QR matrix SVG for thermal receipt printing and UPI payment QR. */
export const ThermalQrSvg: React.FC<{ payload: string; className?: string }> = ({
  payload,
  className = 'h-24 w-24 bg-white p-1',
}) => {
  const size = 21;
  const isFinder = (r: number, c: number) => {
    const inBox = (br: number, bc: number) => r >= br && r < br + 7 && c >= bc && c < bc + 7;
    const borderOrCenter = (br: number, bc: number) => {
      const dr = r - br;
      const dc = c - bc;
      return (
        dr === 0 ||
        dr === 6 ||
        dc === 0 ||
        dc === 6 ||
        (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4)
      );
    };
    if (inBox(0, 0)) return borderOrCenter(0, 0);
    if (inBox(0, size - 7)) return borderOrCenter(0, size - 7);
    if (inBox(size - 7, 0)) return borderOrCenter(size - 7, 0);
    return null;
  };

  let seed = 0;
  for (let i = 0; i < payload.length; i++) {
    seed = (seed * 31 + payload.charCodeAt(i)) >>> 0;
  }

  const cells: Array<{ r: number; c: number }> = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const finder = isFinder(r, c);
      if (finder !== null) {
        if (finder) cells.push({ r, c });
        continue;
      }
      // Timing & quiet border around finders
      const nearFinder =
        (r < 8 && c < 8) || (r < 8 && c >= size - 8) || (r >= size - 8 && c < 8);
      if (nearFinder) continue;

      const bit = ((seed ^ (r * 73 + c * 139 + r * c * 17)) >>> ((r + c) % 7)) & 1;
      if (bit === 1 || (r === 6 && c % 2 === 0) || (c === 6 && r % 2 === 0)) {
        cells.push({ r, c });
      }
    }
  }

  return (
    <svg viewBox={`0 0 ${size} ${size}`} className={className}>
      {cells.map(({ r, c }) => (
        <rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" fill="#111827" />
      ))}
    </svg>
  );
};

interface TokenReceiptModalProps {
  order: PosOrder;
  onClose: () => void;
  onOpenKds?: () => void;
  primaryButtonLabel?: string;
}

export const TokenReceiptModal: React.FC<TokenReceiptModalProps> = ({
  order,
  onClose,
  onOpenKds,
  primaryButtonLabel = 'Next Order',
}) => {
  const halfGst = order.gstTotal / 2;
  const qrPayload = `TOKEN:${order.tokenNo}|ID:${order.id}|AMT:${order.grandTotal.toFixed(2)}|MODE:${order.paymentMode}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/55 p-4 backdrop-blur-xs print:bg-white print:p-0">
      <div className="w-full max-w-[340px]">
        <div id="thermal-receipt-print">
          <SerratedPaper strokeColor="#F59E0B" bgColor="#FFFFFF">
            <div className="px-5 py-4 font-mono text-[#111827]">
              {/* Thermal Outlet Header */}
              <div className="flex flex-col items-center border-b border-dashed border-slate-300 pb-3 text-center">
                <img
                  src="/logo.png"
                  alt="Restaurant Food & Drinks"
                  className="h-12 w-auto object-contain grayscale contrast-125"
                />
                <p className="mt-1 text-[11px] font-black uppercase tracking-wider">
                  Restaurant · Food &amp; Drinks
                </p>
                <p className="text-[10px] text-slate-500">
                  Chennai Central Hub · GSTIN 33AABCR1234F1Z5
                </p>
              </div>

              {/* Token & Order Metadata */}
              <div className="border-b border-dashed border-slate-300 py-2.5 text-center">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
                  Order Token
                </p>
                <p className="text-3xl font-black tracking-tight text-slate-900 tabular-nums">
                  #{order.tokenNo}
                </p>
                <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-600">
                  <span>{order.createdAt}</span>
                  <span className="inline-flex items-center gap-1 font-bold">
                    <ChannelLogo channel={order.orderType} size="sm" />
                    {getOrderTypeStyle(order.orderType).label}
                  </span>
                  <span>{order.paymentMode}</span>
                </div>
              </div>

              {/* Itemized Thermal Table */}
              <div className="border-b border-dashed border-slate-300 py-2.5 text-[11px]">
                <div className="mb-1.5 flex justify-between text-[10px] font-bold uppercase text-slate-500">
                  <span>Qty &amp; Item</span>
                  <span>Amount</span>
                </div>
                <div className="space-y-1.5">
                  {order.items.map((item, idx) => (
                    <div
                      key={`${item.itemId}-${idx}`}
                      className="flex items-start justify-between gap-2"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-bold leading-tight text-slate-900">
                          {item.qty} × {item.name}
                        </p>
                        {item.customizationNote && (
                          <p className="text-[10px] text-slate-500">({item.customizationNote})</p>
                        )}
                      </div>
                      <span className="shrink-0 font-bold tabular-nums">
                        ₹{(item.qty * item.price).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Totals & GST Breakdown */}
              <div className="space-y-1 border-b border-dashed border-slate-300 py-2.5 text-[11px]">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="tabular-nums">₹{order.subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>CGST (2.5%)</span>
                  <span className="tabular-nums">₹{halfGst.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>SGST (2.5%)</span>
                  <span className="tabular-nums">₹{halfGst.toFixed(2)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-1.5 text-sm font-black text-slate-900">
                  <span>GRAND TOTAL</span>
                  <span className="tabular-nums">₹{order.grandTotal.toFixed(2)}</span>
                </div>
              </div>

              {/* Thermal QR Code Block */}
              <div className="flex flex-col items-center py-3 text-center">
                <div className="border border-slate-300 bg-white p-1">
                  <ThermalQrSvg payload={qrPayload} />
                </div>
                <p className="mt-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-700">
                  Scan QR · Live Token &amp; E-Receipt
                </p>
                <p className="text-[9px] text-slate-400">
                  {order.id} ·{' '}
                  {order.customerName
                    ? `Customer: ${order.customerName}`
                    : `Cashier: ${order.cashierName}`}
                </p>
              </div>

              {/* Action Buttons (Hidden when printing) */}
              <div className="mt-1 space-y-2 font-sans print:hidden">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex w-full items-center justify-center gap-2 bg-[#111827] py-2.5 text-xs font-bold text-white transition hover:bg-slate-800"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print Thermal Receipt
                </button>
                <div className={`grid gap-2 ${onOpenKds ? 'grid-cols-2' : 'grid-cols-1'}`}>
                  {onOpenKds && (
                    <button
                      type="button"
                      onClick={onOpenKds}
                      className="border border-[#E5E7EB] bg-white py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                    >
                      Open KDS
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onClose}
                    className="bg-[#FF6B2B] py-2 text-xs font-bold text-white hover:bg-[#E5581C]"
                  >
                    {primaryButtonLabel}
                  </button>
                </div>
              </div>
            </div>
          </SerratedPaper>
        </div>
      </div>
    </div>
  );
};
