import React from 'react';
import { OrderChannel } from '../types/erp';

export interface ChannelMeta {
  id: OrderChannel;
  label: string;
  markupPerItem: number;
  accentBg: string;
  accentText: string;
  borderColor: string;
}

export const ORDER_CHANNELS: ChannelMeta[] = [
  {
    id: 'DINE_IN',
    label: 'Dine-In',
    markupPerItem: 0,
    accentBg: 'bg-slate-900',
    accentText: 'text-slate-800',
    borderColor: 'border-slate-900',
  },
  {
    id: 'TAKEAWAY',
    label: 'Takeaway',
    markupPerItem: 0,
    accentBg: 'bg-slate-900',
    accentText: 'text-slate-800',
    borderColor: 'border-slate-900',
  },
  {
    id: 'SWIGGY',
    label: 'Swiggy',
    markupPerItem: 20,
    accentBg: 'bg-[#FC8019]',
    accentText: 'text-[#C25700]',
    borderColor: 'border-[#FC8019]',
  },
  {
    id: 'ZOMATO',
    label: 'Zomato',
    markupPerItem: 20,
    accentBg: 'bg-[#E23744]',
    accentText: 'text-[#B91C2B]',
    borderColor: 'border-[#E23744]',
  },
  {
    id: 'ZAROZ',
    label: 'Zaroz',
    markupPerItem: 15,
    accentBg: 'bg-[#0EA5E9]',
    accentText: 'text-[#0369A1]',
    borderColor: 'border-[#0EA5E9]',
  },
];

export function getChannelMeta(channel: OrderChannel): ChannelMeta {
  return ORDER_CHANNELS.find((c) => c.id === channel) ?? ORDER_CHANNELS[0];
}

/** Clean order-type label & distinct dark pill styling for KDS, Overview & Receipt. */
export function getOrderTypeStyle(orderType: OrderChannel): {
  label: string;
  badgeClass: string;
  headerBandClass: string;
  ticketStroke: string;
} {
  switch (orderType) {
    case 'TAKEAWAY':
      return {
        label: 'Takeaway',
        badgeClass: 'border-[#9A3412] bg-[#9A3412] text-white',
        headerBandClass: 'border-[#9A3412] bg-[#9A3412] text-white',
        ticketStroke: '#9A3412',
      };
    case 'SWIGGY':
      return {
        label: 'Swiggy · Takeaway',
        badgeClass: 'border-[#C2410C] bg-[#C2410C] text-white',
        headerBandClass: 'border-[#C2410C] bg-[#C2410C] text-white',
        ticketStroke: '#C2410C',
      };
    case 'ZOMATO':
      return {
        label: 'Zomato · Takeaway',
        badgeClass: 'border-[#9F1239] bg-[#9F1239] text-white',
        headerBandClass: 'border-[#9F1239] bg-[#9F1239] text-white',
        ticketStroke: '#9F1239',
      };
    case 'ZAROZ':
      return {
        label: 'Zaroz · Takeaway',
        badgeClass: 'border-[#075985] bg-[#075985] text-white',
        headerBandClass: 'border-[#075985] bg-[#075985] text-white',
        ticketStroke: '#075985',
      };
    case 'DINE_IN':
    case 'SELF_SERVICE':
    default:
      return {
        label: 'Dine-In',
        badgeClass: 'border-[#1E3A8A] bg-[#1E3A8A] text-white',
        headerBandClass: 'border-[#1E3A8A] bg-[#1E3A8A] text-white',
        ticketStroke: '#1E3A8A',
      };
  }
}

/** Crisp brand & order-type icon badges (Dine-In Plate, Takeaway Food Bag, Delivery Partners). */
export const ChannelLogo: React.FC<{
  channel: OrderChannel;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}> = ({ channel, size = 'md' }) => {
  const dim =
    size === 'sm'
      ? 'h-5 w-5'
      : size === 'lg'
        ? 'h-9 w-9'
        : size === 'xl'
          ? 'h-12 w-12'
          : 'h-6 w-6';

  if (channel === 'DINE_IN' || channel === 'SELF_SERVICE') {
    return (
      <img
        src="/icons/dine-in.png"
        alt=""
        className={`${dim} shrink-0 rounded-md object-cover shadow-2xs`}
      />
    );
  }

  if (channel === 'TAKEAWAY') {
    return (
      <span
        className={`inline-flex ${dim} shrink-0 items-center justify-center overflow-hidden rounded-md border border-amber-200 bg-white shadow-2xs`}
      >
        <img
          src="/icons/takeaway.png"
          alt=""
          className="h-full w-full scale-[1.42] object-contain"
        />
      </span>
    );
  }

  if (channel === 'SWIGGY') {
    return (
      <svg viewBox="0 0 24 24" className={`${dim} shrink-0`} aria-label="Swiggy">
        <rect width="24" height="24" rx="5" fill="#FC8019" />
        <path
          d="M12 4.5C9.1 4.5 7 6.6 7 9.4c0 3.7 5 9.8 5 9.8s5-6.1 5-9.8c0-2.8-2.1-4.9-5-4.9zm0 7.1a2.2 2.2 0 1 1 0-4.4 2.2 2.2 0 0 1 0 4.4z"
          fill="#FFFFFF"
        />
      </svg>
    );
  }

  if (channel === 'ZOMATO') {
    return (
      <svg viewBox="0 0 24 24" className={`${dim} shrink-0`} aria-label="Zomato">
        <rect width="24" height="24" rx="5" fill="#E23744" />
        <path
          d="M6.8 8h10.4v2.1l-6.6 6h6.8v2.2H6.6v-2.1l6.6-6H6.8V8z"
          fill="#FFFFFF"
        />
      </svg>
    );
  }

  if (channel === 'ZAROZ') {
    return (
      <svg viewBox="0 0 24 24" className={`${dim} shrink-0`} aria-label="Zaroz">
        <rect width="24" height="24" rx="5" fill="#0EA5E9" />
        <path
          d="M13.6 4.8 7.4 13h4.2l-1.2 6.2 6.2-8.2h-4.2l1.2-6.2z"
          fill="#FFFFFF"
        />
      </svg>
    );
  }

  return null;
};

