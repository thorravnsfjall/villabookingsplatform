import { useState, useEffect, useMemo } from 'react';
import {
  Star, MapPin, ChevronLeft, ChevronRight, Wifi, Car, Utensils, Wind,
  Waves, TreePine, Users, Moon, ArrowRight, ArrowLeft, Shield, Check,
  Flame, Coffee,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import ProgressBar from '../components/booking/ProgressBar';
import AvailabilityCalendar from '../components/booking/AvailabilityCalendar';
import AddonsSelector from '../components/booking/AddonsSelector';
import BookingSummaryCard from '../components/booking/BookingSummaryCard';
import GuestDetailsForm from '../components/booking/GuestDetailsForm';
import type { GuestDetails } from '../components/booking/GuestDetailsForm';
import PaymentMethodSelector from '../components/booking/PaymentMethodSelector';
import DepositSelector from '../components/booking/DepositSelector';
import StripePaymentForm from '../components/booking/StripePaymentForm';
import AirwallexPaymentForm from '../components/booking/AirwallexPaymentForm';
import SuccessScreen from '../components/booking/SuccessScreen';
import {
  NIGHTLY_RATE, CLEANING_FEE, MAX_GUESTS, VILLA_ID, PHOTOS,
  todayStr, addDays, diffDays, formatDate, formatCurrency,
  hasConflict, calcPricing,
} from '../components/booking/bookingUtils';
import type { BookingStep, PaymentProvider, SelectedAddon } from '../components/booking/bookingUtils';

const AMENITIES = [
  { icon: Wifi, label: 'High-speed WiFi' },
  { icon: Waves, label: 'Private pool' },
  { icon: Car, label: 'Private parking' },
  { icon: Utensils, label: 'Full kitchen' },
  { icon: Wind, label: 'Air conditioning' },
  { icon: TreePine, label: 'Tropical garden' },
  { icon: Flame, label: 'BBQ area' },
  { icon: Coffee, label: 'Daily breakfast' },
];

const HIGHLIGHTS = [
  { label: '4 Bedrooms', sub: 'Sleeps up to 10 guests' },
  { label: '4 Bathrooms', sub: 'En-suite & open-air' },
  { label: '800m²', sub: 'Private villa compound' },
  { label: 'Canggu', sub: '5 min walk to beach' },
];

export default function BookingPage() {
  const today = todayStr();
  const [step, setStep] = useState<BookingStep>('showcase');
  const [photoIdx, setPhotoIdx] = useState(0);
  const [checkIn, setCheckIn] = useState(addDays(today, 7));
  const [checkOut, setCheckOut] = useState(addDays(today, 14));
  const [calMode, setCalMode] = useState<'checkin' | 'checkout'>('checkin');
  const [numGuests, setNumGuests] = useState(2);
  const [addons, setAddons] = useState<SelectedAddon[]>([]);
  const [guestDetails, setGuestDetails] = useState<GuestDetails>({
    name: '', email: '', phone: '', nationality: '', notes: '',
  });
  const [detailErrors, setDetailErrors] = useState<Partial<Record<keyof GuestDetails, string>>>({});
  const [paymentProvider, setPaymentProvider] = useState<PaymentProvider>('stripe');
  const [depositPercent, setDepositPercent] = useState<number | null>(null);
  const [blockedDates, setBlockedDates] = useState<Array<{ check_in: string; check_out: string }>>([]);
  const [pendingBookingId, setPendingBookingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const numNights = useMemo(() => Math.max(1, diffDays(checkIn, checkOut)), [checkIn, checkOut]);
  const addonTotal = useMemo(() => addons.reduce((s, a) => s + a.price, 0), [addons]);
  const { subtotal, amountDueNow, balanceDueOnArrival } = useMemo(
    () => calcPricing(numNights, addonTotal, depositPercent),
    [numNights, addonTotal, depositPercent]
  );
  const conflict = useMemo(() => hasConflict(checkIn, checkOut, blockedDates), [checkIn, checkOut, blockedDates]);

  useEffect(() => {
    supabase
      .from('bookings')
      .select('check_in, check_out')
      .eq('villa_id', VILLA_ID)
      .neq('status', 'cancelled')
      .then(({ data }) => { if (data) setBlockedDates(data); });
  }, []);

  useEffect(() => {
    if (step !== 'showcase') return;
    const timer = setInterval(() => setPhotoIdx((i) => (i + 1) % PHOTOS.length), 5000);
    return () => clearInterval(timer);
  }, [step]);

  function validateDetails(): boolean {
    const errs: Partial<Record<keyof GuestDetails, string>> = {};
    if (!guestDetails.name.trim()) errs.name = 'Please enter your full name';
    if (!guestDetails.email.trim()) errs.email = 'Please enter your email address';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guestDetails.email)) errs.email = 'Please enter a valid email';
    setDetailErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function createPendingBooking(): Promise<string | null> {
    setSubmitting(true);
    setSubmitError('');
    try {
      const { data, error } = await supabase.from('bookings').insert({
        villa_id: VILLA_ID,
        guest_name: guestDetails.name.trim(),
        guest_email: guestDetails.email.trim(),
        guest_phone: guestDetails.phone.trim(),
        guest_nationality: guestDetails.nationality,
        num_guests: numGuests,
        check_in: checkIn,
        check_out: checkOut,
        num_nights: numNights,
        source: 'direct',
        status: 'pending',
        nightly_rate: NIGHTLY_RATE,
        cleaning_fee: CLEANING_FEE,
        gross_amount: subtotal,
        ota_fee_percent: 0,
        ota_fee_amount: 0,
        payment_fee_percent: 0,
        payment_fee_amount: 0,
        discount_amount: 0,
        taxes_amount: 0,
        net_revenue: subtotal,
        addon_revenue: addonTotal,
        payment_status: 'pending',
        payment_method: paymentProvider,
        deposit_paid: 0,
        balance_remaining: subtotal,
        deposit_percent: depositPercent,
        payment_provider: paymentProvider,
        ota_reference: '',
        notes: guestDetails.notes.trim(),
        internal_notes: '',
        inquiry_at: new Date().toISOString(),
        confirmed_at: null,
        deposit_paid_at: null,
        checkin_completed_at: null,
        checkout_completed_at: null,
        review_requested_at: null,
      }).select('id').single();

      if (error) throw error;
      if (addons.length > 0 && data?.id) {
        await supabase.from('booking_addons').insert(
          addons.map((a) => ({
            booking_id: data.id,
            type: a.key,
            description: a.label,
            amount: a.price,
          }))
        );
      }
      return data?.id || null;
    } catch (e: any) {
      setSubmitError(e?.message || 'Failed to create booking. Please try again.');
      return null;
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePaymentSuccess(paymentIntentId: string) {
    if (!pendingBookingId) return;
    await supabase.from('bookings').update({
      payment_status: depositPercent !== null ? 'partial' : 'paid',
      payment_method: paymentProvider,
      payment_intent_id: paymentIntentId,
      payment_provider: paymentProvider,
      deposit_paid: amountDueNow,
      balance_remaining: balanceDueOnArrival,
      confirmed_at: new Date().toISOString(),
      deposit_paid_at: new Date().toISOString(),
      status: 'confirmed',
    }).eq('id', pendingBookingId);
    setStep('success');
  }

  async function handleGoToPayment() {
    if (!validateDetails()) return;
    const id = await createPendingBooking();
    if (id) {
      setPendingBookingId(id);
      setStep('payment');
    }
  }

  if (step === 'success' && pendingBookingId) {
    return (
      <SuccessScreen
        bookingId={pendingBookingId}
        checkIn={checkIn}
        checkOut={checkOut}
        numNights={numNights}
        numGuests={numGuests}
        guestName={guestDetails.name}
        guestEmail={guestDetails.email}
        guestPhone={guestDetails.phone}
        addons={addons}
        depositPercent={depositPercent}
        paymentProvider={paymentProvider}
      />
    );
  }

  return (
    <div className="min-h-screen bg-stone-50">
      {step === 'showcase' && (
        <ShowcaseStep
          photoIdx={photoIdx}
          setPhotoIdx={setPhotoIdx}
          onBook={() => setStep('dates')}
        />
      )}

      {step === 'dates' && (
        <>
          <Header onBack={() => setStep('showcase')} title="Select Dates" />
          <ProgressBar step="dates" />
          <div className="max-w-lg mx-auto px-4 pt-5 pb-32 space-y-5">
            <div className="bg-white rounded-2xl border border-stone-200 p-4">
              <div className="grid grid-cols-2 gap-2 mb-5">
                <button
                  type="button"
                  onClick={() => setCalMode('checkin')}
                  className={`rounded-xl border px-3 py-2.5 text-left transition-all ${calMode === 'checkin' ? 'border-amber-400 bg-amber-50' : 'border-stone-200'}`}
                >
                  <p className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">Check-in</p>
                  <p className="text-sm font-bold text-stone-800 mt-0.5">{formatDate(checkIn)}</p>
                </button>
                <button
                  type="button"
                  onClick={() => setCalMode('checkout')}
                  className={`rounded-xl border px-3 py-2.5 text-left transition-all ${calMode === 'checkout' ? 'border-amber-400 bg-amber-50' : 'border-stone-200'}`}
                >
                  <p className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">Check-out</p>
                  <p className="text-sm font-bold text-stone-800 mt-0.5">{formatDate(checkOut)}</p>
                </button>
              </div>

              <AvailabilityCalendar
                checkIn={checkIn}
                checkOut={checkOut}
                blockedRanges={blockedDates}
                onSelectCheckIn={(d) => { setCheckIn(d); if (d >= checkOut) setCheckOut(addDays(d, 7)); }}
                onSelectCheckOut={(d) => setCheckOut(d)}
                selectingMode={calMode}
                onModeChange={setCalMode}
              />

              {conflict && (
                <div className="mt-4 bg-red-50 border border-red-200 rounded-xl px-3 py-2.5 text-xs text-red-600">
                  These dates overlap with an existing booking. Please choose different dates.
                </div>
              )}

              {!conflict && (
                <div className="mt-4 flex items-center justify-between bg-amber-50 border border-amber-200 rounded-xl px-3 py-2.5">
                  <div className="flex items-center gap-1.5">
                    <Moon size={13} className="text-amber-600" />
                    <span className="text-sm font-bold text-amber-700">{numNights} night{numNights !== 1 ? 's' : ''}</span>
                  </div>
                  <span className="text-sm font-bold text-amber-700">{formatCurrency(NIGHTLY_RATE * numNights)}</span>
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-stone-200 p-4">
              <p className="text-[11px] font-bold text-stone-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                <Users size={11} />
                Number of Guests
              </p>
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setNumGuests((g) => Math.max(1, g - 1))}
                  className="w-11 h-11 rounded-xl bg-stone-100 flex items-center justify-center text-stone-700 text-xl font-medium hover:bg-stone-200 transition-colors"
                >
                  −
                </button>
                <div className="text-center">
                  <span className="text-2xl font-bold text-stone-900">{numGuests}</span>
                  <p className="text-xs text-stone-400">Max {MAX_GUESTS}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setNumGuests((g) => Math.min(MAX_GUESTS, g + 1))}
                  className="w-11 h-11 rounded-xl bg-stone-100 flex items-center justify-center text-stone-700 text-xl font-medium hover:bg-stone-200 transition-colors"
                >
                  +
                </button>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-stone-200 p-4">
              <p className="text-[11px] font-bold text-stone-400 uppercase tracking-wider mb-3">Optional Add-ons</p>
              <AddonsSelector selected={addons} onChange={setAddons} />
            </div>

            {!conflict && (
              <div className="bg-white rounded-2xl border border-stone-200 p-4 space-y-2">
                <p className="text-sm font-bold text-stone-800 mb-2">Price Summary</p>
                <div className="flex justify-between text-sm text-stone-500">
                  <span>{formatCurrency(NIGHTLY_RATE)} × {numNights} night{numNights !== 1 ? 's' : ''}</span>
                  <span>{formatCurrency(NIGHTLY_RATE * numNights)}</span>
                </div>
                <div className="flex justify-between text-sm text-stone-500">
                  <span>Cleaning fee</span>
                  <span>{formatCurrency(CLEANING_FEE)}</span>
                </div>
                {addons.map((a) => (
                  <div key={a.key} className="flex justify-between text-sm text-stone-500">
                    <span>{a.label}</span>
                    <span>{formatCurrency(a.price)}</span>
                  </div>
                ))}
                <div className="flex justify-between text-base font-bold text-stone-900 pt-2 border-t border-stone-100">
                  <span>Total</span>
                  <span>{formatCurrency(subtotal)}</span>
                </div>
              </div>
            )}
          </div>

          <StickyFooter
            label={`Continue — ${formatCurrency(subtotal)}`}
            disabled={conflict || numNights < 1}
            onClick={() => setStep('details')}
          />
        </>
      )}

      {step === 'details' && (
        <>
          <Header onBack={() => setStep('dates')} title="Your Details" />
          <ProgressBar step="details" />
          <div className="max-w-lg mx-auto px-4 pt-5 pb-32 space-y-4">
            <BookingSummaryCard
              checkIn={checkIn}
              checkOut={checkOut}
              numNights={numNights}
              numGuests={numGuests}
              addons={addons}
              depositPercent={depositPercent}
              collapsible
            />
            <div className="bg-white rounded-2xl border border-stone-200 p-4">
              <GuestDetailsForm
                details={guestDetails}
                onChange={setGuestDetails}
                errors={detailErrors}
              />
            </div>
            {submitError && (
              <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-600">
                {submitError}
              </div>
            )}
          </div>

          <StickyFooter
            label="Continue to Payment"
            disabled={submitting}
            loading={submitting}
            onClick={handleGoToPayment}
          />
        </>
      )}

      {step === 'payment' && pendingBookingId && (
        <>
          <Header onBack={() => setStep('details')} title="Payment" />
          <ProgressBar step="payment" />
          <div className="max-w-lg mx-auto px-4 pt-5 pb-10 space-y-4">
            <BookingSummaryCard
              checkIn={checkIn}
              checkOut={checkOut}
              numNights={numNights}
              numGuests={numGuests}
              addons={addons}
              depositPercent={depositPercent}
              collapsible
            />

            <div className="bg-white rounded-2xl border border-stone-200 p-4">
              <p className="text-[11px] font-bold text-stone-400 uppercase tracking-wider mb-3">Payment Schedule</p>
              <DepositSelector
                numNights={numNights}
                addons={addons}
                depositPercent={depositPercent}
                onChange={setDepositPercent}
              />
            </div>

            <div className="bg-white rounded-2xl border border-stone-200 p-4">
              <p className="text-[11px] font-bold text-stone-400 uppercase tracking-wider mb-3">Payment Method</p>
              <PaymentMethodSelector selected={paymentProvider} onChange={setPaymentProvider} />
            </div>

            <div className="bg-white rounded-2xl border border-stone-200 p-4">
              <p className="text-[11px] font-bold text-stone-400 uppercase tracking-wider mb-4">
                Card Details — {formatCurrency(amountDueNow)} due now
              </p>

              {paymentProvider === 'stripe' ? (
                <StripePaymentForm
                  amountDueNow={amountDueNow}
                  bookingId={pendingBookingId}
                  customerEmail={guestDetails.email}
                  customerName={guestDetails.name}
                  onSuccess={handlePaymentSuccess}
                  onError={(msg) => setSubmitError(msg)}
                />
              ) : (
                <AirwallexPaymentForm
                  amountDueNow={amountDueNow}
                  bookingId={pendingBookingId}
                  customerEmail={guestDetails.email}
                  customerName={guestDetails.name}
                  onSuccess={handlePaymentSuccess}
                  onError={(msg) => setSubmitError(msg)}
                />
              )}
            </div>

            <div className="flex items-center gap-3 bg-stone-50 border border-stone-200 rounded-xl p-3">
              <Shield size={16} className="text-stone-400 flex-shrink-0" />
              <p className="text-xs text-stone-500 leading-relaxed">
                Your payment is fully encrypted and processed by{' '}
                {paymentProvider === 'stripe' ? 'Stripe' : 'Airwallex'}. We never store card details.
                Full refund if cancelled 14+ days before check-in.
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function Header({ onBack, title }: { onBack: () => void; title: string }) {
  return (
    <div className="bg-white border-b border-stone-100 px-4 py-3 flex items-center gap-3 sticky top-0 z-20">
      <button
        type="button"
        onClick={onBack}
        className="w-9 h-9 rounded-xl bg-stone-100 flex items-center justify-center text-stone-600 hover:bg-stone-200 transition-colors"
      >
        <ArrowLeft size={16} />
      </button>
      <span className="font-bold text-stone-900">{title}</span>
    </div>
  );
}

function StickyFooter({
  label,
  disabled,
  loading,
  onClick,
}: {
  label: string;
  disabled?: boolean;
  loading?: boolean;
  onClick: () => void;
}) {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-stone-200 px-4 py-4 safe-area-pb">
      <div className="max-w-lg mx-auto">
        <button
          type="button"
          onClick={onClick}
          disabled={disabled || loading}
          className="w-full py-4 rounded-2xl bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-white font-bold text-base disabled:opacity-40 transition-all flex items-center justify-center gap-2 shadow-lg shadow-amber-200"
        >
          {loading ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>Please wait...</span>
            </>
          ) : (
            <>
              <span>{label}</span>
              <ArrowRight size={18} />
            </>
          )}
        </button>
      </div>
    </div>
  );
}

function ShowcaseStep({
  photoIdx,
  setPhotoIdx,
  onBook,
}: {
  photoIdx: number;
  setPhotoIdx: (i: number) => void;
  onBook: () => void;
}) {
  return (
    <div className="flex flex-col min-h-screen">
      <div className="relative h-[60vh] overflow-hidden flex-shrink-0">
        {PHOTOS.map((src, i) => (
          <img
            key={src}
            src={src}
            alt="Villa Serenity"
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${i === photoIdx ? 'opacity-100' : 'opacity-0'}`}
          />
        ))}
        <div className="absolute inset-0 bg-gradient-to-b from-black/5 via-transparent to-black/70" />

        <button
          type="button"
          onClick={() => setPhotoIdx((i) => (i - 1 + PHOTOS.length) % PHOTOS.length)}
          className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/25 backdrop-blur-sm flex items-center justify-center text-white hover:bg-black/40 transition-colors"
        >
          <ChevronLeft size={18} />
        </button>
        <button
          type="button"
          onClick={() => setPhotoIdx((i) => (i + 1) % PHOTOS.length)}
          className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/25 backdrop-blur-sm flex items-center justify-center text-white hover:bg-black/40 transition-colors"
        >
          <ChevronRight size={18} />
        </button>

        <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-1.5">
          {PHOTOS.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setPhotoIdx(i)}
              className={`h-1 rounded-full transition-all duration-300 ${i === photoIdx ? 'bg-white w-5' : 'bg-white/40 w-1.5'}`}
            />
          ))}
        </div>

        <div className="absolute bottom-0 left-0 right-0 px-5 pb-6">
          <div className="flex items-center gap-1 mb-1.5">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star key={s} size={11} fill="#f59e0b" className="text-amber-400" />
            ))}
            <span className="text-white/80 text-xs ml-1">5.0 · 48 reviews</span>
          </div>
          <h1 className="text-3xl font-bold text-white leading-tight">Villa Serenity</h1>
          <div className="flex items-center gap-1.5 mt-1">
            <MapPin size={12} className="text-white/70" />
            <span className="text-white/70 text-sm">Canggu, Bali, Indonesia</span>
          </div>
        </div>
      </div>

      <div className="flex-1 bg-white px-5 py-5 space-y-5">
        <div className="grid grid-cols-4 gap-3">
          {HIGHLIGHTS.map(({ label, sub }) => (
            <div key={label} className="text-center">
              <p className="text-sm font-bold text-stone-900">{label}</p>
              <p className="text-[10px] text-stone-400 mt-0.5 leading-tight">{sub}</p>
            </div>
          ))}
        </div>

        <p className="text-sm text-stone-600 leading-relaxed">
          A stunning private villa nestled in the heart of Canggu, Bali. Experience the perfect blend
          of luxury and authentic Balinese culture with a private pool, lush tropical garden, and
          breathtaking rice field views.
        </p>

        <div>
          <p className="text-[11px] font-bold text-stone-400 uppercase tracking-wider mb-3">Amenities</p>
          <div className="grid grid-cols-2 gap-2">
            {AMENITIES.map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-amber-50 flex items-center justify-center flex-shrink-0">
                  <Icon size={13} className="text-amber-600" />
                </div>
                <span className="text-xs text-stone-600">{label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-stone-50 rounded-2xl border border-stone-200 p-4">
          <p className="text-[11px] font-bold text-stone-400 uppercase tracking-wider mb-2.5">House Rules</p>
          <div className="space-y-1.5">
            {[
              'Check-in: 2:00 PM – 10:00 PM',
              'Checkout: before 11:00 AM',
              'No smoking inside the villa',
              'No parties or events',
              'Pets not allowed',
            ].map((rule) => (
              <div key={rule} className="flex items-center gap-2 text-xs text-stone-600">
                <Check size={11} className="text-amber-500 flex-shrink-0" />
                {rule}
              </div>
            ))}
          </div>
        </div>

        <div className="pb-6">
          <div className="flex items-baseline gap-1 mb-1">
            <span className="text-3xl font-bold text-stone-900">{formatCurrency(NIGHTLY_RATE)}</span>
            <span className="text-stone-400 text-sm">/ night</span>
          </div>
          <p className="text-xs text-stone-400 mb-4">+ {formatCurrency(CLEANING_FEE)} cleaning fee · No booking fees</p>
          <button
            type="button"
            onClick={onBook}
            className="w-full py-4 rounded-2xl bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-white font-bold text-base transition-all flex items-center justify-center gap-2 shadow-lg shadow-amber-200"
          >
            <span>Check Availability</span>
            <ArrowRight size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
