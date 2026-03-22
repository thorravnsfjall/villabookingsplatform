import { formatCurrency, calcPricing } from './bookingUtils';
import type { SelectedAddon } from './bookingUtils';

interface Props {
  numNights: number;
  addons: SelectedAddon[];
  depositPercent: number | null;
  onChange: (percent: number | null) => void;
}

const DEPOSIT_OPTIONS = [null, 30, 50] as const;

export default function DepositSelector({ numNights, addons, depositPercent, onChange }: Props) {
  const addonTotal = addons.reduce((s, a) => s + a.price, 0);

  return (
    <div className="space-y-2">
      {DEPOSIT_OPTIONS.map((pct) => {
        const active = depositPercent === pct;
        const { subtotal, amountDueNow, balanceDueOnArrival } = calcPricing(numNights, addonTotal, pct);
        const label = pct === null ? 'Pay in full' : `Pay ${pct}% deposit`;
        const dueNowLabel = pct === null ? formatCurrency(subtotal) : formatCurrency(amountDueNow);
        const subLabel =
          pct === null
            ? 'Full amount charged today'
            : `${formatCurrency(balanceDueOnArrival)} balance due on arrival`;

        return (
          <button
            key={String(pct)}
            type="button"
            onClick={() => onChange(pct)}
            className={`w-full flex items-center justify-between p-3.5 rounded-xl border text-left transition-all duration-150 ${
              active
                ? 'border-amber-400 bg-amber-50 ring-2 ring-amber-100'
                : 'border-stone-200 bg-white hover:border-stone-300'
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all ${
                  active ? 'border-amber-500 bg-amber-500' : 'border-stone-300'
                }`}
              >
                {active && <div className="w-2 h-2 rounded-full bg-white" />}
              </div>
              <div>
                <p className={`text-sm font-semibold ${active ? 'text-amber-800' : 'text-stone-800'}`}>
                  {label}
                </p>
                <p className="text-xs text-stone-400">{subLabel}</p>
              </div>
            </div>
            <span className={`text-sm font-bold ml-2 ${active ? 'text-amber-600' : 'text-stone-600'}`}>
              {dueNowLabel}
            </span>
          </button>
        );
      })}
    </div>
  );
}
