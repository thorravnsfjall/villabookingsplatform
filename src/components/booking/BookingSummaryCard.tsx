import { useState } from 'react';
import { ChevronDown, ChevronUp, Calendar, Users, Moon } from 'lucide-react';
import { formatDateShort, formatCurrency, calcPricing, NIGHTLY_RATE, CLEANING_FEE } from './bookingUtils';
import type { SelectedAddon } from './bookingUtils';

interface Props {
  checkIn: string;
  checkOut: string;
  numNights: number;
  numGuests: number;
  addons: SelectedAddon[];
  depositPercent: number | null;
  collapsible?: boolean;
}

export default function BookingSummaryCard({
  checkIn,
  checkOut,
  numNights,
  numGuests,
  addons,
  depositPercent,
  collapsible = false,
}: Props) {
  const [expanded, setExpanded] = useState(!collapsible);
  const addonTotal = addons.reduce((s, a) => s + a.price, 0);
  const { roomTotal, subtotal, amountDueNow, balanceDueOnArrival } = calcPricing(
    numNights,
    addonTotal,
    depositPercent
  );

  return (
    <div className="bg-amber-50 border border-amber-200 rounded-2xl overflow-hidden">
      <button
        className="w-full flex items-center justify-between px-4 py-3"
        onClick={() => collapsible && setExpanded((e) => !e)}
        type="button"
      >
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <Calendar size={13} className="text-amber-600" />
            <span className="text-sm font-semibold text-stone-800">
              {formatDateShort(checkIn)} – {formatDateShort(checkOut)}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <Moon size={11} className="text-amber-500" />
            <span className="text-xs text-stone-500">{numNights}n</span>
          </div>
          <div className="flex items-center gap-1">
            <Users size={11} className="text-amber-500" />
            <span className="text-xs text-stone-500">{numGuests}g</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-stone-900">{formatCurrency(subtotal)}</span>
          {collapsible && (
            expanded ? <ChevronUp size={14} className="text-stone-400" /> : <ChevronDown size={14} className="text-stone-400" />
          )}
        </div>
      </button>

      {expanded && (
        <div className="px-4 pb-4 space-y-1.5 border-t border-amber-100 pt-3">
          <div className="flex justify-between text-xs text-stone-500">
            <span>{formatCurrency(NIGHTLY_RATE)} × {numNights} night{numNights !== 1 ? 's' : ''}</span>
            <span>{formatCurrency(roomTotal)}</span>
          </div>
          <div className="flex justify-between text-xs text-stone-500">
            <span>Cleaning fee</span>
            <span>{formatCurrency(CLEANING_FEE)}</span>
          </div>
          {addons.map((a) => (
            <div key={a.key} className="flex justify-between text-xs text-stone-500">
              <span>{a.label}</span>
              <span>{formatCurrency(a.price)}</span>
            </div>
          ))}
          <div className="flex justify-between text-sm font-bold text-stone-900 pt-2 border-t border-amber-100">
            <span>Total</span>
            <span>{formatCurrency(subtotal)}</span>
          </div>
          {depositPercent !== null && (
            <>
              <div className="flex justify-between text-xs font-semibold text-amber-700 bg-amber-100 rounded-lg px-2 py-1.5 mt-1">
                <span>Due now ({depositPercent}% deposit)</span>
                <span>{formatCurrency(amountDueNow)}</span>
              </div>
              <div className="flex justify-between text-xs text-stone-400">
                <span>Balance due on arrival</span>
                <span>{formatCurrency(balanceDueOnArrival)}</span>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
