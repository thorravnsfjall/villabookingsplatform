import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Users, Clock, Globe, Repeat } from 'lucide-react';
import { LeadTimeBucket, LOSBucket, NationalityBreakdown } from '../../lib/types';
import { formatPercent } from '../../lib/utils';
import { useCurrency } from '../../lib/CurrencyContext';

interface Props {
  leadTimeDistribution: LeadTimeBucket[];
  losDistribution: LOSBucket[];
  nationalityBreakdown: NationalityBreakdown[];
  repeatGuestRate: number;
  totalBookings: number;
}

const LEAD_COLORS = ['#7C9A82', '#8FB096', '#A3C5AA', '#B8DABD', '#D0EED5'];
const LOS_COLORS = ['#3b82f6', '#60a5fa', '#93c5fd', '#bfdbfe', '#dbeafe'];

function LeadTimeChart({ data }: { data: LeadTimeBucket[] }) {
  const hasData = data.some((d) => d.count > 0);
  if (!hasData) return null;

  return (
    <div className="rounded-xl bg-white border border-sand-200 p-4">
      <div className="flex items-center gap-2 mb-1">
        <Clock size={14} className="text-emerald-500" />
        <h3 className="text-sm font-semibold text-sand-900">Booking Lead Time</h3>
      </div>
      <p className="text-[10px] text-sand-400 mb-3">How far in advance guests book</p>
      <div className="h-40 -mx-1">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#ede9e3" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 9, fill: '#a09a92' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 9, fill: '#cbc5bb' }} axisLine={false} tickLine={false} allowDecimals={false} />
            <Tooltip
              contentStyle={{ borderRadius: 12, border: '1px solid #e8e4dd', fontSize: 12, padding: '8px 12px' }}
              formatter={(value: any, _: any, props: any) => [
                `${value} bookings (${props.payload.percent.toFixed(0)}%)`,
                '',
              ]}
            />
            <Bar dataKey="count" radius={[4, 4, 0, 0]} animationDuration={600}>
              {data.map((_, i) => (
                <Cell key={i} fill={LEAD_COLORS[i % LEAD_COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function LOSChart({ data }: { data: LOSBucket[] }) {
  const { formatCurrency } = useCurrency();
  const hasData = data.some((d) => d.count > 0);
  if (!hasData) return null;

  return (
    <div className="rounded-xl bg-white border border-sand-200 p-4">
      <div className="flex items-center gap-2 mb-1">
        <Users size={14} className="text-blue-500" />
        <h3 className="text-sm font-semibold text-sand-900">Length of Stay</h3>
      </div>
      <p className="text-[10px] text-sand-400 mb-3">Distribution by stay duration</p>
      <div className="space-y-2.5">
        {data.map((bucket, i) => (
          <div key={bucket.label}>
            <div className="flex items-center justify-between mb-0.5">
              <span className="text-xs text-sand-600">{bucket.range}</span>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-sand-400">{formatCurrency(bucket.avgRate)}/night</span>
                <span className="text-xs font-semibold text-sand-900">{bucket.count}</span>
              </div>
            </div>
            <div className="h-2 bg-sand-100 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.max(bucket.percent, 2)}%`,
                  backgroundColor: LOS_COLORS[i % LOS_COLORS.length],
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function NationalityChart({ data }: { data: NationalityBreakdown[] }) {
  const { formatCurrency } = useCurrency();
  const top = data.slice(0, 8);
  if (top.length === 0) return null;

  const maxCount = Math.max(...top.map((d) => d.count));
  const colors = ['#0ea5e9', '#38bdf8', '#7dd3fc', '#bae6fd', '#e0f2fe', '#f0f9ff', '#f0f9ff', '#f0f9ff'];

  return (
    <div className="rounded-xl bg-white border border-sand-200 p-4">
      <div className="flex items-center gap-2 mb-1">
        <Globe size={14} className="text-sky-500" />
        <h3 className="text-sm font-semibold text-sand-900">Guest Nationalities</h3>
      </div>
      <p className="text-[10px] text-sand-400 mb-3">Top source markets by bookings</p>
      <div className="space-y-2">
        {top.map((entry, i) => (
          <div key={entry.nationality} className="flex items-center gap-2">
            <span className="text-xs text-sand-600 w-20 truncate flex-shrink-0">{entry.nationality}</span>
            <div className="flex-1 h-5 bg-sand-50 rounded overflow-hidden relative">
              <div
                className="h-full rounded transition-all duration-500 flex items-center"
                style={{
                  width: `${(entry.count / maxCount) * 100}%`,
                  backgroundColor: colors[i % colors.length],
                  minWidth: 24,
                }}
              >
                <span className="text-[10px] font-semibold text-sky-900 px-1.5">{entry.count}</span>
              </div>
            </div>
            <span className="text-[10px] text-sand-400 flex-shrink-0 w-12 text-right">
              {formatCurrency(entry.revenue)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function BookingAnalytics({
  leadTimeDistribution,
  losDistribution,
  nationalityBreakdown,
  repeatGuestRate,
  totalBookings,
}: Props) {
  return (
    <div className="space-y-4">
      <div className="px-4 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center">
          <Repeat size={18} className="text-teal-600" />
        </div>
        <div>
          <p className="text-sm font-semibold text-sand-900">
            {formatPercent(repeatGuestRate, 0)} Repeat Guests
          </p>
          <p className="text-xs text-sand-400">{totalBookings} total bookings analyzed</p>
        </div>
      </div>

      <div className="px-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
        <LeadTimeChart data={leadTimeDistribution} />
        <LOSChart data={losDistribution} />
      </div>

      <div className="px-4">
        <NationalityChart data={nationalityBreakdown} />
      </div>
    </div>
  );
}
