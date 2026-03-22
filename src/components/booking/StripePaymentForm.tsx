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
    Stripe?: (key: string) => any;
  }
}

export default function StripePaymentForm({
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
  const [stripeReady, setStripeReady] = useState(false);
  const stripeRef = useRef<any>(null);
  const elementsRef = useRef<any>(null);
  const cardRef = useRef<any>(null);
  const mountedRef = useRef(false);
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        if (!window.Stripe) {
          await new Promise<void>((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://js.stripe.com/v3/';
            script.onload = () => resolve();
            script.onerror = () => reject(new Error('Failed to load Stripe'));
            document.head.appendChild(script);
          });
        }

        const res = await fetch(`${supabaseUrl}/functions/v1/create-stripe-intent`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${supabaseKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            amount: amountDueNow,
            currency: 'usd',
            bookingId,
            customerEmail,
            customerName,
          }),
        });

        const data = await res.json();

        if (!res.ok || data.error) {
          throw new Error(data.error || 'Failed to create payment intent');
        }

        if (cancelled) return;

        const stripe = window.Stripe!(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || 'pk_test_placeholder');
        stripeRef.current = stripe;

        const elements = stripe.elements({ clientSecret: data.clientSecret });
        elementsRef.current = elements;

        const card = elements.create('payment');
        cardRef.current = card;

        if (!mountedRef.current) {
          card.mount('#stripe-payment-element');
          mountedRef.current = true;
        }

        card.on('change', (event: any) => {
          if (event.error) setError(event.error.message);
          else setError('');
        });

        setStripeReady(true);
      } catch (err: any) {
        if (!cancelled) {
          setError(err.message || 'Failed to load payment form');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    init();
    return () => { cancelled = true; };
  }, [bookingId, amountDueNow]);

  async function handlePay() {
    if (!stripeRef.current || !elementsRef.current) return;
    setPaying(true);
    setError('');

    const { error: confirmError, paymentIntent } = await stripeRef.current.confirmPayment({
      elements: elementsRef.current,
      confirmParams: { return_url: window.location.href },
      redirect: 'if_required',
    });

    if (confirmError) {
      setError(confirmError.message || 'Payment failed');
      setPaying(false);
    } else if (paymentIntent && paymentIntent.status === 'succeeded') {
      onSuccess(paymentIntent.id);
    } else {
      setError('Payment did not complete. Please try again.');
      setPaying(false);
    }
  }

  return (
    <div className="space-y-4">
      {loading && (
        <div className="flex items-center justify-center py-8">
          <div className="w-6 h-6 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
          <span className="ml-3 text-sm text-stone-500">Loading payment form...</span>
        </div>
      )}

      <div id="stripe-payment-element" className={loading ? 'hidden' : ''} />

      {error && (
        <div className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-xl px-3 py-2.5">
          <AlertCircle size={14} className="text-red-500 mt-0.5 flex-shrink-0" />
          <p className="text-xs text-red-600">{error}</p>
        </div>
      )}

      {!loading && stripeReady && (
        <button
          type="button"
          onClick={handlePay}
          disabled={paying}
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
              <span>Pay {formatCurrency(amountDueNow)} securely</span>
            </>
          )}
        </button>
      )}

      <div className="flex items-center justify-center gap-1.5 text-stone-400">
        <Lock size={10} />
        <span className="text-[10px]">Payments secured by Stripe · 256-bit SSL encryption</span>
      </div>
    </div>
  );
}
