import { useMemo, useState } from 'react';
import { TrendingUp, TrendingDown, DollarSign, ZoomIn } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, BarChart, Bar, Cell } from 'recharts';
import { Booking } from '../../lib/types';
import { useMetrics } from '../../hooks/useMetrics';
import { formatPercent } from '../../lib/utils';
import { useCurrency } from '../../lib/CurrencyContext';
import ChannelComparisonTable from './ChannelComparisonTable';

interface Props {
  bookings: Booking[];
}

function StatRow({ label, value, sub, highlight }: { label: string; value: string; sub?: string; highlight?: boolean }) {
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-sand-100 last:border-0">
      <span className="text-sm text-sand-500">{label}</span>
      <div className="text-right">
        <span className={`text-sm font-semibold ${highlight ? 'text-emerald-600' : 'text-sand-900'}`}>{value}</span>
        {sub && <p className="text-[10px] text-sand-400">{sub}</p>}
      </div>
    </div>
  );
}

const ZOOM_OPTIONS = [
  { label: 'Full', value: 0 },
  { label: 'Top 20%', value: 20 },
  { label: 'Top 10%', value: 10 },
];

function WaterfallChart({ gross, otaFees, paymentFees, discounts, net }: {
  gross: number; otaFees: number; paymentFees: number; discounts: number; net: number;
}) {
  const { formatCurrency, formatCompact } = useCurrency();
  const [zoomPercent, setZoomPercent] = useState(0);
  const [customInput, setCustomInput] = useState('');
  const [customActive, setCustomActive] = useState(false);

  function applyCustom() {
    const v = parseFloat(customInput);
    if (!isNaN(v) && v > 0 && v < 100) {
      setZoomPercent(v);
      setCustomActive(true);
    }
  }

  function selectPreset(value: number) {
    setZoomPercent(value);
    setCustomActive(false);
    setCustomInput('');
  }

  const steps = [
    { name: 'Gross', value: gross, color: '#6B8F9E', isTotal: true },
    { name: 'OTA Fees', value: -otaFees, color: '#ef4444', isTotal: false },
    { name: 'Pay Fees', value: -paymentFees, color: '#f97316', isTotal: false },
    { name: 'Discounts', value: -discounts, color: '#f59e0b', isTotal: false },
    { name: 'Net', value: net, color: '#7C9A82', isTotal: true },
  ];

  let running = 0;
  const data = steps.map((s) => {
    if (s.isTotal) {
      const result = { name: s.name, base: 0, value: s.value, color: s.color };
      running = s.value;
      return result;
    }
    const base = running + s.value;
    const result = { name: s.name, base: Math.min(running, base), value: Math.abs(s.value), color: s.color };
    running = base;
    return result;
  });

  const maxValue = Math.max(gross, net);
  const yMin = zoomPercent > 0 ? maxValue * (1 - zoomPercent / 100) : 0;

  const adjustedData = data.map((d) => {
    const clampedBase = Math.max(0, d.base - yMin);
    const top = d.base + d.value;
    const clampedTop = Math.max(0, top - yMin);
    return {
      ...d,
      base: clampedBase,
      value: Math.max(0, clampedTop - clampedBase),
      origValue: d.value,
    };
  });

  return (
    <div className="rounded-xl bg-white border border-sand-200 p-4">
      <div className="flex items-center justify-between mb-3 gap-2 flex-wrap">
        <h3 className="text-sm font-semibold text-sand-900">Revenue Waterfall</h3>
        <div className="flex items-center gap-1 flex-wrap">
          <ZoomIn size={12} className="text-sand-400 mr-0.5" />
          {ZOOM_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => selectPreset(opt.value)}
              className={`px-2 py-0.5 rounded-md text-[10px] font-semibold transition-colors ${
                !customActive && zoomPercent === opt.value
                  ? 'bg-sand-800 text-white'
                  : 'bg-sand-100 text-sand-500 hover:bg-sand-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
          <div className="flex items-center gap-0.5 ml-1">
            <input
              type="number"
              min="1"
              max="99"
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && applyCustom()}
              placeholder="%"
              className={`w-10 text-center text-[10px] font-semibold border rounded-md py-0.5 outline-none transition-colors ${
                customActive
                  ? 'border-sand-600 bg-sand-800 text-white'
                  : 'border-sand-200 bg-sand-50 text-sand-600 focus:border-sand-400'
              }`}
            />
            <button
              onClick={applyCustom}
              className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-sand-100 text-sand-500 hover:bg-sand-200 transition-colors"
            >
              Go
            </button>
          </div>
        </div>
      </div>
      {zoomPercent > 0 && (
        <p className="text-[10px] text-sand-400 mb-2">
          Showing top {zoomPercent}% — Y-axis starts at {formatCompact(yMin)}
        </p>
      )}
      <div className="h-44 -mx-1">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={adjustedData} margin={{ top: 8, right: 4, bottom: 0, left: -16 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#ede9e3" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#a09a92' }} axisLine={false} tickLine={false} />
            <YAxis
              tick={{ fontSize: 9, fill: '#cbc5bb' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => formatCompact(v + yMin)}
            />
            <Tooltip
              contentStyle={{ borderRadius: 12, border: '1px solid #e8e4dd', fontSize: 12, padding: '8px 12px' }}
              formatter={(_: any, __: any, props: any) => [formatCurrency(Number(props?.payload?.origValue ?? props?.payload?.value ?? 0)), '']}
            />
            <Bar dataKey="base" stackId="stack" fill="transparent" />
            <Bar dataKey="value" stackId="stack" radius={[4, 4, 0, 0]} animationDuration={600}>
              {adjustedData.map((entry, index) => (
                <Cell key={index} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function StackedRevenueChart({ data, sources }: {
  data: any[];
  sources: { source: string; color: string; label: string }[];
}) {
  const { formatCurrency, formatCompact } = useCurrency();
  if (data.length < 2) return null;
  return (
    <div className="rounded-xl bg-white border border-sand-200 p-4">
      <h3 className="text-sm font-semibold text-sand-900 mb-1">Revenue by Channel</h3>
      <p className="text-[10px] text-sand-400 mb-3">Monthly net revenue stacked by source</p>
      <div className="h-48 -mx-1">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: -16 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#ede9e3" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#a09a92' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 9, fill: '#cbc5bb' }} axisLine={false} tickLine={false} tickFormatter={(v) => formatCompact(v)} />
            <Tooltip
              contentStyle={{ borderRadius: 12, border: '1px solid #e8e4dd', fontSize: 12, padding: '8px 12px' }}
              formatter={(value: any, name: any) => {
                const src = sources.find((s) => s.source === name);
                return [formatCurrency(Number(value)), src?.label || name];
              }}
            />
            {sources.map((s) => (
              <Area
                key={s.source}
                type="monotone"
                dataKey={s.source}
                stackId="1"
                stroke={s.color}
                fill={s.color}
                fillOpacity={0.6}
                strokeWidth={1.5}
              />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <div className="flex flex-wrap gap-3 mt-2 pt-2 border-t border-sand-100">
        {sources.filter((s) => data.some((d) => (d[s.source] as number) > 0)).map((s) => (
          <div key={s.source} className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.color }} />
            <span className="text-[10px] text-sand-500">{s.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function RevenueView({ bookings }: Props) {
  const { formatCurrency } = useCurrency();
  const {
    overallStats, channelMetrics, monthlyRevenue,
    trailing30Occupancy, trailing90Occupancy,
    monthlyRevenueByChannel, channelSourcesForChart, momDeltas,
  } = useMetrics(bookings);

  const directMetrics = channelMetrics.find((c) => c.source === 'direct');
  const otaMetrics = channelMetrics.filter((c) => ['airbnb', 'booking_com', 'agoda'].includes(c.source));
  const otaTotalFees = otaMetrics.reduce((s, c) => s + c.totalFees, 0);
  const otaTotalGross = otaMetrics.reduce((s, c) => s + c.grossRevenue, 0);
  const directAdvantage = directMetrics && otaMetrics.length > 0
    ? ((directMetrics.netRevenue / Math.max(1, directMetrics.grossRevenue)) -
       (otaMetrics.reduce((s, c) => s + c.netRevenue, 0) / Math.max(1, otaTotalGross))) * 100
    : null;

  const top3Months = useMemo(() => [...monthlyRevenue].sort((a, b) => b.net - a.net).slice(0, 3), [monthlyRevenue]);

  const totalOtaFees = useMemo(
    () => bookings.filter((b) => b.status !== 'cancelled').reduce((s, b) => s + b.ota_fee_amount, 0),
    [bookings]
  );
  const totalPaymentFees = useMemo(
    () => bookings.filter((b) => b.status !== 'cancelled').reduce((s, b) => s + b.payment_fee_amount, 0),
    [bookings]
  );
  const totalDiscounts = useMemo(
    () => bookings.filter((b) => b.status !== 'cancelled').reduce((s, b) => s + b.discount_amount, 0),
    [bookings]
  );

  return (
    <div className="space-y-5 pb-2">
      <div className="mx-4 rounded-2xl bg-gradient-to-br from-emerald-50 to-white border border-emerald-200 p-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[11px] font-semibold text-emerald-600 uppercase tracking-widest">Net Revenue</p>
            <p className="text-4xl font-bold text-sand-900 mt-1">{formatCurrency(overallStats.netRevenue)}</p>
            <div className="flex items-center gap-2 mt-1">
              <p className="text-sm text-sand-500">from {formatCurrency(overallStats.grossRevenue)} gross</p>
              {momDeltas.revenueDelta !== 0 && (
                <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                  momDeltas.revenueDelta > 0 ? 'text-emerald-700 bg-emerald-100' : 'text-red-600 bg-red-100'
                }`}>
                  {momDeltas.revenueDelta > 0 ? '+' : ''}{momDeltas.revenueDelta.toFixed(1)}% MoM
                </span>
              )}
            </div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 flex items-center justify-center">
            <DollarSign size={22} className="text-emerald-600" />
          </div>
        </div>
        <div className="flex items-center gap-4 mt-4 pt-4 border-t border-emerald-100">
          <div>
            <p className="text-[10px] text-sand-400 uppercase tracking-wider">Fees Deducted</p>
            <p className="text-sm font-semibold text-red-500">{formatCurrency(overallStats.totalFees)}</p>
          </div>
          <div>
            <p className="text-[10px] text-sand-400 uppercase tracking-wider">Add-on Rev</p>
            <p className="text-sm font-semibold text-amber-600">{formatCurrency(overallStats.addonRevenue)}</p>
          </div>
          <div>
            <p className="text-[10px] text-sand-400 uppercase tracking-wider">Avg/Booking</p>
            <p className="text-sm font-semibold text-sand-900">
              {formatCurrency(overallStats.totalBookings > 0 ? overallStats.netRevenue / overallStats.totalBookings : 0)}
            </p>
          </div>
        </div>
      </div>

      <div className="px-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
        {overallStats.grossRevenue > 0 && (
          <WaterfallChart
            gross={overallStats.grossRevenue}
            otaFees={totalOtaFees}
            paymentFees={totalPaymentFees}
            discounts={totalDiscounts}
            net={overallStats.netRevenue}
          />
        )}

        {monthlyRevenueByChannel.length > 1 && (
          <StackedRevenueChart data={monthlyRevenueByChannel} sources={channelSourcesForChart} />
        )}
      </div>

      <div className="px-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div>
          <h2 className="text-[11px] font-semibold text-sand-400 uppercase tracking-wider mb-3">Performance KPIs</h2>
          <div className="rounded-xl bg-white border border-sand-200 p-4 space-y-0">
            <StatRow label="Occupancy (This Month)" value={formatPercent(overallStats.occupancyRate)} />
            <StatRow label="Occupancy (30 days)" value={formatPercent(trailing30Occupancy)} />
            <StatRow label="Occupancy (90 days)" value={formatPercent(trailing90Occupancy)} />
            <StatRow label="Average Daily Rate" value={formatCurrency(overallStats.adr)} />
            <StatRow label="RevPAR" value={formatCurrency(overallStats.revpar)} sub="Revenue Per Available Room" />
            <StatRow label="Avg Length of Stay" value={`${overallStats.avgLengthOfStay.toFixed(1)} nights`} />
            <StatRow label="Total Bookings" value={String(overallStats.totalBookings)} />
            <StatRow label="Total Nights Sold" value={String(overallStats.totalNights)} />
          </div>
        </div>

        {top3Months.length > 0 && (
          <div>
            <h2 className="text-[11px] font-semibold text-sand-400 uppercase tracking-wider mb-3">Top Revenue Months</h2>
            <div className="rounded-xl bg-white border border-sand-200 overflow-hidden">
              {top3Months.map((m, i) => {
                const label = new Date(m.month + '-01T00:00:00').toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
                return (
                  <div key={m.month} className={`flex items-center justify-between p-4 ${i < top3Months.length - 1 ? 'border-b border-sand-100' : ''}`}>
                    <div className="flex items-center gap-3">
                      <span className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold ${
                        i === 0 ? 'bg-amber-100 text-amber-700' : 'bg-sand-100 text-sand-500'
                      }`}>{i + 1}</span>
                      <div>
                        <p className="text-sm font-medium text-sand-900">{label}</p>
                        <p className="text-xs text-sand-400">{m.nights} nights sold</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-emerald-600">{formatCurrency(m.net)}</p>
                      <p className="text-[10px] text-sand-400">{formatCurrency(m.gross)} gross</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {directAdvantage !== null && Math.abs(directAdvantage) > 0.5 && (
        <div className={`mx-4 rounded-xl border p-4 ${
          directAdvantage > 0 ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200'
        }`}>
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
              directAdvantage > 0 ? 'bg-emerald-100' : 'bg-amber-100'
            }`}>
              {directAdvantage > 0
                ? <TrendingUp size={18} className="text-emerald-600" />
                : <TrendingDown size={18} className="text-amber-600" />}
            </div>
            <div>
              <p className={`text-sm font-semibold ${directAdvantage > 0 ? 'text-emerald-700' : 'text-amber-700'}`}>
                Direct Booking Advantage
              </p>
              <p className="text-xs text-sand-500">
                Direct bookings net {formatPercent(Math.abs(directAdvantage))}
                {directAdvantage > 0 ? ' more' : ' less'} than OTA bookings
              </p>
            </div>
          </div>
          {otaTotalFees > 0 && (
            <p className="text-xs text-sand-400 mt-3">
              Total OTA fees paid: <span className="text-red-500 font-medium">{formatCurrency(otaTotalFees)}</span>
            </p>
          )}
        </div>
      )}

      <div className="px-4">
        <ChannelComparisonTable
          channelMetrics={channelMetrics}
          totalBookings={overallStats.totalBookings}
          totalNights={overallStats.totalNights}
          totalGross={overallStats.grossRevenue}
          totalNet={overallStats.netRevenue}
        />
      </div>

    </div>
  );
}
