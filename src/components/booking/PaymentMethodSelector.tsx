import { CreditCard, Landmark } from 'lucide-react';
import type { PaymentProvider } from './bookingUtils';

interface Props {
  selected: PaymentProvider;
  onChange: (provider: PaymentProvider) => void;
}

export default function PaymentMethodSelector({ selected, onChange }: Props) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <button
        type="button"
        onClick={() => onChange('stripe')}
        className={`flex flex-col items-center gap-2 p-4 rounded-xl border transition-all duration-150 ${
          selected === 'stripe'
            ? 'border-amber-400 bg-amber-50 ring-2 ring-amber-100'
            : 'border-stone-200 bg-white hover:border-stone-300'
        }`}
      >
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center ${
            selected === 'stripe' ? 'bg-amber-500 text-white' : 'bg-stone-100 text-stone-500'
          }`}
        >
          <CreditCard size={20} />
        </div>
        <div className="text-center">
          <p className={`text-sm font-bold ${selected === 'stripe' ? 'text-amber-800' : 'text-stone-800'}`}>
            Card
          </p>
          <p className="text-[10px] text-stone-400 leading-tight">Visa / Mastercard<br />via Stripe</p>
        </div>
        {selected === 'stripe' && (
          <div className="w-4 h-4 rounded-full bg-amber-500 flex items-center justify-center">
            <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
              <path d="M1.5 4l2 2 3-3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        )}
      </button>

      <button
        type="button"
        onClick={() => onChange('airwallex')}
        className={`flex flex-col items-center gap-2 p-4 rounded-xl border transition-all duration-150 ${
          selected === 'airwallex'
            ? 'border-amber-400 bg-amber-50 ring-2 ring-amber-100'
            : 'border-stone-200 bg-white hover:border-stone-300'
        }`}
      >
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center ${
            selected === 'airwallex' ? 'bg-amber-500 text-white' : 'bg-stone-100 text-stone-500'
          }`}
        >
          <Landmark size={20} />
        </div>
        <div className="text-center">
          <p className={`text-sm font-bold ${selected === 'airwallex' ? 'text-amber-800' : 'text-stone-800'}`}>
            Local Pay
          </p>
          <p className="text-[10px] text-stone-400 leading-tight">GoPay / OVO<br />Bank Transfer</p>
        </div>
        {selected === 'airwallex' && (
          <div className="w-4 h-4 rounded-full bg-amber-500 flex items-center justify-center">
            <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
              <path d="M1.5 4l2 2 3-3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        )}
      </button>
    </div>
  );
}
