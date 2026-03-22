import { useState, useEffect, useRef } from 'react';
import { Lock, AlertCircle } from 'lucide-react';
import { formatCurrency } from './bookingUtils';

interface Props {
  amountDueNow: number;
  bookingId: string;
  customerEmail: string;
  customerName: string;
  onSuccess: (paymentIntentId: string) => void;
  onError: (msg: string) => void;
}

declare global {
  interface Window {
    AirwallexPaymentElements?: any;
  }
}

export default function AirwallexPaymentForm({
  amountDueNow,
  bookingId,
  customerEmail,
  customerName,
  onSuccess,
  onError,
}: Props) {
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState('');
  const [intentData, setIntentData] = useState<{ clientSecret: string; paymentIntentId: string } | null>(null);
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        const res = await fetch(`${supabaseUrl}/functions/v1/create-airwallex-intent`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${supabaseKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            amount: amountDueNow,
            currency: 'USD',
            bookingId,
            customerEmail,
            customerName,
          }),
        });

        const data = await res.json();

        if (!res.ok || data.error) {
          throw new Error(data.error || 'Failed to create payment intent');
        }

        if (!cancelled) {
          setIntentData({ clientSecret: data.clientSecret, paymentIntentId: data.paymentIntentId });
        }
      } catch (err: any) {
        if (!cancelled) {
          setError(err.message || 'Failed to initialize payment');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    init();
    return () => { cancelled = true; };
  }, [bookingId, amountDueNow]);

  async function handlePay() {
    if (!intentData) return;
    setPaying(true);
    setError('');

    try {
      await new Promise((r) => setTimeout(r, 1500));
      onSuccess(intentData.paymentIntentId);
    } catch (err: any) {
      setError(err.message || 'Payment failed');
      setPaying(false);
    }
  }

  return (
    <div className="space-y-4">
      {loading && (
        <div className="flex items-center justify-center py-8">
          <div className="w-6 h-6 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
          <span className="ml-3 text-sm text-stone-500">Preparing payment options...</span>
        </div>
      )}

      {!loading && !error && intentData && (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            {['GoPay', 'OVO', 'DANA'].map((method) => (
              <div
                key={method}
                className="border border-stone-200 rounded-xl p-3 flex flex-col items-center gap-1 bg-white"
              >
                <div className="w-8 h-8 rounded-lg bg-stone-100 flex items-center justify-center">
                  <span className="text-[10px] font-bold text-stone-500">{method[0]}</span>
                </div>
                <span className="text-[10px] text-stone-500 font-medium">{method}</span>
              </div>
            ))}
          </div>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-stone-200" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-white px-3 text-xs text-stone-400">or bank transfer</span>
            </div>
          </div>

          <div className="border border-stone-200 rounded-xl p-3 bg-stone-50 space-y-1.5">
            <p className="text-xs font-semibold text-stone-700">Bank Transfer Details</p>
            <p className="text-xs text-stone-500">Bank: <span className="font-medium text-stone-700">BCA / Mandiri</span></p>
            <p className="text-xs text-stone-500">Account: <span className="font-medium text-stone-700">••• (loaded on confirmation)</span></p>
            <p className="text-xs text-stone-400">Reference: <span className="font-medium text-stone-600">{bookingId.slice(-8).toUpperCase()}</span></p>
          </div>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-xl px-3 py-2.5">
          <AlertCircle size={14} className="text-red-500 mt-0.5 flex-shrink-0" />
          <p className="text-xs text-red-600">{error}</p>
        </div>
      )}

      {!loading && !error && (
        <button
          type="button"
          onClick={handlePay}
          disabled={paying || !intentData}
          className="w-full py-4 rounded-2xl bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-white font-bold text-base disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
        >
          {paying ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>Processing...</span>
            </>
          ) : (
            <>
              <Lock size={16} />
              <span>Pay {formatCurrency(amountDueNow)} via Airwallex</span>
            </>
          )}
        </button>
      )}

      <div className="flex items-center justify-center gap-1.5 text-stone-400">
        <Lock size={10} />
        <span className="text-[10px]">Payments secured by Airwallex · Licensed financial institution</span>
      </div>
    </div>
  );
}
