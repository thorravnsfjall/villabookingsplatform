import { useState, useMemo } from 'react';
import { Search, Filter, ChevronDown, ChevronUp, Users, Moon, TrendingUp, CalendarDays, ArrowRight } from 'lucide-react';
import { Booking, BookingSource } from '../../lib/types';
import {
  formatShortDate,
  SOURCE_CONFIG,
  STATUS_CONFIG,
  PAYMENT_STATUS_CONFIG,
  CALENDAR_COLORS,
  todayStr,
  addDays,
} from '../../lib/utils';
import { useCurrency } from '../../lib/CurrencyContext';
import AvailabilityTimeline from './AvailabilityTimeline';
import BookingsSummaryBar from './BookingsSummaryBar';
import ChannelMixChart from './ChannelMixChart';
import MonthlySparkline from './MonthlySparkline';

interface Props {
  bookings: Booking[];
  onViewBooking: (b: Booking) => void;
}

const ALL_SOURCES: BookingSource[] = [
  'direct', 'airbnb', 'booking_com', 'agoda', 'referral',
  'whatsapp', 'agent', 'repeat_guest', 'owner', 'maintenance', 'other',
];

type SortKey = 'check_in' | 'created_at' | 'gross_amount' | 'num_nights';
type SortDir = 'asc' | 'desc';

function getRelativeLabel(b: Booking, today: string): { text: string; type: 'active' | 'soon' | 'past' | '' } {
  if (b.check_in <= today && b.check_out > today) return { text: 'In-villa', type: 'active' };
  if (b.check_in === today) return { text: 'Arriving today', type: 'active' };
  if (b.check_out === today) return { text: 'Departing', type: 'soon' };
  const days = Math.round((new Date(b.check_in + 'T00:00:00').getTime() - Date.now()) / 86400000);
  if (days > 0 && days <= 14) return { text: `In ${days}d`, type: 'soon' };
  if (days < 0) return { text: 'Past', type: 'past' };
  return { text: '', type: '' };
}

function MiniDateBar({ checkIn, checkOut }: { checkIn: string; checkOut: string }) {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const totalDays = monthEnd.getDate();

  const ciDate = new Date(checkIn + 'T00:00:00');
  const coDate = new Date(checkOut + 'T00:00:00');
  const s = ciDate < monthStart ? monthStart : ciDate;
  const e = coDate > monthEnd ? monthEnd : coDate;

  if (e <= monthStart || s >= monthEnd) return null;

  const startPct = ((s.getDate() - 1) / totalDays) * 100;
  const widthPct = ((e.getDate() - s.getDate()) / totalDays) * 100;

  return (
    <div className="mt-2 relative">
      <div className="h-1 bg-sand-100 rounded-full overflow-hidden relative">
        <div
          className="absolute h-full rounded-full bg-amber-400"
          style={{ left: `${startPct}%`, width: `${Math.max(widthPct, 4)}%` }}
        />
      </div>
      <p className="text-[9px] text-sand-400 mt-0.5">Position in current month</p>
    </div>
  );
}

