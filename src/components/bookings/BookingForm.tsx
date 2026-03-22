import { useState, useEffect } from 'react';
import { X, ChevronDown } from 'lucide-react';
import { Booking, BookingFormData, BookingSource, BookingStatus, PaymentStatus, PaymentMethod } from '../../lib/types';
import { SOURCE_CONFIG, diffDays } from '../../lib/utils';
import { todayStr } from '../../lib/utils';

interface Props {
  booking?: Booking | null;
  onClose: () => void;
  onSave: (data: BookingFormData) => void;
}

const SOURCES: BookingSource[] = ['direct', 'airbnb', 'booking_com', 'agoda', 'referral', 'whatsapp', 'agent', 'repeat_guest', 'owner', 'maintenance', 'other'];
const STATUSES: BookingStatus[] = ['confirmed', 'pending', 'cancelled', 'completed', 'blocked'];
const PAYMENT_STATUSES: PaymentStatus[] = ['pending', 'partial', 'paid', 'overdue', 'refunded', 'cancelled'];
const PAYMENT_METHODS: PaymentMethod[] = ['bank_transfer', 'cash', 'airwallex', 'stripe', 'ota_payout', 'other'];

const DEFAULT_OTA_FEES: Partial<Record<BookingSource, number>> = {
  airbnb: 15,
  booking_com: 18,
  agoda: 16,
  agent: 10,
};

function Field({ label, children, required }: { label: string; children: React.ReactNode; required?: boolean }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-medium text-sand-500">
        {label}{required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      {children}
    </div>
  );
}

const inputCls = "w-full bg-sand-50 border border-sand-200 rounded-xl px-3.5 py-3 text-sm text-sand-900 placeholder-sand-400 focus:outline-none focus:border-sand-400 focus:ring-1 focus:ring-sand-200";
const selectCls = `${inputCls} appearance-none`;