/** Overlapping circular UPI app medallions (GPay, PhonePe, Paytm) for self-service UPI UI. */
export const UpiAppCircleBadges: React.FC<{ size?: 'sm' | 'md'; showLabels?: boolean }> = ({
  size = 'sm',
  showLabels = false,
}) => {
  const circleDim = size === 'sm' ? 'h-5 w-5' : 'h-9 w-9';
  const overlapClass = size === 'sm' ? '-space-x-1.5' : '-space-x-2.5';

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className={`flex items-center justify-center ${overlapClass}`}>
        {/* Google Pay (GPay) */}
        <span
          className={`relative z-10 flex ${circleDim} items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-white shadow-sm ring-2 ring-white`}
          title="Google Pay (GPay)"
        >
          <svg viewBox="0 0 40 40" className={circleDim} aria-label="GPay">
            <circle cx="20" cy="20" r="20" fill="#FFFFFF" />
            <g transform="translate(8 8)">
              <path
                d="M21.8 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.5c-.2 1.2-.9 2.3-2 3v2.5h3.2c1.9-1.7 3.1-4.3 3.1-7.4z"
                fill="#4285F4"
              />
              <path
                d="M12 22c2.7 0 5-.9 6.7-2.4l-3.2-2.5c-.9.6-2.1 1-3.5 1-2.7 0-5-1.8-5.8-4.3H2.9v2.6C4.6 19.8 8 22 12 22z"
                fill="#34A853"
              />
              <path
                d="M6.2 13.8c-.2-.6-.3-1.2-.3-1.8s.1-1.2.3-1.8V7.6H2.9C2.3 8.9 2 10.4 2 12s.3 3.1.9 4.4l3.3-2.6z"
                fill="#FBBC05"
              />
              <path
                d="M12 5.9c1.5 0 2.8.5 3.9 1.5l2.9-2.9C17 2.9 14.7 2 12 2 8 2 4.6 4.2 2.9 7.6l3.3 2.6c.8-2.5 3.1-4.3 5.8-4.3z"
                fill="#EA4335"
              />
            </g>
          </svg>
        </span>

        {/* PhonePe */}
        <span
          className={`relative z-20 flex ${circleDim} items-center justify-center overflow-hidden rounded-full bg-[#5F259F] shadow-sm ring-2 ring-white`}
          title="PhonePe"
        >
          <svg viewBox="0 0 40 40" className={circleDim} aria-label="PhonePe">
            <circle cx="20" cy="20" r="20" fill="#5F259F" />
            <path
              d="M13.5 9.2 L19.8 14.8"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2.7"
              strokeLinecap="round"
            />
            <path
              d="M10.8 14.8 H29.2"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2.7"
              strokeLinecap="round"
            />
            <path
              d="M14.8 14.8 V20.6 C14.8 24.3 17.8 25.6 24.2 24.4"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M24.2 14.8 V29.6"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
          </svg>
        </span>

        {/* Paytm */}
        <span
          className={`relative z-30 flex ${circleDim} items-center justify-center overflow-hidden rounded-full border-2 border-[#00BAF2] bg-white shadow-sm ring-2 ring-white`}
          title="Paytm"
        >
          <svg viewBox="0 0 40 40" className={circleDim} aria-label="Paytm">
            <circle cx="20" cy="20" r="19" fill="#FFFFFF" />
            <text
              x="20"
              y="22.5"
              textAnchor="middle"
              fontSize="10.2"
              fontWeight="900"
              letterSpacing="-0.4"
              fontFamily="system-ui, -apple-system, sans-serif"
            >
              <tspan fill="#002970">Pay</tspan>
              <tspan fill="#00BAF2">tm</tspan>
            </text>
            <path
              d="M10.5 27.5 Q20 31.2 29.5 27.5"
              fill="none"
              stroke="#00BAF2"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
        </span>
      </div>

      {showLabels && (
        <span className="text-[11px] font-extrabold text-slate-600">
          GPay · PhonePe · Paytm
        </span>
      )}
    </div>
  );
};

