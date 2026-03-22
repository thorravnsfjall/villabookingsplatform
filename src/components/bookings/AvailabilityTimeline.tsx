import { useMemo, useRef, useEffect, useState, useCallback } from 'react';
import { X, ChevronLeft, ChevronRight, Maximize2, Minimize2 } from 'lucide-react';
import { Booking } from '../../lib/types';
import { CALENDAR_COLORS, SOURCE_CONFIG } from '../../lib/utils';
import { useCurrency } from '../../lib/CurrencyContext';

interface Props {
  bookings: Booking[];
  onViewBooking: (b: Booking) => void;
}

function dateToStr(d: Date): string {
  return d.toISOString().split('T')[0];
}

function addDaysToDate(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

function parseDate(s: string): Date {
  return new Date(s + 'T00:00:00');
}

function strToInputDate(d: Date): string {
  return d.toISOString().split('T')[0];
}

function diffDaysDate(a: Date, b: Date): number {
  return Math.round((b.getTime() - a.getTime()) / 86400000);
}

interface TooltipState {
  booking: Booking;
  x: number;
  y: number;
}

export default function AvailabilityTimeline({ bookings, onViewBooking }: Props) {
  const { formatCurrency } = useCurrency();
  const scrollRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  const [rangeStart, setRangeStart] = useState<Date>(() => addDaysToDate(today, -7));
  const [rangeEnd, setRangeEnd] = useState<Date>(() => addDaysToDate(today, 60));

  const totalDays = useMemo(() => Math.max(7, diffDaysDate(rangeStart, rangeEnd)), [rangeStart, rangeEnd]);

  const days = useMemo(
    () => Array.from({ length: totalDays }, (_, i) => addDaysToDate(rangeStart, i)),
    [rangeStart, totalDays]
  );

  const activeBookings = useMemo(
    () => bookings.filter((b) => b.status !== 'cancelled'),
    [bookings]
  );

  const bookedDays = useMemo(() => {
    const set = new Set<string>();
    activeBookings.forEach((b) => {
      const s = parseDate(b.check_in);
      const e = parseDate(b.check_out);
      let d = new Date(s);
      while (d < e) { set.add(dateToStr(d)); d.setDate(d.getDate() + 1); }
    });
    return set;
  }, [activeBookings]);

  const segments = useMemo(() => {
    return activeBookings.map((b) => {
      const ci = parseDate(b.check_in);
      const co = parseDate(b.check_out);
      const visStart = ci < rangeStart ? rangeStart : ci;
      const visEnd = co > rangeEnd ? rangeEnd : co;
      if (visEnd <= visStart) return null;
      const startIdx = diffDaysDate(rangeStart, visStart);
      const width = diffDaysDate(visStart, visEnd);
      return {
        booking: b,
        startIdx,
        width,
        ciVisible: ci >= rangeStart && ci < rangeEnd,
        coVisible: co > rangeStart && co <= rangeEnd,
      };
    }).filter(Boolean) as {
      booking: Booking; startIdx: number; width: number;
      ciVisible: boolean; coVisible: boolean;
    }[];
  }, [activeBookings, rangeStart, rangeEnd]);

  const todayIdx = diffDaysDate(rangeStart, today);

  const bookedInRange = useMemo(() => {
    let count = 0;
    days.forEach((d) => { if (bookedDays.has(dateToStr(d))) count++; });
    return count;
  }, [days, bookedDays]);

  const occupancyPct = totalDays > 0 ? Math.round((bookedInRange / totalDays) * 100) : 0;

  const monthLabels = useMemo(() => {
    const out: { label: string; idx: number }[] = [];
    days.forEach((d, i) => {
      if (i === 0 || d.getDate() === 1) {
        out.push({
          label: d.toLocaleDateString('en-US', { month: 'short', year: totalDays > 90 ? '2-digit' : undefined }),
          idx: i,
        });
      }
    });
    return out;
  }, [days, totalDays]);

  const cellWidth = isFullscreen ? 44 : 36;
  const totalWidth = cellWidth * totalDays;

  useEffect(() => {
    if (scrollRef.current && todayIdx >= 0) {
      scrollRef.current.scrollLeft = Math.max(0, (todayIdx - 3) * cellWidth);
    }
  }, [todayIdx, cellWidth, isFullscreen]);

  const shiftDays = useCallback((n: number) => {
    setRangeStart((p) => addDaysToDate(p, n));
    setRangeEnd((p) => addDaysToDate(p, n));
  }, []);

  const handleStartChange = (v: string) => {
    if (!v) return;
    const d = parseDate(v);
    if (d < rangeEnd) setRangeStart(d);
  };

  const handleEndChange = (v: string) => {
    if (!v) return;
    const d = parseDate(v);
    if (d > rangeStart) setRangeEnd(d);
  };

  function handleSegmentHover(e: React.MouseEvent, b: Booking) {
    const rect = wrapperRef.current?.getBoundingClientRect();
    if (!rect) return;
    setTooltip({ booking: b, x: e.clientX - rect.left, y: e.clientY - rect.top });
  }

  const timelineContent = (
    <div ref={wrapperRef} className="relative flex flex-col h-full">
      {/* Header */}
      <div className={`flex-shrink-0 border-b border-sand-200 bg-white ${isFullscreen ? 'px-6 py-4' : 'px-4 py-3'}`}>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex-1 min-w-0">
            <h3 className={`font-semibold text-sand-900 ${isFullscreen ? 'text-base' : 'text-sm'}`}>Availability Timeline</h3>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Quick range buttons */}
            <div className="flex items-center gap-1">
              {[
                { label: '30d', days: 30 },
                { label: '60d', days: 60 },
                { label: '90d', days: 90 },
                { label: '6m', days: 180 },
              ].map(({ label, days: d }) => {
                const active = totalDays === d;
                return (
                  <button
                    key={label}
                    onClick={() => {
                      setRangeStart(addDaysToDate(today, -7));
                      setRangeEnd(addDaysToDate(today, d - 7));
                    }}
                    className={`px-2 py-1 rounded-lg text-[10px] font-semibold transition-colors ${
                      active
                        ? 'bg-sand-900 text-white'
                        : 'bg-sand-100 text-sand-500 hover:bg-sand-200'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {/* Date inputs */}
            <div className="flex items-center gap-1.5 bg-sand-50 border border-sand-200 rounded-xl px-2.5 py-1">
              <input
                type="date"
                value={strToInputDate(rangeStart)}
                onChange={(e) => handleStartChange(e.target.value)}
                className="text-[11px] text-sand-700 bg-transparent outline-none w-[100px]"
              />
              <span className="text-sand-300 text-xs">–</span>
              <input
                type="date"
                value={strToInputDate(rangeEnd)}
                onChange={(e) => handleEndChange(e.target.value)}
                className="text-[11px] text-sand-700 bg-transparent outline-none w-[100px]"
              />
            </div>

            {/* Nav arrows */}
            <div className="flex items-center gap-0.5">
              <button
                onClick={() => shiftDays(-14)}
                className="p-1.5 rounded-lg text-sand-400 hover:text-sand-700 hover:bg-sand-100 transition-colors"
              >
                <ChevronLeft size={14} />
              </button>
              <button
                onClick={() => {
                  setRangeStart(addDaysToDate(today, -7));
                  setRangeEnd(addDaysToDate(today, totalDays - 7));
                }}
                className="px-2 py-1 rounded-lg text-[10px] font-semibold text-sand-500 hover:bg-sand-100 transition-colors"
              >
                Today
              </button>
              <button
                onClick={() => shiftDays(14)}
                className="p-1.5 rounded-lg text-sand-400 hover:text-sand-700 hover:bg-sand-100 transition-colors"
              >
                <ChevronRight size={14} />
              </button>
            </div>

            {/* Fullscreen */}
            <button
              onClick={() => setIsFullscreen((f) => !f)}
              className="p-1.5 rounded-lg text-sand-400 hover:text-sand-700 hover:bg-sand-100 transition-colors"
            >
              {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            </button>

            {isFullscreen && (
              <button
                onClick={() => setIsFullscreen(false)}
                className="p-1.5 rounded-lg text-sand-500 hover:text-sand-900 hover:bg-sand-100 transition-colors"
              >
                <X size={16} />
              </button>
            )}
          </div>

          {/* Legend + stats row */}
          <div className="w-full flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-sand-100">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                <div
                  className="w-3 h-3 rounded-sm border border-sand-200"
                  style={{ background: 'repeating-linear-gradient(45deg,#f8f6f3 0,#f8f6f3 2px,#e8e4dd 2px,#e8e4dd 4px)' }}
                />
                <span className="text-[10px] text-sand-400">Available</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded-sm bg-slate-200" />
                <span className="text-[10px] text-sand-400">Booked</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-0.5 h-3 bg-amber-400" />
                <span className="text-[10px] text-sand-400">Today</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-sand-400">Occupancy</span>
              <div className="w-24 h-1.5 bg-sand-100 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all"
                  style={{ width: `${occupancyPct}%` }}
                />
              </div>
              <span className="text-[10px] font-semibold text-sand-700">
                {occupancyPct}% · {bookedInRange}/{totalDays}d
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Scrollable grid */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-x-auto overflow-y-hidden"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        <div style={{ width: totalWidth, minWidth: totalWidth, position: 'relative' }}>

          {/* Month labels row */}
          <div className="flex border-b border-sand-100 bg-sand-50/60" style={{ height: 24, position: 'relative' }}>
            {monthLabels.map(({ label, idx }) => (
              <div
                key={idx}
                className="absolute text-[9px] font-bold text-sand-400 uppercase tracking-wider"
                style={{ left: idx * cellWidth + 4, top: 5 }}
              >
                {label}
              </div>
            ))}
            {monthLabels.slice(1).map(({ idx }) => (
              <div key={`ml-${idx}`} className="absolute top-0 bottom-0 w-px bg-sand-200" style={{ left: idx * cellWidth }} />
            ))}
          </div>

          {/* Day number row */}
          <div className="flex border-b border-sand-100" style={{ height: 26 }}>
            {days.map((d, i) => {
              const isToday = dateToStr(d) === dateToStr(today);
              const isWeekend = d.getDay() === 0 || d.getDay() === 6;
              const isMonthStart = d.getDate() === 1 && i > 0;
              return (
                <div
                  key={i}
                  className={`flex-shrink-0 flex items-center justify-center text-[10px] font-medium relative
                    ${isToday ? 'text-amber-600 font-bold' : isWeekend ? 'text-sand-500' : 'text-sand-400'}
                  `}
                  style={{ width: cellWidth }}
                >
                  {isToday && <div className="absolute inset-0 bg-amber-50/80" />}
                  {isMonthStart && <div className="absolute left-0 top-0 bottom-0 w-px bg-sand-200" />}
                  <span className="relative z-10">{d.getDate()}</span>
                </div>
              );
            })}
          </div>

          {/* ROW 1: Bookings bar */}
          <div
            className="relative border-b border-sand-100"
            style={{ height: isFullscreen ? 56 : 48 }}
          >
            {/* Row label */}
            <div
              className="absolute left-0 top-0 bottom-0 z-20 flex items-center px-2"
              style={{ background: 'linear-gradient(to right,white 70%,transparent)' }}
            >
              <span className="text-[9px] font-semibold text-sand-400 uppercase tracking-wider whitespace-nowrap">Bookings</span>
            </div>

            {/* Day bg cells */}
            {days.map((d, i) => {
              const isToday = dateToStr(d) === dateToStr(today);
              const isWeekend = d.getDay() === 0 || d.getDay() === 6;
              return (
                <div
                  key={i}
                  className="absolute inset-y-0 border-r border-sand-50/70"
                  style={{
                    left: i * cellWidth,
                    width: cellWidth,
                    background: isToday ? 'rgba(251,191,36,0.07)' : isWeekend ? 'rgba(138,131,120,0.025)' : undefined,
                  }}
                />
              );
            })}

            {/* Today line */}
            {todayIdx >= 0 && todayIdx < totalDays && (
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-amber-400/70 z-20 pointer-events-none"
                style={{ left: todayIdx * cellWidth + cellWidth / 2 - 1 }}
              />
            )}

            {/* Booking segments */}
            {segments.map(({ booking: b, startIdx, width, ciVisible, coVisible }) => {
              const color = CALENDAR_COLORS[b.source];
              const isCurrent = b.check_in <= dateToStr(today) && b.check_out > dateToStr(today);
              return (
                <button
                  key={b.id}
                  onClick={(e) => { e.stopPropagation(); onViewBooking(b); }}
                  onMouseEnter={(e) => handleSegmentHover(e, b)}
                  onMouseLeave={() => setTooltip(null)}
                  className="absolute z-10 group"
                  style={{
                    top: isFullscreen ? 10 : 8,
                    height: `calc(100% - ${isFullscreen ? 20 : 16}px)`,
                    left: startIdx * cellWidth + (ciVisible ? 3 : 0),
                    width: Math.max(width * cellWidth - (ciVisible ? 3 : 0) - (coVisible ? 3 : 0), 12),
                  }}
                >
                  <div
                    className="w-full h-full rounded-md flex items-center overflow-hidden px-2 transition-all duration-150"
                    style={{
                      backgroundColor: color + 'ee',
                      boxShadow: isCurrent
                        ? `0 0 0 1.5px ${color}, 0 2px 8px ${color}35`
                        : `0 1px 3px ${color}30`,
                    }}
                  >
                    {ciVisible && (
                      <div className="absolute left-0 top-0 bottom-0 w-1 rounded-l-md" style={{ backgroundColor: color, filter: 'brightness(0.65)' }} />
                    )}
                    {width >= 3 && (
                      <span className="text-white text-[10px] font-semibold truncate leading-none pl-1 select-none">
                        {b.guest_name.split(' ')[0]}
                      </span>
                    )}
                    {coVisible && (
                      <div className="absolute right-0 top-0 bottom-0 w-1 rounded-r-md" style={{ backgroundColor: color, filter: 'brightness(0.65)' }} />
                    )}
                  </div>
                  {ciVisible && (
                    <div className="absolute -left-0.5 top-1/2 -translate-y-1/2 w-0 h-0 pointer-events-none"
                      style={{ borderTop: '4px solid transparent', borderBottom: '4px solid transparent', borderRight: `5px solid ${color}` }}
                    />
                  )}
                  {coVisible && (
                    <div className="absolute -right-0.5 top-1/2 -translate-y-1/2 w-0 h-0 pointer-events-none"
                      style={{ borderTop: '4px solid transparent', borderBottom: '4px solid transparent', borderLeft: `5px solid ${color}` }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* ROW 2: Availability bar */}
          <div
            className="relative"
            style={{ height: isFullscreen ? 44 : 36 }}
          >
            {/* Row label */}
            <div
              className="absolute left-0 top-0 bottom-0 z-20 flex items-center px-2"
              style={{ background: 'linear-gradient(to right,white 70%,transparent)' }}
            >
              <span className="text-[9px] font-semibold text-sand-400 uppercase tracking-wider whitespace-nowrap">Availability</span>
            </div>

            {/* Today line */}
            {todayIdx >= 0 && todayIdx < totalDays && (
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-amber-400/70 z-20 pointer-events-none"
                style={{ left: todayIdx * cellWidth + cellWidth / 2 - 1 }}
              />
            )}

            {days.map((d, i) => {
              const ds = dateToStr(d);
              const isBooked = bookedDays.has(ds);
              const isToday = ds === dateToStr(today);
              const isWeekend = d.getDay() === 0 || d.getDay() === 6;
              const isPast = d < today;

              return (
                <div
                  key={i}
                  className="absolute inset-y-0 border-r border-white/60 flex items-center justify-center"
                  style={{
                    left: i * cellWidth,
                    width: cellWidth,
                  }}
                >
                  <div
                    className="absolute inset-y-2 inset-x-0.5 rounded-sm transition-colors"
                    style={{
                      background: isBooked
                        ? isToday
                          ? 'rgba(251,191,36,0.15)'
                          : 'rgba(203,213,225,0.6)'
                        : isPast
                        ? 'rgba(138,131,120,0.06)'
                        : isWeekend
                        ? 'rgba(124,154,130,0.18)'
                        : 'rgba(124,154,130,0.1)',
                    }}
                  />
                  {!isBooked && !isPast && (
                    <div
                      className="absolute bottom-2 inset-x-0.5 rounded-sm"
                      style={{
                        height: 3,
                        background: isWeekend ? '#7C9A82' : '#8FB096',
                        opacity: 0.7,
                      }}
                    />
                  )}
                  {isBooked && (
                    <div
                      className="absolute bottom-2 inset-x-0.5 rounded-sm"
                      style={{ height: 3, background: '#cbc5bb', opacity: 0.9 }}
                    />
                  )}
                </div>
              );
            })}

            {/* Availability legend inline */}
            <div className="absolute right-2 bottom-2 flex items-center gap-2">
              <div className="flex items-center gap-1">
                <div className="w-2.5 h-1.5 rounded-sm" style={{ background: '#8FB096', opacity: 0.7 }} />
                <span className="text-[9px] text-sand-400">Free</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-2.5 h-1.5 rounded-sm bg-slate-300/80" />
                <span className="text-[9px] text-sand-400">Taken</span>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Tooltip */}
      {tooltip && (
        <div
          className="pointer-events-none absolute z-50 bg-sand-900 text-white rounded-xl shadow-2xl overflow-hidden"
          style={{
            left: Math.min(Math.max(tooltip.x - 100, 8), (wrapperRef.current?.offsetWidth ?? 300) - 218),
            top: tooltip.y - 10,
            transform: 'translateY(-100%)',
            minWidth: 210,
          }}
        >
          <div className="h-1" style={{ backgroundColor: CALENDAR_COLORS[tooltip.booking.source] }} />
          <div className="px-3 py-2.5">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: CALENDAR_COLORS[tooltip.booking.source] }} />
              <p className="text-xs font-semibold">{tooltip.booking.guest_name}</p>
            </div>
            <p className="text-[11px] text-sand-300">
              {tooltip.booking.check_in} → {tooltip.booking.check_out}
            </p>
            <div className="flex items-center justify-between mt-1.5 pt-1.5 border-t border-sand-700">
              <span className="text-[11px] text-sand-400">
                {tooltip.booking.num_nights}n · {SOURCE_CONFIG[tooltip.booking.source].label}
              </span>
              {tooltip.booking.gross_amount > 0 && (
                <span className="text-[11px] font-semibold text-emerald-400">
                  {formatCurrency(tooltip.booking.gross_amount)}
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );

  if (isFullscreen) {
    return (
      <div className="fixed inset-0 z-50 bg-white flex flex-col" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        {timelineContent}
      </div>
    );
  }

  return (
    <div className="px-4">
      <div className="rounded-xl bg-white border border-sand-200 overflow-hidden" style={{ minHeight: 220 }}>
        {timelineContent}
      </div>
    </div>
  );
}