export default function BookingList({ bookings, onViewBooking }: Props) {
  const { formatCurrency } = useCurrency();
  const [search, setSearch] = useState('');
  const [filterSource, setFilterSource] = useState<BookingSource | 'all'>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [showFilters, setShowFilters] = useState(false);
  const [showCharts, setShowCharts] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>('check_in');
  const [sortDir, setSortDir] = useState<SortDir>('asc');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const today = todayStr();

  function handleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  }

  const filtered = useMemo(() => {
    let list = [...bookings];
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (b) =>
          b.guest_name.toLowerCase().includes(q) ||
          b.guest_email.toLowerCase().includes(q) ||
          b.guest_phone.includes(q) ||
          (b.guest_nationality || '').toLowerCase().includes(q)
      );
    }
    if (filterSource !== 'all') list = list.filter((b) => b.source === filterSource);
    if (filterStatus !== 'all') list = list.filter((b) => b.status === filterStatus);

    list.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'gross_amount' || sortKey === 'num_nights') {
        cmp = a[sortKey] - b[sortKey];
      } else {
        cmp = a[sortKey].localeCompare(b[sortKey]);
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return list;
  }, [bookings, search, filterSource, filterStatus, sortKey, sortDir]);

  const activeCount = useMemo(
    () => bookings.filter((b) => b.check_in <= today && b.check_out > today && b.status !== 'cancelled').length,
    [bookings, today]
  );

  const upcomingCount = useMemo(
    () =>
      bookings.filter((b) => {
        const days = Math.round((new Date(b.check_in + 'T00:00:00').getTime() - Date.now()) / 86400000);
        return days > 0 && days <= 14 && b.status !== 'cancelled';
      }).length,
    [bookings]
  );

  const hasActiveFilters = filterSource !== 'all' || filterStatus !== 'all';

  function SortIcon({ k }: { k: SortKey }) {
    if (sortKey !== k) return <ChevronDown size={10} className="text-sand-300 ml-0.5" />;
    return sortDir === 'asc'
      ? <ChevronUp size={10} className="text-sand-600 ml-0.5" />
      : <ChevronDown size={10} className="text-sand-600 ml-0.5" />;
  }

  return (
    <div className="space-y-4 pb-6">
      <AvailabilityTimeline bookings={bookings} onViewBooking={onViewBooking} />
      <BookingsSummaryBar bookings={bookings} filteredCount={filtered.length} totalCount={bookings.length} />

      <div className="px-4 flex items-center gap-2">
        <button
          onClick={() => setShowCharts(!showCharts)}
          className={`flex items-center gap-1.5 h-10 px-3 rounded-xl border transition-all flex-shrink-0 text-xs font-medium ${
            showCharts
              ? 'bg-sand-900 border-sand-900 text-white'
              : 'bg-white border-sand-200 text-sand-500 hover:border-sand-300'
          }`}
        >
          <TrendingUp size={13} />
          Charts
        </button>
        <div className="flex-1 flex items-center gap-2 bg-white border border-sand-200 rounded-xl px-3 py-2.5 focus-within:border-sand-400 focus-within:ring-1 focus-within:ring-sand-200 transition-all">
          <Search size={14} className="text-sand-400 flex-shrink-0" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search guests, email, phone..."
            className="flex-1 text-sm text-sand-900 placeholder-sand-400 bg-transparent focus:outline-none"
          />
        </div>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`w-10 h-10 flex items-center justify-center rounded-xl border transition-all flex-shrink-0 ${
            showFilters || hasActiveFilters
              ? 'bg-sand-100 border-sand-300 text-sand-700'
              : 'bg-white border-sand-200 text-sand-500'
          }`}
        >
          <Filter size={15} />
        </button>
      </div>

      {showCharts && (
        <div className="space-y-4">
          <ChannelMixChart bookings={bookings} />
          <MonthlySparkline bookings={bookings} />
        </div>
      )}

      {showFilters && (
        <div className="px-4">
          <div className="bg-white border border-sand-200 rounded-xl p-3 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] font-semibold text-sand-400 uppercase tracking-wider mb-1 block">Channel</label>
                <select
                  value={filterSource}
                  onChange={(e) => setFilterSource(e.target.value as BookingSource | 'all')}
                  className="w-full bg-sand-50 border border-sand-200 rounded-xl px-3 py-2 text-xs text-sand-900 focus:outline-none"
                >
                  <option value="all">All Channels</option>
                  {ALL_SOURCES.map((s) => (
                    <option key={s} value={s}>{SOURCE_CONFIG[s].label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-semibold text-sand-400 uppercase tracking-wider mb-1 block">Status</label>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="w-full bg-sand-50 border border-sand-200 rounded-xl px-3 py-2 text-xs text-sand-900 focus:outline-none"
                >
                  <option value="all">All Status</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="pending">Pending</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="blocked">Blocked</option>
                </select>
              </div>
            </div>
            {hasActiveFilters && (
              <button
                onClick={() => { setFilterSource('all'); setFilterStatus('all'); }}
                className="text-xs text-sand-700 font-medium"
              >
                Clear filters
              </button>
            )}
          </div>
        </div>
      )}

      <div className="px-4 flex items-center justify-between">
        <p className="text-xs text-sand-400">
          <span className="font-semibold text-sand-700">{filtered.length}</span> booking{filtered.length !== 1 ? 's' : ''}
          {search || hasActiveFilters ? ' (filtered)' : ''}
        </p>
        <div className="flex items-center gap-2">
          {activeCount > 0 && (
            <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              {activeCount} in-villa
            </span>
          )}
          {upcomingCount > 0 && (
            <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
              {upcomingCount} arriving soon
            </span>
          )}
        </div>
      </div>

      <div className="px-4">
        <div className="bg-white rounded-xl border border-sand-200 overflow-hidden">
          <div className="grid grid-cols-[1fr_auto_auto_auto] border-b border-sand-100 bg-sand-50/80">
            <button
              onClick={() => handleSort('check_in')}
              className="flex items-center gap-1 px-4 py-2.5 text-[11px] font-semibold text-sand-500 uppercase tracking-wider text-left hover:text-sand-700 transition-colors"
            >
              Guest / Dates <SortIcon k="check_in" />
            </button>
            <button
              onClick={() => handleSort('num_nights')}
              className="flex items-center gap-0.5 px-3 py-2.5 text-[11px] font-semibold text-sand-500 uppercase tracking-wider hover:text-sand-700 transition-colors"
              title="Nights"
            >
              <Moon size={11} /><SortIcon k="num_nights" />
            </button>
            <button
              onClick={() => handleSort('gross_amount')}
              className="flex items-center gap-0.5 px-3 py-2.5 text-[11px] font-semibold text-sand-500 uppercase tracking-wider hover:text-sand-700 transition-colors"
              title="Revenue"
            >
              <TrendingUp size={11} /><SortIcon k="gross_amount" />
            </button>
            <div className="px-4 py-2.5 text-[11px] font-semibold text-sand-500 uppercase tracking-wider">
              Status
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="text-center py-16">
              <Users size={28} className="text-sand-200 mx-auto mb-3" />
              <p className="text-sm text-sand-400">No bookings found</p>
              {(search || hasActiveFilters) && (
                <button
                  onClick={() => { setSearch(''); setFilterSource('all'); setFilterStatus('all'); }}
                  className="mt-2 text-xs text-sand-700 font-medium"
                >
                  Clear search & filters
                </button>
              )}
            </div>
          ) : (
            filtered.map((b, idx) => {
              const src = SOURCE_CONFIG[b.source];
              const status = STATUS_CONFIG[b.status];
              const pmt = PAYMENT_STATUS_CONFIG[b.payment_status];
              const rel = getRelativeLabel(b, today);
              const color = CALENDAR_COLORS[b.source];
              const isActive = b.check_in <= today && b.check_out > today && b.status !== 'cancelled';
              const isExpanded = expandedId === b.id;
              const isLast = idx === filtered.length - 1;
              const isEven = idx % 2 === 0;
              const arrivesThisWeek = b.check_in >= today && b.check_in <= addDays(today, 7) && b.status !== 'cancelled';

              return (
                <div
                  key={b.id}
                  className={`${!isLast ? 'border-b border-sand-100' : ''} transition-all`}
                  style={isActive ? {
                    boxShadow: `inset 3px 0 0 ${color}`,
                  } : undefined}
                >
                  <button
                    onClick={() => setExpandedId(isExpanded ? null : b.id)}
                    className={`w-full grid grid-cols-[1fr_auto_auto_auto] items-center transition-colors text-left
                      ${isActive
                        ? 'bg-emerald-50/60'
                        : isEven
                        ? 'bg-sand-50/40 hover:bg-sand-50/80'
                        : 'bg-white hover:bg-sand-50/60'
                      }
                    `}
                  >
                    <div className="flex items-center gap-3 px-4 py-3.5 min-w-0">
                      <div
                        className="w-[3px] self-stretch rounded-full flex-shrink-0"
                        style={{ backgroundColor: color, minHeight: 36 }}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-semibold text-sand-900 truncate">{b.guest_name}</p>
                          {rel.type === 'active' && (
                            <span className="text-[9px] font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded-full uppercase tracking-wide flex-shrink-0 animate-pulse">
                              {rel.text}
                            </span>
                          )}
                          {rel.type === 'soon' && (
                            <span className="text-[9px] font-bold text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded-full uppercase tracking-wide flex-shrink-0">
                              {rel.text}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-[10px] font-semibold" style={{ color }}>{src.label}</span>
                          <span className="text-sand-300">·</span>
                          <CalendarDays size={10} className="text-sand-300" />
                          <span className="text-[10px] text-sand-400">
                            {formatShortDate(b.check_in)} – {formatShortDate(b.check_out)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="px-3 py-3.5 text-center">
                      <p className="text-sm font-semibold text-sand-700">{b.num_nights}</p>
                      <p className="text-[10px] text-sand-400">nts</p>
                    </div>

                    <div className="px-3 py-3.5 text-right">
                      {b.gross_amount > 0 ? (
                        <>
                          <p className="text-sm font-semibold text-sand-900">{formatCurrency(b.gross_amount)}</p>
                          {b.net_revenue > 0 && b.net_revenue !== b.gross_amount && (
                            <p className="text-[10px] text-emerald-600">{formatCurrency(b.net_revenue)} net</p>
                          )}
                        </>
                      ) : (
                        <p className="text-sm text-sand-300">—</p>
                      )}
                    </div>

                    <div className="px-4 py-3.5 flex items-center gap-2">
                      <div className="flex flex-col items-end gap-1">
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${status.bg} ${status.color}`}>
                          {status.label}
                        </span>
                        {b.source !== 'maintenance' && b.source !== 'owner' && (
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${pmt.bg} ${pmt.color}`}>
                            {pmt.label}
                          </span>
                        )}
                      </div>
                      <ChevronDown
                        size={14}
                        className={`text-sand-300 flex-shrink-0 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}
                      />
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="px-4 pb-4 pt-1 border-t border-sand-100" style={{ backgroundColor: isActive ? '#faf9f730' : '#f8f6f3' }}>
                      <MiniDateBar checkIn={b.check_in} checkOut={b.check_out} />

                      <div className="grid grid-cols-2 gap-2.5 mt-3 mb-3">
                        <div className="bg-white rounded-xl p-3 border border-sand-100">
                          <p className="text-[10px] font-semibold text-sand-400 uppercase tracking-wider mb-1.5">Guest</p>
                          <p className="text-xs font-medium text-sand-800 truncate">{b.guest_email || '—'}</p>
                          <p className="text-xs text-sand-500">{b.guest_phone || '—'}</p>
                          {b.guest_nationality && (
                            <p className="text-xs text-sand-500">{b.guest_nationality}</p>
                          )}
                          {b.num_guests > 0 && (
                            <p className="text-xs text-sand-400 mt-1">{b.num_guests} guest{b.num_guests !== 1 ? 's' : ''}</p>
                          )}
                        </div>
                        <div className="bg-white rounded-xl p-3 border border-sand-100">
                          <p className="text-[10px] font-semibold text-sand-400 uppercase tracking-wider mb-1.5">Financials</p>
                          <div className="space-y-0.5">
                            <div className="flex justify-between text-xs">
                              <span className="text-sand-500">{b.num_nights}n × {formatCurrency(b.nightly_rate)}</span>
                              <span className="text-sand-700 font-medium">{formatCurrency(b.nightly_rate * b.num_nights)}</span>
                            </div>
                            {b.cleaning_fee > 0 && (
                              <div className="flex justify-between text-xs">
                                <span className="text-sand-500">Cleaning</span>
                                <span className="text-sand-700">{formatCurrency(b.cleaning_fee)}</span>
                              </div>
                            )}
                            {b.ota_fee_amount > 0 && (
                              <div className="flex justify-between text-xs">
                                <span className="text-sand-500">OTA fee</span>
                                <span className="text-red-500">−{formatCurrency(b.ota_fee_amount)}</span>
                              </div>
                            )}
                            <div className="flex justify-between text-xs pt-1 border-t border-sand-100 mt-1">
                              <span className="font-semibold text-sand-700">Net</span>
                              <span className="font-semibold text-emerald-600">{formatCurrency(b.net_revenue)}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {arrivesThisWeek && (
                        <div className="bg-amber-50 rounded-xl p-3 border border-amber-100 mb-3">
                          <div className="flex items-center gap-2">
                            <CalendarDays size={13} className="text-amber-500 flex-shrink-0" />
                            <p className="text-xs font-semibold text-amber-700">
                              Arriving {b.check_in === today ? 'today' : formatShortDate(b.check_in)}
                            </p>
                          </div>
                        </div>
                      )}

                      {b.notes && (
                        <div className="bg-amber-50 rounded-xl p-3 border border-amber-100 mb-3">
                          <p className="text-[10px] font-semibold text-amber-600 uppercase tracking-wider mb-1">Notes</p>
                          <p className="text-xs text-sand-700">{b.notes}</p>
                        </div>
                      )}
                      <button
                        onClick={() => onViewBooking(b)}
                        className="w-full py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                        style={{ backgroundColor: color, color: 'white' }}
                        onMouseEnter={(e) => (e.currentTarget.style.filter = 'brightness(0.9)')}
                        onMouseLeave={(e) => (e.currentTarget.style.filter = '')}
                      >
                        Open Full Booking
                        <ArrowRight size={14} />
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
