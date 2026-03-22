import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell,
  ResponsiveContainer, ReferenceLine, RadarChart, Radar,
  PolarGrid, PolarAngleAxis, PolarRadiusAxis,
} from 'recharts';
import { CalendarDays, Target, ArrowUpRight } from 'lucide-react';
import { DayOfWeekOccupancy, ForwardOccupancy } from '../../lib/types';
import { formatPercent } from '../../lib/utils';

interface Props {
  dayOfWeekOccupancy: DayOfWeekOccupancy[];
  monthlyOccupancy: { month: string; label: string; occupancy: number }[];
  forwardOccupancy: ForwardOccupancy[];
  currentMonthOccupancy: number;
  trailing30Occupancy: number;
  trailing90Occupancy: number;
}

function DayOfWeekRadar({ data }: { data: DayOfWeekOccupancy[] }) {
  const hasData = data.some((d) => d.occupancy > 0);
  if (!hasData) return null;

  return (
    <div className="rounded-xl bg-white border border-sand-200 p-4">
      <h3 className="text-sm font-semibold text-sand-900 mb-1">Day-of-Week Pattern</h3>
      <p className="text-[10px] text-sand-400 mb-2">90-day occupancy by day of week</p>
      <div className="h-52 -mx-1">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart data={data} cx="50%" cy="50%" outerRadius="72%">
            <PolarGrid stroke="#e8e4dd" />
            <PolarAngleAxis
              dataKey="shortDay"
              tick={{ fontSize: 11, fill: '#6b7280', fontWeight: 500 }}
            />
            <PolarRadiusAxis
              angle={90}
              domain={[0, 100]}
              tick={{ fontSize: 8, fill: '#cbc5bb' }}
              tickFormatter={(v) => `${v}%`}
            />
            <Radar
              dataKey="occupancy"
              stroke="#0ea5e9"
              fill="#0ea5e9"
              fillOpacity={0.2}
              strokeWidth={2}
              animationDuration={600}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1">
        {data.map((d) => (
          <div key={d.day} className="flex items-center gap-1.5">
            <span className="text-[10px] text-sand-500">{d.shortDay}:</span>
            <span className={`text-[10px] font-semibold ${
              d.occupancy >= 80 ? 'text-emerald-600' :
              d.occupancy >= 50 ? 'text-amber-600' : 'text-red-500'
            }`}>
              {d.occupancy.toFixed(0)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function MonthlyOccupancyChart({ data }: { data: { month: string; label: string; occupancy: number }[] }) {
  if (data.length < 2) return null;

  return (
    <div className="rounded-xl bg-white border border-sand-200 p-4">
      <div className="flex items-center gap-2 mb-1">
        <CalendarDays size={14} className="text-blue-500" />
        <h3 className="text-sm font-semibold text-sand-900">Monthly Occupancy</h3>
      </div>
      <p className="text-[10px] text-sand-400 mb-3">12-month rolling view with 75% target</p>
      <div className="h-44 -mx-1">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#ede9e3" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 9, fill: '#a09a92' }} axisLine={false} tickLine={false} />
            <YAxis
              domain={[0, 100]}
              tick={{ fontSize: 9, fill: '#cbc5bb' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `${v}%`}
            />
            <ReferenceLine y={75} stroke="#f59e0b" strokeDasharray="4 4" strokeWidth={1.5} />
            <Tooltip
              contentStyle={{ borderRadius: 12, border: '1px solid #e8e4dd', fontSize: 12, padding: '8px 12px' }}
              formatter={(value: any) => [formatPercent(Number(value)), 'Occupancy']}
            />
            <Bar dataKey="occupancy" radius={[4, 4, 0, 0]} animationDuration={600}>
              {data.map((entry, i) => {
                const fill = entry.occupancy >= 80 ? '#7C9A82'
                  : entry.occupancy >= 60 ? '#f59e0b'
                  : entry.occupancy >= 40 ? '#3b82f6'
                  : '#ef4444';
                return <Cell key={i} fill={fill} />;
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="flex items-center gap-3 mt-2 pt-2 border-t border-sand-100">
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-0.5 bg-amber-500" style={{ borderTop: '1.5px dashed #f59e0b' }} />
          <span className="text-[10px] text-sand-400">75% Target</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
          <span className="text-[10px] text-sand-400">80%+</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-sm bg-amber-500" />
          <span className="text-[10px] text-sand-400">60-79%</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-sm bg-blue-500" />
          <span className="text-[10px] text-sand-400">40-59%</span>
        </div>
      </div>
    </div>
  );
}

function ForwardPipeline({ data }: { data: ForwardOccupancy[] }) {
  if (data.length === 0) return null;

  return (
    <div className="rounded-xl bg-white border border-sand-200 p-4">
      <div className="flex items-center gap-2 mb-1">
        <ArrowUpRight size={14} className="text-teal-500" />
        <h3 className="text-sm font-semibold text-sand-900">Forward Occupancy</h3>
      </div>
      <p className="text-[10px] text-sand-400 mb-3">How booked you are for the next periods</p>
      <div className="space-y-3">
        {data.map((period) => {
          const color = period.occupancy >= 70 ? 'emerald' :
            period.occupancy >= 40 ? 'amber' : 'red';
          return (
            <div key={period.period}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-sand-600">{period.period}</span>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-sand-400">
                    {period.bookedDays}/{period.days} days
                  </span>
                  <span className={`text-xs font-bold text-${color}-600`}>
                    {period.occupancy.toFixed(0)}%
                  </span>
                </div>
              </div>
              <div className="h-3 bg-sand-100 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{
                    width: `${Math.max(period.occupancy, 2)}%`,
                    background: period.occupancy >= 70
                      ? 'linear-gradient(90deg, #7C9A82, #5b8a6a)'
                      : period.occupancy >= 40
                      ? 'linear-gradient(90deg, #f59e0b, #d97706)'
                      : 'linear-gradient(90deg, #ef4444, #dc2626)',
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function OccupancySummaryCards({
  current, trailing30, trailing90,
}: { current: number; trailing30: number; trailing90: number }) {
  const metrics = [
    { label: 'This Month', value: current },
    { label: 'Trailing 30d', value: trailing30 },
    { label: 'Trailing 90d', value: trailing90 },
  ];

  return (
    <div className="grid grid-cols-3 gap-3">
      {metrics.map((m) => {
        const color = m.value >= 80 ? 'emerald' : m.value >= 50 ? 'amber' : 'red';
        return (
          <div key={m.label} className="rounded-xl bg-white border border-sand-200 p-3 text-center">
            <p className="text-[10px] font-semibold text-sand-400 uppercase tracking-wider mb-1">{m.label}</p>
            <p className={`text-2xl font-bold text-${color}-600`}>{m.value.toFixed(0)}%</p>
            <div className="mt-1.5 h-1.5 bg-sand-100 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.min(100, m.value)}%`,
                  background: m.value >= 80
                    ? 'linear-gradient(90deg, #7C9A82, #5b8a6a)'
                    : m.value >= 50
                    ? 'linear-gradient(90deg, #f59e0b, #d97706)'
                    : 'linear-gradient(90deg, #ef4444, #dc2626)',
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function OccupancyAnalytics({
  dayOfWeekOccupancy,
  monthlyOccupancy,
  forwardOccupancy,
  currentMonthOccupancy,
  trailing30Occupancy,
  trailing90Occupancy,
}: Props) {
  return (
    <div className="space-y-4">
      <div className="px-4">
        <div className="flex items-center gap-2 mb-3">
          <Target size={14} className="text-blue-500" />
          <h2 className="text-[11px] font-semibold text-sand-400 uppercase tracking-wider">Occupancy Overview</h2>
        </div>
        <OccupancySummaryCards
          current={currentMonthOccupancy}
          trailing30={trailing30Occupancy}
          trailing90={trailing90Occupancy}
        />
      </div>

      <div className="px-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ForwardPipeline data={forwardOccupancy} />
        <DayOfWeekRadar data={dayOfWeekOccupancy} />
      </div>

      <div className="px-4">
        <MonthlyOccupancyChart data={monthlyOccupancy} />
      </div>
    </div>
  );
}
