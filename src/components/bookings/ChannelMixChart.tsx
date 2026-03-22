import { useMemo, useState, useCallback } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Sector } from 'recharts';
import { Booking } from '../../lib/types';
import { CALENDAR_COLORS, SOURCE_CONFIG } from '../../lib/utils';
import { useCurrency } from '../../lib/CurrencyContext';

interface Props {
  bookings: Booking[];
}

function renderActiveShape(props: any) {
  const { cx, cy, innerRadius, outerRadius, startAngle, endAngle, fill, payload, percent } = props;
  return (
    <g>
      <Sector cx={cx} cy={cy} innerRadius={innerRadius} outerRadius={outerRadius + 6} startAngle={startAngle} endAngle={endAngle} fill={fill} />
      <Sector cx={cx} cy={cy} innerRadius={innerRadius - 3} outerRadius={innerRadius} startAngle={startAngle} endAngle={endAngle} fill={fill} opacity={0.3} />
      <text x={cx} y={cy - 8} textAnchor="middle" fontSize="10" fill="#8a8378" fontWeight="500">{payload.label}</text>
      <text x={cx} y={cy + 8} textAnchor="middle" fontSize="14" fill="#2d2822" fontWeight="700">{(percent * 100).toFixed(0)}%</text>
      <text x={cx} y={cy + 22} textAnchor="middle" fontSize="9" fill="#a09a92">{payload.nights}n</text>
    </g>
  );
}

export default function ChannelMixChart({ bookings }: Props) {
  const { formatCurrency } = useCurrency();
  const [activeIndex, setActiveIndex] = useState<number | undefined>(undefined);

  const segments = useMemo(() => {
    const active = bookings.filter((b) => b.status !== 'cancelled' && b.source !== 'maintenance');
    const bySource = new Map<string, { nights: number; revenue: number; count: number }>();
    active.forEach((b) => {
      const existing = bySource.get(b.source) || { nights: 0, revenue: 0, count: 0 };
      bySource.set(b.source, {
        nights: existing.nights + b.num_nights,
        revenue: existing.revenue + b.gross_amount,
        count: existing.count + 1,
      });
    });
    const totalNights = active.reduce((s, b) => s + b.num_nights, 0);
    if (totalNights === 0) return [];
    return Array.from(bySource.entries())
      .map(([source, data]) => ({
        source,
        ...data,
        percent: (data.nights / totalNights) * 100,
        color: CALENDAR_COLORS[source as keyof typeof CALENDAR_COLORS] || '#a1a1aa',
        label: SOURCE_CONFIG[source as keyof typeof SOURCE_CONFIG]?.label || source,
      }))
      .sort((a, b) => b.nights - a.nights);
  }, [bookings]);

  const onPieEnter = useCallback((_: any, index: number) => setActiveIndex(index), []);
  const onPieLeave = useCallback(() => setActiveIndex(undefined), []);

  const totalNights = segments.reduce((s, a) => s + a.nights, 0);
  const topSources = segments.slice(0, 5);

  if (segments.length === 0) return null;

  return (
    <div className="px-4">
      <div className="rounded-xl bg-white border border-sand-200 p-4">
        <h3 className="text-sm font-semibold text-sand-900 mb-3">Channel Mix</h3>
        <div className="flex items-center gap-4">
          <div className="flex-shrink-0 relative" style={{ width: 130, height: 130 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={segments}
                  cx="50%"
                  cy="50%"
                  innerRadius={32}
                  outerRadius={52}
                  dataKey="nights"
                  {...({ activeIndex } as any)}
                  activeShape={renderActiveShape}
                  onMouseEnter={onPieEnter}
                  onMouseLeave={onPieLeave}
                  animationDuration={500}
                  animationBegin={0}
                >
                  {segments.map((seg) => (
                    <Cell key={seg.source} fill={seg.color} stroke="#fff" strokeWidth={2} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            {activeIndex === undefined && (
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-[9px] text-sand-400 font-medium">NIGHTS</span>
                <span className="text-sm font-bold text-sand-900">{totalNights}</span>
              </div>
            )}
          </div>

          <div className="flex-1 space-y-2 min-w-0">
            {topSources.map((seg, i) => (
              <div
                key={seg.source}
                className="flex items-center gap-2 cursor-default"
                onMouseEnter={() => setActiveIndex(i)}
                onMouseLeave={() => setActiveIndex(undefined)}
              >
                <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: seg.color }} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs text-sand-700 truncate">{seg.label}</span>
                    <span className="text-xs font-semibold text-sand-900 flex-shrink-0">{seg.percent.toFixed(0)}%</span>
                  </div>
                  <div className="h-1 bg-sand-100 rounded-full mt-0.5 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${seg.percent}%`, backgroundColor: seg.color }}
                    />
                  </div>
                </div>
                <span className="text-[10px] text-sand-400 flex-shrink-0 w-14 text-right">{formatCurrency(seg.revenue)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-sand-100">
          <div className="flex gap-0.5 h-4 rounded-full overflow-hidden">
            {segments.map((seg) => (
              <div
                key={seg.source}
                className="h-full transition-all duration-300 first:rounded-l-full last:rounded-r-full"
                style={{ width: `${seg.percent}%`, backgroundColor: seg.color }}
                title={`${seg.label}: ${seg.percent.toFixed(1)}%`}
              />
            ))}
          </div>
          <p className="text-[10px] text-sand-400 mt-1">Proportional nights by channel</p>
        </div>
      </div>
    </div>
  );
}
