import { useMemo } from 'react';
import { Percent, DollarSign, TrendingUp, Users, CalendarCheck, AlertTriangle, ArrowRight, Wifi, Home, Wrench } from 'lucide-react';
import { AreaChart, Area, ResponsiveContainer, Tooltip, XAxis } from 'recharts';
import { Booking } from '../../lib/types';
import { useMetrics } from '../../hooks/useMetrics';
import MetricCard from './MetricCard';
import { formatPercent, formatShortDate, SOURCE_CONFIG, PAYMENT_STATUS_CONFIG, CALENDAR_COLORS } from '../../lib/utils';
import { useCurrency } from '../../lib/CurrencyContext';

interface Props {
  bookings: Booking[];
  onViewBooking: (b: Booking) => void;
  onViewAlerts: () => void;
}

function PipelineBar({ pipeline }: { pipeline: { pending: number; confirmed: number; inHouse: number; completed: number } }) {
  const total = pipeline.pending + pipeline.confirmed + pipeline.inHouse + pipeline.completed;
  if (total === 0) return null;
  const stages = [
    { label: 'Pending', count: pipeline.pending, color: '#d4a574', bg: 'bg-amber-50' },
    { label: 'Confirmed', count: pipeline.confirmed, color: '#7C9A82', bg: 'bg-emerald-50' },
    { label: 'In-House', count: pipeline.inHouse, color: '#5b8a6a', bg: 'bg-emerald-50' },
    { label: 'Completed', count: pipeline.completed, color: '#b8b0a2', bg: 'bg-sand-50' },
  ];

  return (
    <div className="rounded-xl bg-white border border-sand-100 shadow-card p-4">
      <p className="text-[11px] font-medium text-sand-400 uppercase tracking-wider mb-3">Booking Pipeline</p>
      <div className="flex gap-0.5 h-2.5 rounded-full overflow-hidden bg-sand-100 mb-3">
        {stages.map((s) => s.count > 0 && (
          <div
            key={s.label}
            className="h-full transition-all duration-500 first:rounded-l-full last:rounded-r-full"
            style={{ width: `${(s.count / total) * 100}%`, backgroundColor: s.color }}
          />
        ))}
      </div>
      <div className="grid grid-cols-4 gap-2">
        {stages.map((s) => (
          <div key={s.label} className="text-center">
            <p className="text-lg font-light text-sand-900">{s.count}</p>
            <p className="text-[10px] text-sand-400 font-medium">{s.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function ForwardOccupancyBars({ data }: { data: { period: string; occupancy: number; bookedDays: number; days: number }[] }) {
  return (
    <div className="rounded-xl bg-white border border-sand-100 shadow-card p-4">
      <p className="text-[11px] font-medium text-sand-400 uppercase tracking-wider mb-3">Forward Occupancy</p>
      <div className="space-y-3">
        {data.map((d) => (
          <div key={d.period}>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-sand-600 font-medium">{d.period}</span>
              <span className={`text-xs font-semibold ${d.occupancy >= 70 ? 'text-emerald-700' : d.occupancy >= 40 ? 'text-amber-700' : 'text-red-500'}`}>
                {d.occupancy.toFixed(0)}%
              </span>
            </div>
            <div className="h-1.5 bg-sand-100 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${Math.min(100, d.occupancy)}%`,
                  background: d.occupancy >= 70
                    ? 'linear-gradient(90deg, #7C9A82, #5b8a6a)'
                    : d.occupancy >= 40
                    ? 'linear-gradient(90deg, #d4a574, #c08c5a)'
                    : 'linear-gradient(90deg, #ef4444, #dc2626)',
                }}
              />
            </div>
            <p className="text-[10px] text-sand-400 mt-0.5">{d.bookedDays} of {d.days} days booked</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Dashboard({ bookings, onViewBooking, onViewAlerts }: Props) {
  const { formatCurrency } = useCurrency();
  const {
    overallStats,
    channelMetrics,
    alerts,
    upcomingArrivals,
    upcomingDepartures,
    currentGuest,
    currentMonthOccupancy,
    nextMonthOccupancy,
    monthlyRevenue,
    momDeltas,
    pipelineSummary,
    forwardOccupancy,
    monthlyOccupancy,
  } = useMetrics(bookings);

  const errorAlerts = alerts.filter((a) => a.type === 'error');

  const revenueSparkData = useMemo(
    () => monthlyRevenue.slice(-6).map((m) => m.net),
    [monthlyRevenue]
  );
  const occupancySparkData = useMemo(
    () => monthlyOccupancy.slice(-6).map((m) => m.occupancy),
    [monthlyOccupancy]
  );
  const nightsSparkData = useMemo(
    () => monthlyRevenue.slice(-6).map((m) => m.nights),
    [monthlyRevenue]
  );

  const revenueChartData = useMemo(
    () => monthlyRevenue.slice(-8).map((m) => ({
      month: new Date(m.month + '-01T00:00:00').toLocaleDateString('en-US', { month: 'short' }),
      net: m.net,
      gross: m.gross,
    })),
    [monthlyRevenue]
  );

  return (
    <div className="space-y-5 pb-2">
      {currentGuest ? (
        <div className="rounded-xl bg-emerald-50/60 border border-emerald-200/60 p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center">
              <Home size={18} className="text-emerald-600" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-medium text-emerald-600 uppercase tracking-widest">Currently In-Villa</p>
              <p className="text-sand-900 font-semibold text-sm truncate">{currentGuest.guest_name}</p>
              <p className="text-xs text-sand-500">
                Checkout {formatShortDate(currentGuest.check_out)} &middot; {currentGuest.num_guests} guest{currentGuest.num_guests !== 1 ? 's' : ''}
              </p>
            </div>
            <button onClick={() => onViewBooking(currentGuest)} className="text-emerald-600">
              <ArrowRight size={18} />
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-xl bg-white border border-sand-100 shadow-card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sand-100 flex items-center justify-center">
              <Wifi size={18} className="text-sand-400" />
            </div>
            <div>
              <p className="text-[10px] font-medium text-sand-400 uppercase tracking-widest">Villa Status</p>
              <p className="text-sand-900 font-semibold text-sm">Available</p>
              {upcomingArrivals.length > 0 && (
                <p className="text-xs text-sand-500">
                  Next: {upcomingArrivals[0].guest_name} on {formatShortDate(upcomingArrivals[0].check_in)}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {errorAlerts.length > 0 && (
        <button
          onClick={onViewAlerts}
          className="w-full rounded-xl bg-red-50/60 border border-red-200/60 p-3.5 text-left"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-red-100 flex items-center justify-center flex-shrink-0">
              <AlertTriangle size={16} className="text-red-500" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-red-600 font-semibold text-sm">
                {errorAlerts.length} issue{errorAlerts.length !== 1 ? 's' : ''} need attention
              </p>
              <p className="text-xs text-sand-400 truncate">{errorAlerts[0].message}</p>
            </div>
            <ArrowRight size={16} className="text-red-500 flex-shrink-0" />
          </div>
        </button>
      )}

      <div>
        <h2 className="text-[11px] font-medium text-sand-400 uppercase tracking-wider mb-3">This Month</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <MetricCard
            label="Occupancy"
            value={formatPercent(currentMonthOccupancy)}
            sub={`Next month ${formatPercent(nextMonthOccupancy)}`}
            icon={<Percent size={16} />}
            accent
            delta={momDeltas.occupancyDelta}
            sparkData={occupancySparkData}
          />
          <MetricCard
            label="Net Revenue"
            value={formatCurrency(overallStats.netRevenue)}
            sub={`Gross ${formatCurrency(overallStats.grossRevenue)}`}
            icon={<DollarSign size={16} />}
            delta={momDeltas.revenueDelta}
            sparkData={revenueSparkData}
          />
          <MetricCard
            label="Avg Daily Rate"
            value={formatCurrency(overallStats.adr)}
            sub={`RevPAR ${formatCurrency(overallStats.revpar)}`}
            icon={<TrendingUp size={16} />}
            delta={momDeltas.adrDelta}
          />
          <MetricCard
            label="Total Bookings"
            value={String(overallStats.totalBookings)}
            sub={`Avg stay ${overallStats.avgLengthOfStay.toFixed(1)} nights`}
            icon={<Users size={16} />}
            delta={momDeltas.bookingsDelta}
            sparkData={nightsSparkData}
            sparkColor="#3b82f6"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {revenueChartData.length > 1 && (
          <div className="lg:col-span-2 rounded-xl bg-white border border-sand-100 shadow-card p-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold text-sand-800">Revenue Trend</h3>
              <span className="text-[10px] text-sand-400 uppercase tracking-wider font-medium">Net Revenue</span>
            </div>
            <div className="h-36 -mx-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenueChartData} margin={{ top: 4, right: 4, bottom: 0, left: 4 }}>
                  <defs>
                    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#7C9A82" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#7C9A82" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#b8b0a2' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ borderRadius: 12, border: '1px solid #e8e4dd', fontSize: 12, padding: '8px 12px', backgroundColor: '#faf9f7' }}
                    formatter={(value) => [formatCurrency(Number(value)), 'Net']}
                    labelStyle={{ fontWeight: 600, color: '#2d2822', marginBottom: 4 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="net"
                    stroke="#7C9A82"
                    strokeWidth={2}
                    fill="url(#revGrad)"
                    dot={false}
                    activeDot={{ r: 4, fill: '#7C9A82', stroke: '#fff', strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        <div className="space-y-4">
          <PipelineBar pipeline={pipelineSummary} />
          <ForwardOccupancyBars data={forwardOccupancy} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {upcomingArrivals.length > 0 && (
          <div>
            <h2 className="text-[11px] font-medium text-sand-400 uppercase tracking-wider mb-3">Upcoming Arrivals (7 days)</h2>
            <div className="space-y-2">
              {upcomingArrivals.slice(0, 3).map((b) => {
                const src = SOURCE_CONFIG[b.source];
                const pmt = PAYMENT_STATUS_CONFIG[b.payment_status];
                return (
                  <button
                    key={b.id}
                    onClick={() => onViewBooking(b)}
                    className="w-full rounded-xl bg-white border border-sand-100 shadow-card p-3.5 text-left hover:shadow-card-hover transition-shadow"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-1.5 h-10 rounded-full ${src.dot} flex-shrink-0`} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sand-900 font-semibold text-sm truncate">{b.guest_name}</p>
                          <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${pmt.bg} ${pmt.color} flex-shrink-0`}>{pmt.label}</span>
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <CalendarCheck size={11} className="text-sand-400" />
                          <p className="text-xs text-sand-500">{formatShortDate(b.check_in)} &rarr; {formatShortDate(b.check_out)} &middot; {b.num_nights}n</p>
                        </div>
                        <div className="flex items-center justify-between mt-1">
                          <span className={`text-[10px] font-medium ${src.color}`}>{src.label}</span>
                          <span className="text-xs font-semibold text-sand-900">{formatCurrency(b.gross_amount)}</span>
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {upcomingDepartures.length > 0 && (
          <div>
            <h2 className="text-[11px] font-medium text-sand-400 uppercase tracking-wider mb-3">Upcoming Departures (7 days)</h2>
            <div className="space-y-2">
              {upcomingDepartures.slice(0, 2).map((b) => (
                <button
                  key={b.id}
                  onClick={() => onViewBooking(b)}
                  className="w-full rounded-xl bg-white border border-sand-100 shadow-card p-3.5 text-left hover:shadow-card-hover transition-shadow"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sand-900 font-semibold text-sm">{b.guest_name}</p>
                      <p className="text-xs text-sand-500">Checkout {formatShortDate(b.check_out)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-semibold text-sand-900">{formatCurrency(b.net_revenue)}</p>
                      <p className="text-[10px] text-sand-400">net rev</p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {channelMetrics.length > 0 && (
        <div>
          <h2 className="text-[11px] font-medium text-sand-400 uppercase tracking-wider mb-3">Channel Performance</h2>
          <div className="rounded-xl bg-white border border-sand-100 shadow-card overflow-hidden">
            {channelMetrics
              .filter((c) => c.source !== 'owner' && c.grossRevenue > 0)
              .slice(0, 5)
              .map((c, i, arr) => {
                const src = SOURCE_CONFIG[c.source];
                const color = CALENDAR_COLORS[c.source];
                const maxRev = arr[0].grossRevenue;
                const barWidth = maxRev > 0 ? (c.grossRevenue / maxRev) * 100 : 0;
                return (
                  <div key={c.source} className={`p-3.5 ${i < arr.length - 1 ? 'border-b border-sand-100' : ''}`}>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />
                        <span className="text-sm font-medium text-sand-800">{src.label}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-sm font-semibold text-sand-900">{formatCurrency(c.netRevenue)}</span>
                        <span className="text-[10px] text-sand-400 ml-1">net</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex-1 h-1.5 bg-sand-100 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{ width: `${barWidth}%`, backgroundColor: color }}
                        />
                      </div>
                      <span className="text-[10px] text-sand-400 flex-shrink-0">
                        {c.bookings} bkg &middot; {formatCurrency(c.adr)}/n
                      </span>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {bookings.some(b => b.source === 'maintenance' && b.check_in >= new Date().toISOString().split('T')[0]) && (
        <div className="pb-2">
          <div className="rounded-xl bg-white border border-sand-100 shadow-card p-3.5">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-sand-100 flex items-center justify-center">
                <Wrench size={15} className="text-sand-500" />
              </div>
              <div>
                <p className="text-xs font-semibold text-sand-700">Maintenance Scheduled</p>
                <p className="text-[11px] text-sand-400">
                  {bookings
                    .filter(b => b.source === 'maintenance' && b.check_in >= new Date().toISOString().split('T')[0])
                    .map(b => `${formatShortDate(b.check_in)} → ${formatShortDate(b.check_out)}`)
                    .join(', ')}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
