import { useState } from 'react';
import { Booking } from '../../lib/types';
import { useExpenses } from '../../hooks/useExpenses';
import { usePropertySettings } from '../../hooks/usePropertySettings';
import PropertyOverview from './PropertyOverview';
import IncomeStatement from './IncomeStatement';
import ROIMetrics from './ROIMetrics';
import ExpenseManager from './ExpenseManager';
import ProfitabilityChart from './ProfitabilityChart';

interface Props {
  bookings: Booking[];
}

type Period = 'month' | 'year' | '5year' | '10year';

const PERIOD_OPTIONS: { value: Period; label: string }[] = [
  { value: 'month', label: 'Monthly' },
  { value: 'year', label: 'Annual' },
  { value: '5year', label: '5 Year' },
  { value: '10year', label: '10 Year' },
];

export default function IncomeStatementView({ bookings }: Props) {
  const [period, setPeriod] = useState<Period>('year');
  const { settings, saveSettings } = usePropertySettings();
  const {
    expenses,
    expensesByCategory,
    totalMonthlyExpenses,
    totalAnnualExpenses,
    createExpense,
    deleteExpense,
  } = useExpenses();

  return (
    <div className="space-y-6 pb-4">
      <PropertyOverview settings={settings} onSave={saveSettings} />

      <ROIMetrics
        bookings={bookings}
        settings={settings}
        totalMonthlyExpenses={totalMonthlyExpenses}
        totalAnnualExpenses={totalAnnualExpenses}
      />

      <ProfitabilityChart
        bookings={bookings}
        totalMonthlyExpenses={totalMonthlyExpenses}
      />

      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-medium text-sand-400 uppercase tracking-wider">Projected Income</h3>
          <div className="flex items-center bg-sand-100 rounded-lg p-0.5">
            {PERIOD_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setPeriod(opt.value)}
                className={`px-3 py-1.5 text-[11px] font-medium rounded-md transition-all ${
                  period === opt.value
                    ? 'bg-white text-sand-900 shadow-sm'
                    : 'text-sand-500 hover:text-sand-700'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
        <IncomeStatement
          bookings={bookings}
          expenses={expenses}
          totalMonthlyExpenses={totalMonthlyExpenses}
          period={period}
        />
      </div>

      <ExpenseManager
        expenses={expenses}
        expensesByCategory={expensesByCategory}
        totalMonthlyExpenses={totalMonthlyExpenses}
        totalAnnualExpenses={totalAnnualExpenses}
        onCreate={createExpense}
        onDelete={deleteExpense}
      />
    </div>
  );
}
