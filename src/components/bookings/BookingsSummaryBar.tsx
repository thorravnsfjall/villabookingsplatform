import { useMemo } from 'react';
import { Booking } from '../../lib/types';
import { addDays, todayStr } from '../../lib/utils';
import { useCurrency } from '../../lib/CurrencyContext';

interface Props {
  bookings: Booking[];
  filteredCount: number;
  totalCount: number;
}

export default function BookingsSummaryBar({ bookings, filteredCount, totalCount }: Props) {
  const { formatCurrency } = useCurrency();
  const today = todayStr();

  const stats = useMemo(() => {
    const active = bookings.filter(
      (b) => b.status !== 'cancelled' && b.source !== 'maintenance'
    );

    const thisMonthStart = new Date();
    thisMonthStart.setDate(1);
    const thisMonthStr = thisMonthStart.toISOString().split('T')[0];
    const nextMonthStart = new Date(thisMonthStart.getFullYear(), thisMonthStart.getMonth() + 1, 1);
    const nextMonthStr = nextMonthStart.toISOString().split('T')[0];

    const thisMonthBookings = active.filter(
      (b) => b.check_in >= thisMonthStr && b.check_in < nextMonthStr
    );

    const totalNights = active.reduce((s, b) => s + b.num_nights, 0);
    const grossRevenue = active.reduce((s, b) => s + b.gross_amount, 0);
    const arrivingThisWeek = bookings.filter(
      (b) => b.status !== 'cancelled' && b.check_in >= today && b.check_in <= addDays(today, 7)
    ).length;

    const daysInMonth = new Date(
      nextMonthStart.getFullYear(),
      nextMonthStart.getMonth(),
      0
    ).getDate();

    const occupiedDays = new Set<string>();
    active.forEach((b) => {
      const start = new Date(b.check_in + 'T00:00:00');
      const end = new Date(b.check_out + 'T00:00:00');
      const monthStart = new Date(thisMonthStr + 'T00:00:00');
      const monthEnd = new Date(nextMonthStr + 'T00:00:00');
      const s = start < monthStart ? monthStart : start;
      const e = end > monthEnd ? monthEnd : end;
      let d = new Date(s);
      while (d < e) {
        occupiedDays.add(d.toISOString().split('T')[0]);
        d.setDate(d.getDate() + 1);
      }
    });
    const occupancy = (occupiedDays.size / daysInMonth) * 100;

    return {
      totalNights,
      grossRevenue,
      arrivingThisWeek,
      thisMonthCount: thisMonthBookings.length,
      occupancy,
      daysInMonth,
      occupiedDays: occupiedDays.size,
    };
  }, [bookings, today]);

  return (
    <div className="px-4">
      <div className="rounded-xl bg-white border border-sand-200 overflow-hidden">
        <div className="grid grid-cols-3 divide-x divide-sand-100">
          <div className="px-4 py-3 text-center">
            <p className="text-[10px] font-semibold text-sand-400 uppercase tracking-wider mb-0.5">Bookings</p>
            <p className="text-xl font-bold text-sand-900 leading-none">{filteredCount}</p>
            {filteredCount !== totalCount && (
              <p className="text-[10px] text-sand-400 mt-0.5">of {totalCount}</p>
            )}
          </div>
          <div className="px-4 py-3 text-center">
            <p className="text-[10px] font-semibold text-sand-400 uppercase tracking-wider mb-0.5">Nights Booked</p>
            <p className="text-xl font-bold text-sand-900 leading-none">{stats.totalNights}</p>
            <p className="text-[10px] text-sand-400 mt-0.5">all active</p>
          </div>
          <div className="px-4 py-3 text-center">
            <p className="text-[10px] font-semibold text-sand-400 uppercase tracking-wider mb-0.5">Gross Revenue</p>
            <p className="text-xl font-bold text-sand-900 leading-none">{formatCurrency(stats.grossRevenue)}</p>
            <p className="text-[10px] text-sand-400 mt-0.5">all time</p>
          </div>
        </div>

        <div className="px-4 pb-3 border-t border-sand-100 pt-3">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-semibold text-sand-500 uppercase tracking-wider">This Month Occupancy</span>
            <span className="text-[11px] font-bold text-sand-700">
              {stats.occupancy.toFixed(0)}% · {stats.occupiedDays}/{stats.daysInMonth} days
            </span>
          </div>
          <div className="h-2 bg-sand-100 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${Math.min(100, stats.occupancy)}%`,
                background: stats.occupancy >= 80
                  ? 'linear-gradient(90deg, #7C9A82, #5b8a6a)'
                  : stats.occupancy >= 50
                  ? 'linear-gradient(90deg, #f59e0b, #d97706)'
                  : 'linear-gradient(90deg, #3b82f6, #2563eb)',
              }}
            />
          </div>
          <div className="flex items-center justify-between mt-1.5">
            <span className="text-[10px] text-sand-400">{stats.arrivingThisWeek} arriving this week</span>
            <span className="text-[10px] text-sand-400">{stats.thisMonthCount} this month</span>
          </div>
        </div>
      </div>
    </div>
  );
}
