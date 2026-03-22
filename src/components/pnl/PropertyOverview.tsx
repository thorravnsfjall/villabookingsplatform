import { useState } from 'react';
import { Building2, Pencil, X, Check } from 'lucide-react';
import { PropertySettings } from '../../lib/types';
import { useCurrency } from '../../lib/CurrencyContext';

interface Props {
  settings: PropertySettings | null;
  onSave: (data: { purchase_price: number; current_value: number; purchase_date: string | null; currency: string }) => Promise<boolean>;
}

export default function PropertyOverview({ settings, onSave }: Props) {
  const { formatCurrency } = useCurrency();
  const [editing, setEditing] = useState(false);
  const [price, setPrice] = useState('');
  const [value, setValue] = useState('');
  const [date, setDate] = useState('');

  function startEdit() {
    setPrice(settings?.purchase_price?.toString() || '');
    setValue(settings?.current_value?.toString() || '');
    setDate(settings?.purchase_date || '');
    setEditing(true);
  }

  async function handleSave() {
    const success = await onSave({
      purchase_price: parseFloat(price) || 0,
      current_value: parseFloat(value) || 0,
      purchase_date: date || null,
      currency: 'USD',
    });
    if (success) setEditing(false);
  }

  const appreciation = settings && settings.purchase_price > 0
    ? ((settings.current_value - settings.purchase_price) / settings.purchase_price) * 100
    : 0;

  const yearsOwned = settings?.purchase_date
    ? Math.max(1, (Date.now() - new Date(settings.purchase_date + 'T00:00:00').getTime()) / (365.25 * 24 * 60 * 60 * 1000))
    : 1;

  const annualAppreciation = settings && settings.purchase_price > 0
    ? (Math.pow(settings.current_value / settings.purchase_price, 1 / yearsOwned) - 1) * 100
    : 0;

  if (!settings && !editing) {
    return (
      <button
        onClick={startEdit}
        className="w-full rounded-xl bg-white shadow-card border border-sand-100 p-6 text-center hover:shadow-card-hover transition-shadow"
      >
        <Building2 size={24} className="mx-auto text-sand-300 mb-2" />
        <p className="text-sm font-medium text-sand-700">Set up property details</p>
        <p className="text-xs text-sand-400 mt-1">Add purchase price and current value to see ROI calculations</p>
      </button>
    );
  }

  if (editing) {
    return (
      <div className="rounded-xl bg-white shadow-card border border-sand-100 p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-sand-800">Property Details</h3>
          <button onClick={() => setEditing(false)} className="text-sand-400 hover:text-sand-600">
            <X size={16} />
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="text-[11px] font-medium text-sand-400 uppercase tracking-wider block mb-1">Purchase Price</label>
            <input
              type="number"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-sand-200 bg-sand-50 text-sm text-sand-900 focus:outline-none focus:border-sand-400 transition-colors"
              placeholder="350000"
            />
          </div>
          <div>
            <label className="text-[11px] font-medium text-sand-400 uppercase tracking-wider block mb-1">Current Value</label>
            <input
              type="number"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-sand-200 bg-sand-50 text-sm text-sand-900 focus:outline-none focus:border-sand-400 transition-colors"
              placeholder="420000"
            />
          </div>
          <div>
            <label className="text-[11px] font-medium text-sand-400 uppercase tracking-wider block mb-1">Purchase Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-sand-200 bg-sand-50 text-sm text-sand-900 focus:outline-none focus:border-sand-400 transition-colors"
            />
          </div>
        </div>
        <button
          onClick={handleSave}
          className="mt-4 flex items-center gap-1.5 px-4 py-2 bg-sand-800 text-white rounded-lg text-sm font-medium hover:bg-sand-900 transition-colors"
        >
          <Check size={14} />
          Save
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-xl bg-white shadow-card border border-sand-100 p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Building2 size={16} className="text-sand-400" />
          <h3 className="text-sm font-semibold text-sand-800">Property Overview</h3>
        </div>
        <button onClick={startEdit} className="text-sand-400 hover:text-sand-600 transition-colors">
          <Pencil size={14} />
        </button>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <p className="text-[11px] font-medium text-sand-400 uppercase tracking-wider">Purchase Price</p>
          <p className="text-lg font-light text-sand-900 mt-0.5">{formatCurrency(settings!.purchase_price)}</p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-sand-400 uppercase tracking-wider">Current Value</p>
          <p className="text-lg font-light text-sand-900 mt-0.5">{formatCurrency(settings!.current_value)}</p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-sand-400 uppercase tracking-wider">Unrealized Gain</p>
          <p className={`text-lg font-light mt-0.5 ${appreciation >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
            {appreciation >= 0 ? '+' : ''}{formatCurrency(settings!.current_value - settings!.purchase_price)}
          </p>
          <p className="text-[10px] text-sand-400">{appreciation >= 0 ? '+' : ''}{appreciation.toFixed(1)}% total</p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-sand-400 uppercase tracking-wider">Annual Appreciation</p>
          <p className={`text-lg font-light mt-0.5 ${annualAppreciation >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
            {annualAppreciation >= 0 ? '+' : ''}{annualAppreciation.toFixed(1)}%
          </p>
          <p className="text-[10px] text-sand-400">{yearsOwned.toFixed(1)} years owned</p>
        </div>
      </div>
    </div>
  );
}
