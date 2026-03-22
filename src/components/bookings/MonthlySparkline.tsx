import { useMemo } from 'react';
import { ComposedChart, Bar, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from 'recharts';
import { Booking } from '../../lib/types';
import { useCurrency } from '../../lib/CurrencyContext';

interface Props {
  bookings: Booking[];
}

export default function MonthlySparkline({ bookings }: Props) {
  const { formatCurrency } = useCurrency();
  const chartData = useMemo(() => {
    const now = new Date();
    const result: { key: string; label: string; nights: number; revenue: number; isCurrent: boolean }[] = [];

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = d.toISOString().split('T')[0].substring(0, 7);
      const label = d.toLocaleDateString('en-US', { month: 'short' });
      result.push({ key, label, nights: 0, revenue: 0, isCurrent: i === 0 });
    }

    const active = bookings.filter((b) => b.status !== 'cancelled' && b.source !== 'maintenance');
    active.forEach((b) => {
      const key = b.check_in.substring(0, 7);
      const m = result.find((r) => r.key === key);
      if (m) {
        m.nights += b.num_nights;
        m.revenue += b.gross_amount;
      }
    });
    return result;
  }, [bookings]);

  if (chartData.every((m) => m.nights === 0)) return null;

  return (
    <div className="px-4">
      <div className="rounded-xl bg-white border border-sand-200 p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-sand-900">Monthly Activity</h3>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-sm bg-[#7C9A82]" />
              <span className="text-[10px] text-sand-400">Nights</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-1 rounded-sm bg-amber-500" />
              <span className="text-[10px] text-sand-400">Revenue</span>
            </div>
          </div>
        </div>

        <div className="h-40 -mx-1">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 8, right: 4, bottom: 0, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ede9e3" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#a09a92' }} axisLine={false} tickLine={false} />
              <YAxis yAxisId="nights" tick={{ fontSize: 9, fill: '#cbc5bb' }} axisLine={false} tickLine={false} />
              <YAxis yAxisId="revenue" orientation="right" tick={false} axisLine={false} tickLine={false} width={0} />
              <Tooltip
                contentStyle={{ borderRadius: 12, border: '1px solid #e8e4dd', fontSize: 12, padding: '8px 12px' }}
                formatter={(value: any, name: any) => [
                  name === 'revenue' ? formatCurrency(Number(value)) : `${value} nights`,
                  name === 'revenue' ? 'Revenue' : 'Nights',
                ]}
                labelStyle={{ fontWeight: 600, color: '#2d2822', marginBottom: 4 }}
              />
              <Bar yAxisId="nights" dataKey="nights" radius={[6, 6, 0, 0]} barSize={28} animationDuration={600}>
                {chartData.map((entry, index) => (
                  <Cell key={index} fill={entry.isCurrent ? '#7C9A82' : '#cbc5bb'} />
                ))}
              </Bar>
              <Line
                yAxisId="revenue"
                type="monotone"
                dataKey="revenue"
                stroke="#f59e0b"
                strokeWidth={2}
                dot={{ r: 3, fill: '#f59e0b', stroke: '#fff', strokeWidth: 2 }}
                activeDot={{ r: 5, fill: '#f59e0b', stroke: '#fff', strokeWidth: 2 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
