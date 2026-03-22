import { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Booking } from '../../lib/types';
import { CALENDAR_COLORS, SOURCE_CONFIG, formatShortDate } from '../../lib/utils';

interface Props {
  bookings: Booking[];
  onViewBooking: (b: Booking) => void;
}

function isSameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function dateStr(d: Date) {
  return d.toISOString().split('T')[0];
}

export default function CalendarView({ bookings, onViewBooking }: Props) {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);

  const monthLabel = new Date(year, month, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const prevMonth = () => {
    if (month === 0) { setMonth(11); setYear(y => y - 1); }
    else setMonth(m => m - 1);
  };

  const nextMonth = () => {
    if (month === 11) { setMonth(0); setYear(y => y + 1); }
    else setMonth(m => m + 1);
  };

  const days = useMemo(() => {
    const first = new Date(year, month, 1);
    const last = new Date(year, month + 1, 0);
    const startPad = first.getDay();
    const result: Array<Date | null> = [];
    for (let i = 0; i < startPad; i++) result.push(null);
    for (let d = 1; d <= last.getDate(); d++) result.push(new Date(year, month, d));
    while (result.length % 7 !== 0) result.push(null);
    return result;
  }, [year, month]);

  const activeBookings = useMemo(
    () => bookings.filter((b) => b.status !== 'cancelled'),
    [bookings]
  );

  function getBookingsForDay(day: Date): Booking[] {
    const ds = dateStr(day);
    return activeBookings.filter((b) => b.check_in <= ds && b.check_out > ds);
  }

  function getDayStatus(day: Date): 'today' | 'past' | 'future' {
    if (isSameDay(day, today)) return 'today';
    if (day < today) return 'past';
    return 'future';
  }

  const legend = useMemo(() => {
    const sources = [...new Set(activeBookings.map((b) => b.source))];
    return sources.map((s) => ({ source: s, ...SOURCE_CONFIG[s] }));
  }, [activeBookings]);

  return (
    <div className="space-y-4 pb-2">
      <div className="px-4">
        <div className="flex items-center justify-between">
          <button
            onClick={prevMonth}
            className="w-10 h-10 flex items-center justify-center rounded-xl bg-sand-100 text-sand-600 active:bg-sand-200"
          >
            <ChevronLeft size={20} />
          </button>
          <h2 className="text-base font-semibold text-sand-900">{monthLabel}</h2>
          <button
            onClick={nextMonth}
            className="w-10 h-10 flex items-center justify-center rounded-xl bg-sand-100 text-sand-600 active:bg-sand-200"
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>

      <div className="px-4">
        <div className="flex flex-wrap gap-2">
          {legend.map(({ source, label, dot }) => (
            <div key={source} className="flex items-center gap-1.5">
              <div className={`w-2.5 h-2.5 rounded-full ${dot}`} />
              <span className="text-[11px] text-sand-500">{label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="px-4">
        <div className="rounded-xl bg-white border border-sand-200 overflow-hidden">
          <div className="grid grid-cols-7 border-b border-sand-100">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
              <div key={d} className="text-center py-2.5 text-[11px] font-semibold text-sand-400">
                {d}
              </div>
            ))}
          </div>

          {Array.from({ length: days.length / 7 }, (_, wi) => (
            <div key={wi} className={`grid grid-cols-7 ${wi < days.length / 7 - 1 ? 'border-b border-sand-100' : ''}`}>
              {days.slice(wi * 7, (wi + 1) * 7).map((day, di) => {
                if (!day) {
                  return <div key={`empty-${wi}-${di}`} className="min-h-[56px] border-r border-sand-100 last:border-r-0" />;
                }

                const status = getDayStatus(day);
                const dayBookings = getBookingsForDay(day);
                const mainBooking = dayBookings[0];

                return (
                  <button
                    key={dateStr(day)}
                    onClick={() => {
                      if (mainBooking) setSelectedBooking(mainBooking);
                    }}
                    className={`min-h-[56px] border-r border-sand-100 last:border-r-0 p-1 flex flex-col relative
                      ${status === 'today' ? 'bg-amber-50' : ''}
                      ${mainBooking ? 'active:opacity-80' : ''}
                    `}
                  >
                    <span
                      className={`text-[11px] font-semibold self-start w-5 h-5 flex items-center justify-center rounded-full
                        ${status === 'today' ? 'bg-amber-500 text-white' : ''}
                        ${status === 'past' ? 'text-sand-300' : ''}
                        ${status === 'future' ? 'text-sand-700' : ''}
                      `}
                    >
                      {day.getDate()}
                    </span>

                    {dayBookings.length > 0 && (
                      <div className="flex-1 flex flex-col gap-0.5 mt-0.5">
                        {dayBookings.slice(0, 2).map((b) => {
                          const color = CALENDAR_COLORS[b.source];
                          return (
                            <div
                              key={b.id}
                              className="h-1.5 w-full rounded-sm relative overflow-hidden"
                              style={{ backgroundColor: color + '33' }}
                            >
                              <div
                                className="absolute inset-y-0 left-0 right-0 rounded-sm"
                                style={{ backgroundColor: color }}
                              />
                            </div>
                          );
                        })}
                        {dayBookings.length > 2 && (
                          <span className="text-[9px] text-sand-400">+{dayBookings.length - 2}</span>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {selectedBooking && (
        <div className="px-4">
          <div
            className="rounded-xl border p-4 space-y-3"
            style={{
              backgroundColor: CALENDAR_COLORS[selectedBooking.source] + '12',
              borderColor: CALENDAR_COLORS[selectedBooking.source] + '40',
            }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: CALENDAR_COLORS[selectedBooking.source] }}
                />
                <span className="text-xs font-semibold" style={{ color: CALENDAR_COLORS[selectedBooking.source] }}>
                  {SOURCE_CONFIG[selectedBooking.source].label}
                </span>
              </div>
              <button onClick={() => setSelectedBooking(null)} className="text-sand-400 text-xs">
                dismiss
              </button>
            </div>
            <div>
              <p className="text-sand-900 font-semibold">{selectedBooking.guest_name}</p>
              <p className="text-sm text-sand-500">
                {formatShortDate(selectedBooking.check_in)} &rarr; {formatShortDate(selectedBooking.check_out)}
                &nbsp;&middot;&nbsp;{selectedBooking.num_nights} nights
              </p>
              {selectedBooking.source !== 'maintenance' && selectedBooking.source !== 'owner' && (
                <p className="text-sm text-sand-900 font-medium mt-1">
                  ${selectedBooking.gross_amount.toLocaleString()}
                  <span className="text-xs text-sand-400 font-normal ml-1">gross</span>
                </p>
              )}
            </div>
            <button
              onClick={() => {
                onViewBooking(selectedBooking);
                setSelectedBooking(null);
              }}
              className="w-full py-2.5 rounded-xl text-sm font-semibold text-center"
              style={{ backgroundColor: CALENDAR_COLORS[selectedBooking.source] + '25', color: CALENDAR_COLORS[selectedBooking.source] }}
            >
              View Full Booking
            </button>
          </div>
        </div>
      )}

      <div className="px-4">
        <h3 className="text-[11px] font-semibold text-sand-400 uppercase tracking-wider mb-3">
          Bookings This Month
        </h3>
        <div className="space-y-2">
          {activeBookings
            .filter((b) => {
              const bMonth = new Date(b.check_in + 'T00:00:00').getMonth();
              const bYear = new Date(b.check_in + 'T00:00:00').getFullYear();
              const outMonth = new Date(b.check_out + 'T00:00:00').getMonth();
              const outYear = new Date(b.check_out + 'T00:00:00').getFullYear();
              return (bYear === year && bMonth === month) || (outYear === year && outMonth === month);
            })
            .sort((a, b) => a.check_in.localeCompare(b.check_in))
            .map((b) => {
              const src = SOURCE_CONFIG[b.source];
              return (
                <button
                  key={b.id}
                  onClick={() => onViewBooking(b)}
                  className="w-full rounded-xl bg-white border border-sand-200 px-3.5 py-3 text-left flex items-center gap-3 active:bg-sand-50 hover:border-sand-300 transition-colors"
                >
                  <div className={`w-2 h-8 rounded-full ${src.dot} flex-shrink-0`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sand-900 text-sm font-medium truncate">{b.guest_name}</p>
                    <p className="text-xs text-sand-500">
                      {formatShortDate(b.check_in)} → {formatShortDate(b.check_out)}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    {b.gross_amount > 0 && (
                      <p className="text-sand-900 text-sm font-semibold">${b.gross_amount.toLocaleString()}</p>
                    )}
                    <p className={`text-[10px] font-medium ${src.color}`}>{src.label}</p>
                  </div>
                </button>
              );
            })}
          {activeBookings.filter((b) => {
            const bMonth = new Date(b.check_in + 'T00:00:00').getMonth();
            const bYear = new Date(b.check_in + 'T00:00:00').getFullYear();
            const outMonth = new Date(b.check_out + 'T00:00:00').getMonth();
            const outYear = new Date(b.check_out + 'T00:00:00').getFullYear();
            return (bYear === year && bMonth === month) || (outYear === year && outMonth === month);
          }).length === 0 && (
            <p className="text-center text-sand-400 text-sm py-6">No bookings this month</p>
          )}
        </div>
      </div>
    </div>
  );
}
