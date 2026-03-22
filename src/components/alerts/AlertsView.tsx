import { AlertTriangle, Info, XCircle, CalendarDays, TrendingUp, Zap, CheckCircle } from 'lucide-react';
import { Booking } from '../../lib/types';
import { useMetrics } from '../../hooks/useMetrics';
import { formatShortDate, SOURCE_CONFIG } from '../../lib/utils';
import { useCurrency } from '../../lib/CurrencyContext';

interface Props {
  bookings: Booking[];
  onViewBooking: (b: Booking) => void;
}

export default function AlertsView({ bookings, onViewBooking }: Props) {
  const { formatCurrency } = useCurrency();
  const { alerts, gapNights, overallStats, channelMetrics } = useMetrics(bookings);

  const errors = alerts.filter((a) => a.type === 'error');
  const warnings = alerts.filter((a) => a.type === 'warning');
  const infos = alerts.filter((a) => a.type === 'info');

  const directMetrics = channelMetrics.find((c) => c.source === 'direct');
  const otaMetrics = channelMetrics.filter((c) => ['airbnb', 'booking_com', 'agoda'].includes(c.source));
  const otaTotalFees = otaMetrics.reduce((s, c) => s + c.totalFees, 0);

  function getBookingById(id: string): Booking | undefined {
    return bookings.find((b) => b.id === id);
  }

  const pricingInsights: string[] = [];
  if (directMetrics && otaMetrics.length > 0) {
    const otaAvgAdr = otaMetrics.reduce((s, c) => s + c.adr, 0) / otaMetrics.length;
    if (directMetrics.adr > otaAvgAdr * 1.1) {
      pricingInsights.push(`Direct bookings avg ${formatCurrency(directMetrics.adr)}/night vs OTA avg ${formatCurrency(otaAvgAdr)}/night — strong direct rate`);
    } else if (directMetrics.adr < otaAvgAdr * 0.9) {
      pricingInsights.push(`Direct bookings avg ${formatCurrency(directMetrics.adr)}/night — consider increasing direct rate (OTA avg ${formatCurrency(otaAvgAdr)})`);
    }
  }
  if (overallStats.adr > 0 && overallStats.adr < 200) {
    pricingInsights.push('Overall ADR below $200 — review pricing strategy for upcoming dates');
  }
  if (overallStats.occupancyRate < 40) {
    pricingInsights.push(`${overallStats.occupancyRate.toFixed(0)}% occupancy this month — consider promotions or last-minute offers`);
  }

  return (
    <div className="space-y-5 pb-2">
      <div className="px-4">
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-center">
            <p className="text-2xl font-bold text-red-500">{errors.length}</p>
            <p className="text-[10px] text-sand-400 mt-0.5">Critical</p>
          </div>
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-center">
            <p className="text-2xl font-bold text-amber-500">{warnings.length}</p>
            <p className="text-[10px] text-sand-400 mt-0.5">Warnings</p>
          </div>
          <div className="rounded-xl bg-blue-50 border border-blue-200 p-3 text-center">
            <p className="text-2xl font-bold text-blue-500">{infos.length}</p>
            <p className="text-[10px] text-sand-400 mt-0.5">Info</p>
          </div>
        </div>
      </div>

      {alerts.length === 0 && pricingInsights.length === 0 && gapNights.length === 0 && (
        <div className="mx-4 rounded-xl bg-emerald-50 border border-emerald-200 p-6 text-center">
          <CheckCircle size={32} className="text-emerald-500 mx-auto mb-2" />
          <p className="text-sand-900 font-semibold">All clear</p>
          <p className="text-sm text-sand-500 mt-1">No issues detected. Villa is running smoothly.</p>
        </div>
      )}

      {errors.length > 0 && (
        <div className="px-4 space-y-2">
          <h2 className="text-[11px] font-semibold text-red-500 uppercase tracking-wider flex items-center gap-2">
            <XCircle size={13} /> Critical Issues
          </h2>
          {errors.map((alert) => {
            const b = alert.bookingId ? getBookingById(alert.bookingId) : undefined;
            return (
              <button
                key={alert.id}
                onClick={b ? () => onViewBooking(b) : undefined}
                className="w-full rounded-xl bg-red-50 border border-red-200 p-4 text-left"
              >
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-red-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <XCircle size={16} className="text-red-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[10px] font-semibold text-red-500 uppercase tracking-wider">{alert.category}</p>
                    <p className="text-sm text-sand-900 mt-0.5 leading-snug">{alert.message}</p>
                    {b && <p className="text-[11px] text-red-400 mt-1">Tap to view booking →</p>}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {warnings.length > 0 && (
        <div className="px-4 space-y-2">
          <h2 className="text-[11px] font-semibold text-amber-600 uppercase tracking-wider flex items-center gap-2">
            <AlertTriangle size={13} /> Warnings
          </h2>
          {warnings.map((alert) => {
            const b = alert.bookingId ? getBookingById(alert.bookingId) : undefined;
            return (
              <button
                key={alert.id}
                onClick={b ? () => onViewBooking(b) : undefined}
                className="w-full rounded-xl bg-amber-50 border border-amber-200 p-4 text-left"
              >
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <AlertTriangle size={16} className="text-amber-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[10px] font-semibold text-amber-600 uppercase tracking-wider">{alert.category}</p>
                    <p className="text-sm text-sand-900 mt-0.5 leading-snug">{alert.message}</p>
                    {b && <p className="text-[11px] text-amber-500 mt-1">Tap to view booking →</p>}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {gapNights.length > 0 && (
        <div className="px-4 space-y-2">
          <h2 className="text-[11px] font-semibold text-blue-600 uppercase tracking-wider flex items-center gap-2">
            <CalendarDays size={13} /> Gap Night Opportunities
          </h2>
          {gapNights.map((gap, i) => (
            <div
              key={i}
              className="rounded-xl bg-blue-50 border border-blue-200 p-4"
            >
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
                  <Zap size={15} className="text-blue-500" />
                </div>
                <div className="flex-1">
                  <p className="text-[10px] font-semibold text-blue-600 uppercase tracking-wider">
                    {gap.days}-Night Gap
                  </p>
                  <p className="text-sm text-sand-900 mt-0.5">
                    {formatShortDate(gap.start)} → {formatShortDate(gap.end)}
                  </p>
                  <p className="text-xs text-sand-500 mt-0.5">
                    Between {gap.prevGuest} & {gap.nextGuest}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <span className="text-[10px] bg-blue-100 text-blue-600 px-2 py-1 rounded-lg">
                      Create last-minute offer
                    </span>
                    <span className="text-[10px] bg-blue-100 text-blue-600 px-2 py-1 rounded-lg">
                      Push via WhatsApp
                    </span>
                    <span className="text-[10px] bg-blue-100 text-blue-600 px-2 py-1 rounded-lg">
                      Discount {gap.days}-night stay
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {pricingInsights.length > 0 && (
        <div className="px-4 space-y-2">
          <h2 className="text-[11px] font-semibold text-sand-500 uppercase tracking-wider flex items-center gap-2">
            <TrendingUp size={13} /> Pricing Intelligence
          </h2>
          {pricingInsights.map((insight, i) => (
            <div key={i} className="rounded-xl bg-white border border-sand-200 p-4">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-sand-100 flex items-center justify-center flex-shrink-0">
                  <TrendingUp size={15} className="text-sand-500" />
                </div>
                <p className="text-sm text-sand-700 mt-0.5 leading-snug">{insight}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {otaTotalFees > 0 && (
        <div className="px-4 pb-2">
          <h2 className="text-[11px] font-semibold text-sand-400 uppercase tracking-wider mb-2 flex items-center gap-2">
            <Info size={13} /> OTA Cost Intelligence
          </h2>
          <div className="rounded-xl bg-white border border-sand-200 p-4 space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-sand-100 flex items-center justify-center flex-shrink-0">
                <Info size={15} className="text-sand-500" />
              </div>
              <div>
                <p className="text-sm text-sand-900 font-medium">Total OTA Fees: {formatCurrency(otaTotalFees)}</p>
                <p className="text-xs text-sand-500 mt-1 leading-relaxed">
                  Every direct booking saves these fees entirely. Prioritize direct booking conversions to maximize net revenue.
                </p>
              </div>
            </div>
            {otaMetrics.map((c) => {
              const src = SOURCE_CONFIG[c.source];
              return (
                <div key={c.source} className="flex items-center justify-between py-1.5 border-t border-sand-100">
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${src.dot}`} />
                    <span className="text-xs text-sand-700">{src.label}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-red-500">{formatCurrency(c.totalFees)} in fees</span>
                    <p className="text-[10px] text-sand-400">{c.totalFees > 0 ? `${((c.totalFees / Math.max(c.grossRevenue, 1)) * 100).toFixed(1)}%` : ''} commission</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
