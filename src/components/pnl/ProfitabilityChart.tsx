import { useMemo } from 'react';
import { AreaChart, Area, ResponsiveContainer, Tooltip, XAxis, YAxis, ReferenceLine } from 'recharts';
import { Booking } from '../../lib/types';
import { useCurrency } from '../../lib/CurrencyContext';

interface Props {
  bookings: Booking[];
  totalMonthlyExpenses: number;
}

export default function ProfitabilityChart({ bookings, totalMonthlyExpenses }: Props) {
  const { formatCurrency, formatCompact } = useCurrency();
  const chartData = useMemo(() => {
    const active = bookings.filter((b) => b.status !== 'cancelled' && b.source !== 'maintenance' && b.source !== 'owner');
    const map = new Map<string, { revenue: number; fees: number; addon: number }>();
    active.forEach((b) => {
      const key = b.check_in.substring(0, 7);
      const existing = map.get(key) || { revenue: 0, fees: 0, addon: 0 };
      map.set(key, {
        revenue: existing.revenue + b.net_revenue,
        fees: existing.fees + b.ota_fee_amount + b.payment_fee_amount,
        addon: existing.addon + b.addon_revenue,
      });
    });

    return Array.from(map.entries())
      .map(([month, data]) => ({
        month,
        label: new Date(month + '-01T00:00:00').toLocaleDateString('en-US', { month: 'short' }),
        revenue: data.revenue + data.addon,
        expenses: totalMonthlyExpenses,
        profit: data.revenue + data.addon - totalMonthlyExpenses,
      }))
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(-12);
  }, [bookings, totalMonthlyExpenses]);

  if (chartData.length < 2) return null;

  return (
    <div className="rounded-xl bg-white shadow-card border border-sand-100 p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-sand-800">Monthly Profitability</h3>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="text-[10px] text-sand-400">Net Income</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-sand-300" />
            <span className="text-[10px] text-sand-400">Expenses</span>
          </div>
        </div>
      </div>
      <div className="h-44 -mx-2">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 4, right: 8, bottom: 0, left: 8 }}>
            <defs>
              <linearGradient id="profitGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#7C9A82" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#7C9A82" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="label"
              tick={{ fontSize: 10, fill: '#b8b0a2' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 10, fill: '#b8b0a2' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => formatCompact(v)}
              width={40}
            />
            <ReferenceLine y={0} stroke="#e8e4dd" strokeDasharray="3 3" />
            <Tooltip
              contentStyle={{
                borderRadius: 12,
                border: '1px solid #e8e4dd',
                fontSize: 12,
                padding: '8px 12px',
                backgroundColor: '#faf9f7',
              }}
              formatter={(value, name) => [
                formatCurrency(Number(value)),
                name === 'profit' ? 'Net Income' : name === 'revenue' ? 'Revenue' : 'Expenses',
              ]}
              labelStyle={{ fontWeight: 600, color: '#2d2822', marginBottom: 4 }}
            />
            <Area
              type="monotone"
              dataKey="profit"
              stroke="#7C9A82"
              strokeWidth={2}
              fill="url(#profitGrad)"
              dot={false}
              activeDot={{ r: 4, fill: '#7C9A82', stroke: '#fff', strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
