import { CheckCircle, Calendar, MessageCircle, Download } from 'lucide-react';
import { formatDate, formatCurrency, calcPricing, generateICS } from './bookingUtils';
import type { SelectedAddon } from './bookingUtils';

interface Props {
  bookingId: string;
  checkIn: string;
  checkOut: string;
  numNights: number;
  numGuests: number;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  addons: SelectedAddon[];
  depositPercent: number | null;
  paymentProvider: string;
}

export default function SuccessScreen({
  bookingId,
  checkIn,
  checkOut,
  numNights,
  numGuests,
  guestName,
  guestEmail,
  guestPhone,
  addons,
  depositPercent,
  paymentProvider,
}: Props) {
  const ref = bookingId.slice(-8).toUpperCase();
  const addonTotal = addons.reduce((s, a) => s + a.price, 0);
  const { subtotal, amountDueNow, balanceDueOnArrival } = calcPricing(numNights, addonTotal, depositPercent);

  function downloadICS() {
    const ics = generateICS(checkIn, checkOut, guestName);
    const blob = new Blob([ics], { type: 'text/calendar' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'villa-serenity-booking.ics';
    a.click();
    URL.revokeObjectURL(url);
  }

  const whatsappMsg = encodeURIComponent(
    `Hi! I just booked Villa Serenity for ${formatDate(checkIn)} – ${formatDate(checkOut)}. My booking reference is #${ref}. Looking forward to staying!`
  );
  const whatsappUrl = `https://wa.me/62${(guestPhone || '').replace(/\D/g, '').replace(/^0/, '')}?text=${whatsappMsg}`;

  return (
    <div className="min-h-screen bg-gradient-to-br from-stone-50 to-amber-50 flex flex-col items-center justify-center px-5 py-12">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center mb-8">
          <div className="relative mb-5">
            <div className="w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center">
              <CheckCircle size={38} className="text-emerald-500" strokeWidth={1.5} />
            </div>
            <div className="absolute -right-1 -top-1 w-6 h-6 rounded-full bg-amber-400 flex items-center justify-center">
              <span className="text-white text-[10px] font-bold">✓</span>
            </div>
          </div>
          <h1 className="text-2xl font-bold text-stone-900 mb-1">Booking Confirmed!</h1>
          <p className="text-stone-500 text-sm text-center">
            Payment received. Your villa is secured.
          </p>
          <div className="mt-3 px-4 py-1.5 bg-amber-100 rounded-full">
            <span className="text-xs font-bold text-amber-700 tracking-widest">REF #{ref}</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden mb-4 shadow-sm">
          <div className="relative h-28 overflow-hidden">
            <img
              src="https://images.pexels.com/photos/1134176/pexels-photo-1134176.jpeg?auto=compress&cs=tinysrgb&w=800"
              alt="Villa Serenity"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
            <div className="absolute bottom-3 left-4">
              <p className="text-white font-bold text-base">Villa Serenity</p>
              <p className="text-white/70 text-xs">Canggu, Bali, Indonesia</p>
            </div>
          </div>

          <div className="p-4 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-stone-50 rounded-xl p-3">
                <p className="text-[10px] text-stone-400 font-semibold uppercase tracking-wider mb-1">Check-in</p>
                <p className="text-sm font-bold text-stone-800">{formatDate(checkIn)}</p>
                <p className="text-xs text-stone-400">From 2:00 PM</p>
              </div>
              <div className="bg-stone-50 rounded-xl p-3">
                <p className="text-[10px] text-stone-400 font-semibold uppercase tracking-wider mb-1">Check-out</p>
                <p className="text-sm font-bold text-stone-800">{formatDate(checkOut)}</p>
                <p className="text-xs text-stone-400">Before 11:00 AM</p>
              </div>
            </div>

            <div className="flex items-center justify-between text-sm">
              <span className="text-stone-500">{numNights} night{numNights !== 1 ? 's' : ''} · {numGuests} guest{numGuests !== 1 ? 's' : ''}</span>
              <span className="font-bold text-stone-900">{formatCurrency(subtotal)}</span>
            </div>

            {addons.length > 0 && (
              <div className="border-t border-stone-100 pt-2 space-y-1">
                {addons.map((a) => (
                  <div key={a.key} className="flex justify-between text-xs text-stone-500">
                    <span>{a.label}</span>
                    <span>{formatCurrency(a.price)}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="border-t border-stone-100 pt-2 space-y-1.5">
              <div className="flex justify-between text-sm font-semibold text-emerald-700">
                <span>Paid now ({paymentProvider})</span>
                <span>{formatCurrency(amountDueNow)}</span>
              </div>
              {depositPercent !== null && (
                <div className="flex justify-between text-xs text-stone-500">
                  <span>Balance due on arrival</span>
                  <span className="font-medium">{formatCurrency(balanceDueOnArrival)}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-4 mb-4 shadow-sm">
          <p className="text-xs font-bold text-stone-400 uppercase tracking-wider mb-3">What happens next</p>
          <div className="space-y-3">
            {[
              { step: '1', label: 'Booking confirmed', sub: 'Confirmation sent to ' + guestEmail, done: true },
              { step: '2', label: 'Pre-arrival info', sub: 'Check-in instructions sent 48h before arrival', done: false },
              { step: '3', label: 'Check-in', sub: `${formatDate(checkIn)} from 2:00 PM`, done: false },
            ].map(({ step, label, sub, done }) => (
              <div key={step} className="flex items-start gap-3">
                <div className={`w-6 h-6 rounded-full flex-shrink-0 flex items-center justify-center text-xs font-bold mt-0.5 ${done ? 'bg-emerald-100 text-emerald-600' : 'bg-stone-100 text-stone-500'}`}>
                  {done ? '✓' : step}
                </div>
                <div>
                  <p className="text-sm font-semibold text-stone-800">{label}</p>
                  <p className="text-xs text-stone-400">{sub}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={downloadICS}
            className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl border border-stone-200 bg-white text-stone-700 text-sm font-semibold hover:bg-stone-50 transition-colors"
          >
            <Calendar size={15} />
            Add to Calendar
          </button>
          <a
            href={`https://wa.me/6281234567890?text=${whatsappMsg}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-emerald-500 text-white text-sm font-semibold hover:bg-emerald-400 transition-colors"
          >
            <MessageCircle size={15} />
            WhatsApp Host
          </a>
        </div>
      </div>
    </div>
  );
}
