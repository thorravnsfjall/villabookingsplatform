import { useState } from 'react';
import { Plus, Trash2, X, Check } from 'lucide-react';
import { PropertyExpense, ExpenseCategory, ExpenseFrequency, EXPENSE_CATEGORY_LABELS, EXPENSE_CATEGORY_GROUPS } from '../../lib/types';
import { useCurrency } from '../../lib/CurrencyContext';

interface Props {
  expenses: PropertyExpense[];
  expensesByCategory: { category: string; monthly: number; annual: number; items: PropertyExpense[] }[];
  totalMonthlyExpenses: number;
  totalAnnualExpenses: number;
  onCreate: (data: { category: ExpenseCategory; description: string; amount: number; frequency: ExpenseFrequency; effective_date: string; end_date: string | null }) => Promise<boolean>;
  onDelete: (id: string) => Promise<boolean>;
}

const FREQUENCY_LABELS: Record<ExpenseFrequency, string> = {
  monthly: 'Monthly',
  quarterly: 'Quarterly',
  annual: 'Annual',
  one_time: 'One-time',
};

const ALL_CATEGORIES: ExpenseCategory[] = Object.keys(EXPENSE_CATEGORY_LABELS) as ExpenseCategory[];

export default function ExpenseManager({ expensesByCategory, totalMonthlyExpenses, totalAnnualExpenses, onCreate, onDelete }: Props) {
  const { formatCurrency } = useCurrency();
  const [showForm, setShowForm] = useState(false);
  const [expandedGroup, setExpandedGroup] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    category: 'maintenance' as ExpenseCategory,
    customLabel: '',
    description: '',
    amount: '',
    frequency: 'monthly' as ExpenseFrequency,
    effective_date: new Date().toISOString().split('T')[0],
  });

  async function handleSubmit() {
    const desc = formData.category === 'custom' && formData.customLabel
      ? formData.customLabel
      : formData.description;

    const success = await onCreate({
      category: formData.category,
      description: desc,
      amount: parseFloat(formData.amount) || 0,
      frequency: formData.frequency,
      effective_date: formData.effective_date,
      end_date: null,
    });
    if (success) {
      setShowForm(false);
      setFormData({
        category: 'maintenance',
        customLabel: '',
        description: '',
        amount: '',
        frequency: 'monthly',
        effective_date: new Date().toISOString().split('T')[0],
      });
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-medium text-sand-400 uppercase tracking-wider">Operating Expenses</h3>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-1 text-xs font-medium text-sand-600 hover:text-sand-800 transition-colors"
        >
          {showForm ? <X size={13} /> : <Plus size={13} />}
          {showForm ? 'Cancel' : 'Add Expense'}
        </button>
      </div>

      {showForm && (
        <div className="rounded-xl bg-white shadow-card border border-sand-100 p-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-medium text-sand-400 uppercase tracking-wider block mb-1">Category</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value as ExpenseCategory })}
                className="w-full px-3 py-2 rounded-lg border border-sand-200 bg-sand-50 text-sm text-sand-900 focus:outline-none focus:border-sand-400"
              >
                {ALL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{EXPENSE_CATEGORY_LABELS[c]}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-medium text-sand-400 uppercase tracking-wider block mb-1">Frequency</label>
              <select
                value={formData.frequency}
                onChange={(e) => setFormData({ ...formData, frequency: e.target.value as ExpenseFrequency })}
                className="w-full px-3 py-2 rounded-lg border border-sand-200 bg-sand-50 text-sm text-sand-900 focus:outline-none focus:border-sand-400"
              >
                {(Object.keys(FREQUENCY_LABELS) as ExpenseFrequency[]).map((f) => (
                  <option key={f} value={f}>{FREQUENCY_LABELS[f]}</option>
                ))}
              </select>
            </div>
          </div>
          {formData.category === 'custom' && (
            <div>
              <label className="text-[11px] font-medium text-sand-400 uppercase tracking-wider block mb-1">Custom Name</label>
              <input
                type="text"
                value={formData.customLabel}
                onChange={(e) => setFormData({ ...formData, customLabel: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-sand-200 bg-sand-50 text-sm text-sand-900 focus:outline-none focus:border-sand-400"
                placeholder="e.g., Pool chemicals"
              />
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-medium text-sand-400 uppercase tracking-wider block mb-1">Description</label>
              <input
                type="text"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-sand-200 bg-sand-50 text-sm text-sand-900 focus:outline-none focus:border-sand-400"
                placeholder="Optional note"
              />
            </div>
            <div>
              <label className="text-[11px] font-medium text-sand-400 uppercase tracking-wider block mb-1">Amount</label>
              <input
                type="number"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-sand-200 bg-sand-50 text-sm text-sand-900 focus:outline-none focus:border-sand-400"
                placeholder="0.00"
              />
            </div>
          </div>
          <button
            onClick={handleSubmit}
            className="flex items-center gap-1.5 px-4 py-2 bg-sand-800 text-white rounded-lg text-sm font-medium hover:bg-sand-900 transition-colors"
          >
            <Check size={14} />
            Add Expense
          </button>
        </div>
      )}

      {Object.entries(EXPENSE_CATEGORY_GROUPS).map(([groupName, cats]) => {
        const groupExpenses = expensesByCategory.filter((e) => cats.includes(e.category as ExpenseCategory));
        if (groupExpenses.length === 0) return null;
        const groupTotal = groupExpenses.reduce((s, e) => s + e.monthly, 0);
        const isExpanded = expandedGroup === groupName;

        return (
          <div key={groupName} className="rounded-xl bg-white shadow-card border border-sand-100 overflow-hidden">
            <button
              onClick={() => setExpandedGroup(isExpanded ? null : groupName)}
              className="w-full flex items-center justify-between px-4 py-3 hover:bg-sand-50/50 transition-colors"
            >
              <span className="text-sm font-medium text-sand-800">{groupName}</span>
              <div className="text-right">
                <span className="text-sm font-medium text-sand-700">{formatCurrency(groupTotal)}</span>
                <span className="text-[10px] text-sand-400 ml-1">/mo</span>
              </div>
            </button>
            {isExpanded && (
              <div className="border-t border-sand-100">
                {groupExpenses.flatMap((cat) =>
                  cat.items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between px-4 py-2.5 border-b border-sand-50 last:border-0">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-sand-700 truncate">
                          {item.category === 'custom' && item.description
                            ? item.description
                            : EXPENSE_CATEGORY_LABELS[item.category as ExpenseCategory] || item.category}
                        </p>
                        {item.description && item.category !== 'custom' && (
                          <p className="text-[10px] text-sand-400 truncate">{item.description}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-3 flex-shrink-0">
                        <div className="text-right">
                          <span className="text-xs font-medium text-sand-700">{formatCurrency(item.amount)}</span>
                          <span className="text-[10px] text-sand-400 ml-1">/{item.frequency === 'one_time' ? 'once' : item.frequency.slice(0, 2)}</span>
                        </div>
                        <button
                          onClick={() => onDelete(item.id)}
                          className="text-sand-300 hover:text-red-500 transition-colors"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        );
      })}

      <div className="rounded-xl bg-sand-800 p-4 text-white">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-sand-300 uppercase tracking-wider">Total Expenses</span>
          <div className="text-right">
            <p className="text-lg font-light">{formatCurrency(totalMonthlyExpenses)}<span className="text-xs text-sand-400 ml-1">/mo</span></p>
            <p className="text-[10px] text-sand-400">{formatCurrency(totalAnnualExpenses)} /year</p>
          </div>
        </div>
      </div>
    </div>
  );
}
