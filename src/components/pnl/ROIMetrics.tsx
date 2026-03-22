import { useMemo } from 'react';
import { TrendingUp, Percent, Target, Clock, BarChart3, PiggyBank } from 'lucide-react';
import { Booking, PropertySettings } from '../../lib/types';
import { formatPercent } from '../../lib/utils';
import { useCurrency } from '../../lib/CurrencyContext';

interface Props {
  bookings: Booking[];
  settings: PropertySettings | null;
  totalMonthlyExpenses: number;
  totalAnnualExpenses: number;
}

function ROICard({ label, value, sub, icon, highlight }: {
  label: string; value: string; sub?: string; icon: React.ReactNode; highlight?: boolean;
}) {
  return (
    <div className={`rounded-xl p-4 border transition-all ${
      highlight
        ? 'bg-sand-800 border-sand-700 shadow-card'
        : 'bg-white border-sand-100 shadow-card hover:shadow-card-hover'
    }`}>
      <div className="flex items-center gap-2 mb-2">
        <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${
          highlight ? 'bg-sand-700 text-sand-200' : 'bg-sand-100 text-sand-400'
        }`}>
          {icon}
        </div>
        <span className={`text-[11px] font-medium uppercase tracking-wider ${
          highlight ? 'text-sand-400' : 'text-sand-400'
        }`}>{label}</span>
      </div>
      <p className={`text-xl font-light ${highlight ? 'text-white' : 'text-sand-900'}`}>{value}</p>
      {sub && (
        <p className={`text-[10px] mt-0.5 ${highlight ? 'text-sand-400' : 'text-sand-400'}`}>{sub}</p>
      )}
    </div>
  );
}

export default function ROIMetrics({ bookings, settings, totalMonthlyExpenses, totalAnnualExpenses }: Props) {
  const { formatCurrency } = useCurrency();
  const active = useMemo(
    () => bookings.filter((b) => b.status !== 'cancelled' && b.source !== 'maintenance' && b.source !== 'owner'),
    [bookings]
  );

  const metrics = useMemo(() => {
    const monthCount = (() => {
      if (active.length === 0) return 1;
      const months = new Set(active.map((b) => b.check_in.substring(0, 7)));
      return Math.max(1, months.size);
    })();

    const monthlyGross = active.reduce((s, b) => s + b.gross_amount, 0) / monthCount;
    const monthlyNet = active.reduce((s, b) => s + b.net_revenue, 0) / monthCount;
    const monthlyAddon = active.reduce((s, b) => s + b.addon_revenue, 0) / monthCount;

    const annualGross = monthlyGross * 12;
    const annualNet = monthlyNet * 12;
    const annualAddon = monthlyAddon * 12;
    const annualNOI = annualNet + annualAddon - totalAnnualExpenses;

    const purchasePrice = settings?.purchase_price || 0;
    const currentValue = settings?.current_value || 0;

    const grossYield = purchasePrice > 0 ? (annualGross / purchasePrice) * 100 : 0;
    const netYield = purchasePrice > 0 ? (annualNOI / purchasePrice) * 100 : 0;
    const capRate = currentValue > 0 ? (annualNOI / currentValue) * 100 : 0;
    const cashOnCash = purchasePrice > 0 ? (annualNOI / purchasePrice) * 100 : 0;

    const monthlyNOI = annualNOI / 12;
    const breakEvenOccupancy = monthlyGross > 0
      ? ((totalMonthlyExpenses) / monthlyGross) * 100
      : 0;

    const paybackYears = annualNOI > 0 ? purchasePrice / annualNOI : 0;

    return {
      annualGross,
      annualNOI,
      grossYield,
      netYield,
      capRate,
      cashOnCash,
      breakEvenOccupancy: Math.min(100, breakEvenOccupancy),
      paybackYears,
      monthlyNOI,
    };
  }, [active, settings, totalMonthlyExpenses, totalAnnualExpenses]);

  if (!settings) {
    return null;
  }

  return (
    <div className="space-y-3">
      <h3 className="text-xs font-medium text-sand-400 uppercase tracking-wider">Investment Returns</h3>
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        <ROICard
          label="Cash-on-Cash"
          value={`${metrics.cashOnCash.toFixed(1)}%`}
          sub={`${formatCurrency(metrics.annualNOI)} NOI / year`}
          icon={<PiggyBank size={14} />}
          highlight
        />
        <ROICard
          label="Cap Rate"
          value={`${metrics.capRate.toFixed(1)}%`}
          sub="Based on current value"
          icon={<Percent size={14} />}
        />
        <ROICard
          label="Gross Yield"
          value={`${metrics.grossYield.toFixed(1)}%`}
          sub={`${formatCurrency(metrics.annualGross)} gross / year`}
          icon={<TrendingUp size={14} />}
        />
        <ROICard
          label="Net Yield"
          value={`${metrics.netYield.toFixed(1)}%`}
          sub="After all expenses"
          icon={<BarChart3 size={14} />}
        />
        <ROICard
          label="Break-even Occ."
          value={formatPercent(metrics.breakEvenOccupancy)}
          sub="Min occupancy to cover costs"
          icon={<Target size={14} />}
        />
        <ROICard
          label="Payback Period"
          value={metrics.paybackYears > 0 ? `${metrics.paybackYears.toFixed(1)} yrs` : '--'}
          sub={metrics.paybackYears > 0 ? `At current NOI of ${formatCurrency(metrics.monthlyNOI)}/mo` : 'Requires positive NOI'}
          icon={<Clock size={14} />}
        />
      </div>
    </div>
  );
}
