import { useMemo } from 'react';
import { Booking, PropertyExpense, ExpenseFrequency, EXPENSE_CATEGORY_LABELS, ExpenseCategory } from '../../lib/types';
import { useCurrency } from '../../lib/CurrencyContext';

interface Props {
  bookings: Booking[];
  expenses: PropertyExpense[];
  totalMonthlyExpenses: number;
  period: 'month' | 'year' | '5year' | '10year';
}

function toMonthly(amount: number, frequency: ExpenseFrequency): number {
  switch (frequency) {
    case 'monthly': return amount;
    case 'quarterly': return amount / 3;
    case 'annual': return amount / 12;
    case 'one_time': return 0;
    default: return amount;
  }
}

function LineItem({ label, value, indent, bold, negative, muted }: {
  label: string; value: number; indent?: boolean; bold?: boolean; negative?: boolean; muted?: boolean;
}) {
  const { formatCurrency } = useCurrency();
  return (
    <div className={`flex items-center justify-between py-2 ${indent ? 'pl-4' : ''} ${bold ? 'border-t border-sand-200 pt-3' : ''}`}>
      <span className={`text-sm ${bold ? 'font-semibold text-sand-900' : muted ? 'text-sand-400' : 'text-sand-600'}`}>{label}</span>
      <span className={`text-sm tabular-nums ${
        bold ? 'font-semibold' : 'font-medium'
      } ${
        negative ? 'text-red-600' : value < 0 ? 'text-red-600' : bold ? 'text-sand-900' : 'text-sand-700'
      }`}>
        {negative && value > 0 ? '(' : ''}{formatCurrency(Math.abs(value))}{negative && value > 0 ? ')' : ''}
      </span>
    </div>
  );
}

function Divider() {
  return <div className="border-b border-sand-100 my-1" />;
}

export default function IncomeStatement({ bookings, expenses, totalMonthlyExpenses, period }: Props) {
  const { formatCurrency } = useCurrency();
  const multiplier = period === 'month' ? 1 : period === 'year' ? 12 : period === '5year' ? 60 : 120;
  const periodLabel = period === 'month' ? 'Monthly' : period === 'year' ? 'Annual' : period === '5year' ? '5-Year' : '10-Year';

  const active = useMemo(
    () => bookings.filter((b) => b.status !== 'cancelled' && b.source !== 'maintenance' && b.source !== 'owner'),
    [bookings]
  );

  const monthCount = useMemo(() => {
    if (active.length === 0) return 1;
    const months = new Set(active.map((b) => b.check_in.substring(0, 7)));
    return Math.max(1, months.size);
  }, [active]);

  const monthlyGross = useMemo(() => {
    const total = active.reduce((s, b) => s + b.gross_amount, 0);
    return total / monthCount;
  }, [active, monthCount]);

  const monthlyAddon = useMemo(() => {
    const total = active.reduce((s, b) => s + b.addon_revenue, 0);
    return total / monthCount;
  }, [active, monthCount]);

  const monthlyOtaFees = useMemo(() => {
    const total = active.reduce((s, b) => s + b.ota_fee_amount, 0);
    return total / monthCount;
  }, [active, monthCount]);

  const monthlyPayFees = useMemo(() => {
    const total = active.reduce((s, b) => s + b.payment_fee_amount, 0);
    return total / monthCount;
  }, [active, monthCount]);

  const monthlyDiscounts = useMemo(() => {
    const total = active.reduce((s, b) => s + b.discount_amount, 0);
    return total / monthCount;
  }, [active, monthCount]);

  const grossRevenue = monthlyGross * multiplier;
  const addonRevenue = monthlyAddon * multiplier;
  const totalRevenue = grossRevenue + addonRevenue;
  const otaFees = monthlyOtaFees * multiplier;
  const payFees = monthlyPayFees * multiplier;
  const discounts = monthlyDiscounts * multiplier;
  const totalBookingCosts = otaFees + payFees + discounts;
  const netBookingRevenue = totalRevenue - totalBookingCosts;

  const expenseGroups = useMemo(() => {
    const map = new Map<string, number>();
    expenses.forEach((e) => {
      const label = e.category === 'custom' && e.description
        ? e.description
        : EXPENSE_CATEGORY_LABELS[e.category as ExpenseCategory] || e.category;
      const monthly = toMonthly(e.amount, e.frequency);
      map.set(label, (map.get(label) || 0) + monthly);
    });
    return Array.from(map.entries())
      .map(([label, monthly]) => ({ label, value: monthly * multiplier }))
      .sort((a, b) => b.value - a.value);
  }, [expenses, multiplier]);

  const totalExpenses = totalMonthlyExpenses * multiplier;
  const noi = netBookingRevenue - totalExpenses;

  return (
    <div className="rounded-xl bg-white shadow-card border border-sand-100 p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-sand-800">Income Statement</h3>
        <span className="text-[11px] font-medium text-sand-400 uppercase tracking-wider">{periodLabel} Projection</span>
      </div>

      <div className="space-y-0">
        <p className="text-[11px] font-medium text-sand-400 uppercase tracking-wider mb-1">Revenue</p>
        <LineItem label="Gross Booking Revenue" value={grossRevenue} indent />
        <LineItem label="Add-on Revenue" value={addonRevenue} indent />
        <Divider />
        <LineItem label="Total Revenue" value={totalRevenue} bold />

        <div className="h-3" />
        <p className="text-[11px] font-medium text-sand-400 uppercase tracking-wider mb-1">Less: Booking Costs</p>
        <LineItem label="OTA Commissions" value={otaFees} indent negative />
        <LineItem label="Payment Processing" value={payFees} indent negative />
        <LineItem label="Discounts" value={discounts} indent negative />
        <Divider />
        <LineItem label="Net Booking Revenue" value={netBookingRevenue} bold />

        <div className="h-3" />
        <p className="text-[11px] font-medium text-sand-400 uppercase tracking-wider mb-1">Less: Operating Expenses</p>
        {expenseGroups.map((g) => (
          <LineItem key={g.label} label={g.label} value={g.value} indent negative />
        ))}
        {expenseGroups.length === 0 && (
          <p className="text-xs text-sand-300 italic pl-4 py-2">No expenses added yet</p>
        )}
        <Divider />
        <LineItem label="Total Operating Expenses" value={totalExpenses} bold />

        <div className="h-2" />
        <div className="border-t-2 border-sand-800 pt-3 mt-2">
          <div className="flex items-center justify-between">
            <span className="text-base font-semibold text-sand-900">Net Operating Income (NOI)</span>
            <span className={`text-xl font-light tabular-nums ${noi >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
              {formatCurrency(noi)}
            </span>
          </div>
          {totalRevenue > 0 && (
            <p className="text-[11px] text-sand-400 text-right mt-0.5">
              {((noi / totalRevenue) * 100).toFixed(1)}% margin
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
