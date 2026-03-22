import { Plus, Minus, Check } from 'lucide-react';
import { ADDONS, formatCurrency } from './bookingUtils';
import type { SelectedAddon, AddonKey } from './bookingUtils';

interface Props {
  selected: SelectedAddon[];
  onChange: (addons: SelectedAddon[]) => void;
}

export default function AddonsSelector({ selected, onChange }: Props) {
  const selectedKeys = new Set(selected.map((a) => a.key));

  function toggle(addon: SelectedAddon) {
    if (selectedKeys.has(addon.key)) {
      onChange(selected.filter((a) => a.key !== addon.key));
    } else {
      onChange([...selected, addon]);
    }
  }

  return (
    <div className="space-y-2">
      {ADDONS.map((addon) => {
        const active = selectedKeys.has(addon.key);
        return (
          <button
            key={addon.key}
            type="button"
            onClick={() => toggle(addon)}
            className={`w-full flex items-center gap-3 p-3 rounded-xl border text-left transition-all duration-150 ${
              active
                ? 'border-amber-400 bg-amber-50'
                : 'border-stone-200 bg-white hover:border-stone-300'
            }`}
          >
            <div
              className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 transition-all ${
                active ? 'bg-amber-500 text-white' : 'bg-stone-100 text-stone-400'
              }`}
            >
              {active ? <Check size={12} /> : <Plus size={12} />}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <span className={`text-sm font-semibold ${active ? 'text-amber-700' : 'text-stone-800'}`}>
                  {addon.label}
                </span>
                <span className={`text-sm font-bold ml-2 ${active ? 'text-amber-600' : 'text-stone-600'}`}>
                  +{formatCurrency(addon.price)}
                </span>
              </div>
              <p className="text-xs text-stone-400 mt-0.5 truncate">{addon.description}</p>
            </div>
          </button>
        );
      })}
    </div>
  );
}