export default function BookingForm({ booking, onClose, onSave }: Props) {
  const today = todayStr();
  const tomorrow = new Date(today + 'T00:00:00');
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split('T')[0];

  const [form, setForm] = useState<BookingFormData>({
    villa_id: 'villa-1',
    guest_name: '',
    guest_email: '',
    guest_phone: '',
    guest_nationality: '',
    num_guests: 2,
    check_in: today,
    check_out: tomorrowStr,
    source: 'direct',
    status: 'confirmed',
    nightly_rate: 0,
    num_nights: 1,
    cleaning_fee: 80,
    gross_amount: 0,
    ota_fee_percent: 0,
    ota_fee_amount: 0,
    payment_fee_percent: 0,
    payment_fee_amount: 0,
    discount_amount: 0,
    taxes_amount: 0,
    net_revenue: 0,
    addon_revenue: 0,
    payment_status: 'pending',
    payment_method: 'bank_transfer',
    deposit_paid: 0,
    balance_remaining: 0,
    ota_reference: '',
    inquiry_at: null,
    confirmed_at: new Date().toISOString(),
    deposit_paid_at: null,
    checkin_completed_at: null,
    checkout_completed_at: null,
    review_requested_at: null,
    notes: '',
    internal_notes: '',
  });

  const [activeSection, setActiveSection] = useState<'guest' | 'dates' | 'financial' | 'payment' | 'notes'>('guest');

  useEffect(() => {
    if (booking) {
      const { id, created_at, updated_at, addons, ...rest } = booking;
      setForm(rest as BookingFormData);
    }
  }, [booking]);

  function set<K extends keyof BookingFormData>(key: K, value: BookingFormData[K]) {
    setForm((f) => {
      const updated = { ...f, [key]: value };

      if (key === 'source') {
        const src = value as BookingSource;
        updated.ota_fee_percent = DEFAULT_OTA_FEES[src] || 0;
        if (src === 'owner' || src === 'maintenance') {
          updated.nightly_rate = 0;
          updated.cleaning_fee = 0;
          updated.payment_status = 'paid';
          updated.status = src === 'maintenance' ? 'blocked' : 'confirmed';
        }
      }

      if (['check_in', 'check_out'].includes(key as string)) {
        const ci = key === 'check_in' ? (value as string) : updated.check_in;
        const co = key === 'check_out' ? (value as string) : updated.check_out;
        if (ci && co) {
          updated.num_nights = Math.max(1, diffDays(ci, co));
        }
      }

      const nights = updated.num_nights;
      const gross = updated.nightly_rate * nights + updated.cleaning_fee;
      const otaFee = (gross * updated.ota_fee_percent) / 100;
      const payFee = (gross * updated.payment_fee_percent) / 100;
      const net = gross - otaFee - payFee - updated.discount_amount;
      updated.gross_amount = gross;
      updated.ota_fee_amount = otaFee;
      updated.payment_fee_amount = payFee;
      updated.net_revenue = net;
      updated.balance_remaining = Math.max(0, gross - updated.deposit_paid);

      return updated;
    });
  }

  const isBlockType = form.source === 'owner' || form.source === 'maintenance';
  const sections = [
    { id: 'guest' as const, label: 'Guest' },
    { id: 'dates' as const, label: 'Dates' },
    ...(isBlockType ? [] : [{ id: 'financial' as const, label: 'Financial' }]),
    ...(isBlockType ? [] : [{ id: 'payment' as const, label: 'Payment' }]),
    { id: 'notes' as const, label: 'Notes' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-sand-50">
      <div className="flex items-center justify-between px-4 py-3 border-b border-sand-200 bg-white">
        <button onClick={onClose} className="w-9 h-9 flex items-center justify-center rounded-xl bg-sand-100 text-sand-500">
          <X size={18} />
        </button>
        <h2 className="text-base font-semibold text-sand-900">
          {booking ? 'Edit Booking' : 'New Booking'}
        </h2>
        <button
          onClick={() => onSave(form)}
          disabled={!form.guest_name || !form.check_in || !form.check_out}
          className="h-9 px-4 rounded-xl bg-sand-800 text-white font-semibold text-sm disabled:opacity-40 active:bg-sand-700"
        >
          Save
        </button>
      </div>

      <div className="flex border-b border-sand-200 bg-white overflow-x-auto no-scrollbar">
        {sections.map(({ id, label }) => (
          <button
            key={id}
            onClick={() => setActiveSection(id)}
            className={`flex-shrink-0 px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
              activeSection === id
                ? 'border-sand-700 text-sand-800'
                : 'border-transparent text-sand-400'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="px-4 py-5 space-y-4 max-w-2xl mx-auto">
          {activeSection === 'guest' && (
            <>
              <Field label="Source / Channel" required>
                <div className="relative">
                  <select
                    value={form.source}
                    onChange={(e) => set('source', e.target.value as BookingSource)}
                    className={selectCls}
                  >
                    {SOURCES.map((s) => (
                      <option key={s} value={s}>{SOURCE_CONFIG[s].label}</option>
                    ))}
                  </select>
                  <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-sand-400 pointer-events-none" />
                </div>
              </Field>

              {!isBlockType && (
                <>
                  <Field label="Guest Name" required>
                    <input
                      value={form.guest_name}
                      onChange={(e) => set('guest_name', e.target.value)}
                      placeholder="Full name"
                      className={inputCls}
                    />
                  </Field>
                  <Field label="Phone Number">
                    <input
                      value={form.guest_phone}
                      onChange={(e) => set('guest_phone', e.target.value)}
                      placeholder="+62 812 345 6789"
                      type="tel"
                      className={inputCls}
                    />
                  </Field>
                  <Field label="Email Address">
                    <input
                      value={form.guest_email}
                      onChange={(e) => set('guest_email', e.target.value)}
                      placeholder="guest@example.com"
                      type="email"
                      className={inputCls}
                    />
                  </Field>
                  <Field label="Nationality">
                    <input
                      value={form.guest_nationality}
                      onChange={(e) => set('guest_nationality', e.target.value)}
                      placeholder="e.g. Australian"
                      className={inputCls}
                    />
                  </Field>
                  <Field label="Number of Guests">
                    <input
                      value={form.num_guests}
                      onChange={(e) => set('num_guests', parseInt(e.target.value) || 1)}
                      type="number"
                      min={1}
                      max={20}
                      className={inputCls}
                    />
                  </Field>
                </>
              )}

              {isBlockType && (
                <Field label="Block Name / Note" required>
                  <input
                    value={form.guest_name}
                    onChange={(e) => set('guest_name', e.target.value)}
                    placeholder={form.source === 'owner' ? 'Owner Stay' : 'Maintenance Block'}
                    className={inputCls}
                  />
                </Field>
              )}

              <Field label="Booking Status">
                <div className="relative">
                  <select
                    value={form.status}
                    onChange={(e) => set('status', e.target.value as BookingStatus)}
                    className={selectCls}
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                    ))}
                  </select>
                  <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-sand-400 pointer-events-none" />
                </div>
              </Field>

              {form.source !== 'direct' && form.source !== 'owner' && form.source !== 'maintenance' && (
                <Field label="OTA Reference / Confirmation #">
                  <input
                    value={form.ota_reference}
                    onChange={(e) => set('ota_reference', e.target.value)}
                    placeholder="e.g. HMAB123456"
                    className={inputCls}
                  />
                </Field>
              )}
            </>
          )}

          {activeSection === 'dates' && (
            <>
              <Field label="Check-in Date" required>
                <input
                  type="date"
                  value={form.check_in}
                  onChange={(e) => set('check_in', e.target.value)}
                  className={inputCls}
                />
              </Field>
              <Field label="Check-out Date" required>
                <input
                  type="date"
                  value={form.check_out}
                  min={form.check_in}
                  onChange={(e) => set('check_out', e.target.value)}
                  className={inputCls}
                />
              </Field>
              <div className="rounded-xl bg-sand-100 border border-sand-200 p-4 text-center">
                <p className="text-3xl font-bold text-sand-800">{form.num_nights}</p>
                <p className="text-xs text-sand-500 mt-1">Night{form.num_nights !== 1 ? 's' : ''}</p>
              </div>
            </>
          )}

          {activeSection === 'financial' && !isBlockType && (
            <>
              <Field label="Nightly Rate (USD)" required>
                <input
                  type="number"
                  value={form.nightly_rate || ''}
                  onChange={(e) => set('nightly_rate', parseFloat(e.target.value) || 0)}
                  placeholder="e.g. 300"
                  className={inputCls}
                />
              </Field>
              <Field label="Cleaning Fee (USD)">
                <input
                  type="number"
                  value={form.cleaning_fee || ''}
                  onChange={(e) => set('cleaning_fee', parseFloat(e.target.value) || 0)}
                  placeholder="80"
                  className={inputCls}
                />
              </Field>
              <Field label="OTA Commission (%)">
                <input
                  type="number"
                  value={form.ota_fee_percent || ''}
                  onChange={(e) => set('ota_fee_percent', parseFloat(e.target.value) || 0)}
                  placeholder="e.g. 15"
                  className={inputCls}
                />
              </Field>
              <Field label="Payment Processing Fee (%)">
                <input
                  type="number"
                  value={form.payment_fee_percent || ''}
                  onChange={(e) => set('payment_fee_percent', parseFloat(e.target.value) || 0)}
                  placeholder="e.g. 2.5"
                  className={inputCls}
                />
              </Field>
              <Field label="Discount (USD)">
                <input
                  type="number"
                  value={form.discount_amount || ''}
                  onChange={(e) => set('discount_amount', parseFloat(e.target.value) || 0)}
                  placeholder="0"
                  className={inputCls}
                />
              </Field>

              <div className="rounded-xl bg-white border border-sand-200 p-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-sand-500">Gross Total</span>
                  <span className="text-sand-900 font-semibold">${form.gross_amount.toFixed(0)}</span>
                </div>
                {form.ota_fee_amount > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-sand-500">OTA Fee</span>
                    <span className="text-red-500">−${form.ota_fee_amount.toFixed(0)}</span>
                  </div>
                )}
                {form.payment_fee_amount > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-sand-500">Payment Fee</span>
                    <span className="text-red-500">−${form.payment_fee_amount.toFixed(0)}</span>
                  </div>
                )}
                {form.discount_amount > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-sand-500">Discount</span>
                    <span className="text-amber-600">−${form.discount_amount.toFixed(0)}</span>
                  </div>
                )}
                <div className="flex justify-between pt-2 border-t border-sand-100">
                  <span className="text-sand-900 font-semibold">Net Revenue</span>
                  <span className="text-emerald-600 font-bold text-lg">${form.net_revenue.toFixed(0)}</span>
                </div>
              </div>
            </>
          )}

          {activeSection === 'payment' && !isBlockType && (
            <>
              <Field label="Payment Status">
                <div className="relative">
                  <select
                    value={form.payment_status}
                    onChange={(e) => set('payment_status', e.target.value as PaymentStatus)}
                    className={selectCls}
                  >
                    {PAYMENT_STATUSES.map((s) => (
                      <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                    ))}
                  </select>
                  <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-sand-400 pointer-events-none" />
                </div>
              </Field>
              <Field label="Payment Method">
                <div className="relative">
                  <select
                    value={form.payment_method}
                    onChange={(e) => set('payment_method', e.target.value as PaymentMethod)}
                    className={selectCls}
                  >
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m} value={m}>{m.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}</option>
                    ))}
                  </select>
                  <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-sand-400 pointer-events-none" />
                </div>
              </Field>
              <Field label="Deposit Paid (USD)">
                <input
                  type="number"
                  value={form.deposit_paid || ''}
                  onChange={(e) => set('deposit_paid', parseFloat(e.target.value) || 0)}
                  placeholder="0"
                  className={inputCls}
                />
              </Field>
              <div className="rounded-xl bg-white border border-sand-200 p-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-sand-500">Total Due</span>
                  <span className="text-sand-900 font-semibold">${form.gross_amount.toFixed(0)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-sand-500">Deposit Paid</span>
                  <span className="text-emerald-600">${form.deposit_paid.toFixed(0)}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-sand-100">
                  <span className="text-sand-900 font-semibold">Balance Remaining</span>
                  <span className={`font-bold text-lg ${form.balance_remaining > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                    ${form.balance_remaining.toFixed(0)}
                  </span>
                </div>
              </div>
            </>
          )}

          {activeSection === 'notes' && (
            <>
              <Field label="Guest Notes">
                <textarea
                  value={form.notes}
                  onChange={(e) => set('notes', e.target.value)}
                  placeholder="Special requests, dietary requirements, arrival details..."
                  rows={4}
                  className={`${inputCls} resize-none`}
                />
              </Field>
              <Field label="Internal Notes">
                <textarea
                  value={form.internal_notes}
                  onChange={(e) => set('internal_notes', e.target.value)}
                  placeholder="Staff-only notes, pricing notes, agent details..."
                  rows={4}
                  className={`${inputCls} resize-none`}
                />
              </Field>
            </>
          )}
        </div>
      </div>

      <div className="px-4 pb-6 pt-3 border-t border-sand-200 bg-white">
        <button
          onClick={() => onSave(form)}
          disabled={!form.guest_name || !form.check_in || !form.check_out}
          className="w-full py-3.5 rounded-xl bg-sand-800 text-white font-bold text-base disabled:opacity-40 active:bg-sand-700 transition-colors"
        >
          {booking ? 'Save Changes' : 'Create Booking'}
        </button>
      </div>
    </div>
  );
}
