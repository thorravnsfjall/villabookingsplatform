import { X, Pencil, Trash2, Phone, Mail, Globe, Calendar, DollarSign, CreditCard, FileText, Plus, Package, ExternalLink } from 'lucide-react';
import { Booking, AddonType } from '../../lib/types';
import {
  formatDate,
  SOURCE_CONFIG,
  STATUS_CONFIG,
  PAYMENT_STATUS_CONFIG,
} from '../../lib/utils';
import { useCurrency } from '../../lib/CurrencyContext';
import { useState } from 'react';

interface Props {
  booking: Booking;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onAddAddon: (type: AddonType, description: string, amount: number) => void;
}

const ADDON_LABELS: Record<AddonType, string> = {
  airport_transfer: 'Airport Transfer',
  scooter: 'Scooter Rental',
  chef: 'Private Chef',
  spa: 'Spa Treatment',
  tour: 'Tour',
  late_checkout: 'Late Checkout',
  early_checkin: 'Early Check-in',
  other: 'Other',
};

function Row({ label, value, valueClass = 'text-sand-900' }: { label: string; value: string; valueClass?: string }) {
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-sand-100 last:border-0">
      <span className="text-xs text-sand-500">{label}</span>
      <span className={`text-sm font-medium ${valueClass} text-right max-w-[60%]`}>{value}</span>
    </div>
  );
}

export default function BookingDetail({ booking, onClose, onEdit, onDelete, onAddAddon }: Props) {
  const { formatCurrency } = useCurrency();
  const [showAddAddon, setShowAddAddon] = useState(false);
  const [addonType, setAddonType] = useState<AddonType>('airport_transfer');
  const [addonDesc, setAddonDesc] = useState('');
  const [addonAmount, setAddonAmount] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const src = SOURCE_CONFIG[booking.source];
  const status = STATUS_CONFIG[booking.status];
  const pmt = PAYMENT_STATUS_CONFIG[booking.payment_status];

  const handleAddAddon = () => {
    if (!addonAmount) return;
    onAddAddon(addonType, addonDesc, parseFloat(addonAmount));
    setShowAddAddon(false);
    setAddonDesc('');
    setAddonAmount('');
  };

  const totalWithAddons = booking.gross_amount + booking.addon_revenue;
  const netWithAddons = booking.net_revenue + booking.addon_revenue;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-sand-50">
      <div className="flex items-center justify-between px-4 py-3 border-b border-sand-200 bg-white">
        <button onClick={onClose} className="w-9 h-9 flex items-center justify-center rounded-xl bg-sand-100 text-sand-500">
          <X size={18} />
        </button>
        <h2 className="text-base font-semibold text-sand-900">Booking Details</h2>
        <div className="flex items-center gap-2">
          <button
            onClick={onEdit}
            className="w-9 h-9 flex items-center justify-center rounded-xl bg-sand-100 text-sand-600"
          >
            <Pencil size={16} />
          </button>
          <button
            onClick={() => setConfirmDelete(true)}
            className="w-9 h-9 flex items-center justify-center rounded-xl bg-red-50 text-red-500"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="px-4 pt-5 pb-4">
          <div className="flex items-center gap-3 mb-3">
            <div className={`w-3 h-3 rounded-full ${src.dot}`} />
            <span className={`text-xs font-semibold ${src.color}`}>{src.label}</span>
          </div>
          <h1 className="text-2xl font-bold text-sand-900">{booking.guest_name}</h1>
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            <span className={`text-[11px] font-medium px-2.5 py-1 rounded-full border ${src.bg} ${src.color}`}>
              {src.label}
            </span>
            <span className={`text-[11px] font-medium px-2.5 py-1 rounded-full ${status.bg} ${status.color}`}>
              {status.label}
            </span>
            <span className={`text-[11px] font-medium px-2.5 py-1 rounded-full ${pmt.bg} ${pmt.color}`}>
              {pmt.label}
            </span>
          </div>
        </div>

        <div className="px-4 space-y-4 pb-8">
          <div className="rounded-xl bg-white border border-sand-200 p-4">
            <div className="flex items-center gap-2 mb-3">
              <Calendar size={15} className="text-sand-500" />
              <h3 className="text-xs font-semibold text-sand-400 uppercase tracking-wider">Stay Details</h3>
            </div>
            <Row label="Check-in" value={formatDate(booking.check_in)} />
            <Row label="Check-out" value={formatDate(booking.check_out)} />
            <Row label="Nights" value={String(booking.num_nights)} />
            <Row label="Guests" value={String(booking.num_guests)} />
            {booking.guest_nationality && <Row label="Nationality" value={booking.guest_nationality} />}
          </div>

          {(booking.guest_email || booking.guest_phone || booking.guest_nationality) && (
            <div className="rounded-xl bg-white border border-sand-200 p-4">
              <div className="flex items-center gap-2 mb-3">
                <Globe size={15} className="text-sand-500" />
                <h3 className="text-xs font-semibold text-sand-400 uppercase tracking-wider">Contact</h3>
              </div>
              {booking.guest_phone && (
                <div className="flex items-center gap-3 py-2.5 border-b border-sand-100">
                  <Phone size={14} className="text-sand-400 flex-shrink-0" />
                  <span className="text-sm text-sand-900">{booking.guest_phone}</span>
                </div>
              )}
              {booking.guest_email && (
                <div className="flex items-center gap-3 py-2.5 border-b border-sand-100">
                  <Mail size={14} className="text-sand-400 flex-shrink-0" />
                  <span className="text-sm text-sand-900">{booking.guest_email}</span>
                </div>
              )}
              {booking.guest_nationality && (
                <div className="flex items-center gap-3 py-2.5">
                  <Globe size={14} className="text-sand-400 flex-shrink-0" />
                  <span className="text-sm text-sand-900">{booking.guest_nationality}</span>
                </div>
              )}
            </div>
          )}

          {booking.source !== 'maintenance' && booking.source !== 'owner' && (
            <div className="rounded-xl bg-white border border-sand-200 p-4">
              <div className="flex items-center gap-2 mb-3">
                <DollarSign size={15} className="text-sand-500" />
                <h3 className="text-xs font-semibold text-sand-400 uppercase tracking-wider">Financials</h3>
              </div>
              <Row label="Nightly Rate" value={formatCurrency(booking.nightly_rate)} />
              <Row label="Nights" value={String(booking.num_nights)} />
              {booking.cleaning_fee > 0 && <Row label="Cleaning Fee" value={formatCurrency(booking.cleaning_fee)} />}
              {booking.addon_revenue > 0 && <Row label="Add-on Revenue" value={formatCurrency(booking.addon_revenue)} valueClass="text-emerald-600" />}
              <Row label="Gross Total" value={formatCurrency(totalWithAddons)} valueClass="text-sand-900 font-bold" />
              {booking.ota_fee_amount > 0 && (
                <Row
                  label={`OTA Fee (${booking.ota_fee_percent}%)`}
                  value={`−${formatCurrency(booking.ota_fee_amount)}`}
                  valueClass="text-red-500"
                />
              )}
              {booking.payment_fee_amount > 0 && (
                <Row
                  label={`Payment Fee (${booking.payment_fee_percent}%)`}
                  value={`−${formatCurrency(booking.payment_fee_amount)}`}
                  valueClass="text-red-500"
                />
              )}
              {booking.discount_amount > 0 && (
                <Row label="Discount" value={`−${formatCurrency(booking.discount_amount)}`} valueClass="text-amber-600" />
              )}
              <div className="flex items-center justify-between pt-3 mt-1 border-t border-sand-100">
                <span className="text-sm font-semibold text-sand-700">Net Revenue</span>
                <span className="text-lg font-bold text-emerald-600">{formatCurrency(netWithAddons)}</span>
              </div>
            </div>
          )}

          {booking.source !== 'maintenance' && booking.source !== 'owner' && (
            <div className="rounded-xl bg-white border border-sand-200 p-4">
              <div className="flex items-center gap-2 mb-3">
                <CreditCard size={15} className="text-sand-500" />
                <h3 className="text-xs font-semibold text-sand-400 uppercase tracking-wider">Payment</h3>
              </div>
              <Row label="Status" value={pmt.label} valueClass={pmt.color} />
              {booking.payment_method && (
                <Row label="Method" value={booking.payment_method.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase())} />
              )}
              <Row label="Deposit Paid" value={formatCurrency(booking.deposit_paid)} valueClass="text-emerald-600" />
              {booking.balance_remaining > 0 && (
                <Row label="Balance Due" value={formatCurrency(booking.balance_remaining)} valueClass="text-amber-600" />
              )}
              {booking.ota_reference && <Row label="OTA Reference" value={booking.ota_reference} />}
            </div>
          )}

          {booking.source !== 'maintenance' && (
            <div className="rounded-xl bg-white border border-sand-200 p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Package size={15} className="text-sand-500" />
                  <h3 className="text-xs font-semibold text-sand-400 uppercase tracking-wider">Add-ons</h3>
                </div>
                <button
                  onClick={() => setShowAddAddon(!showAddAddon)}
                  className="flex items-center gap-1 text-xs text-sand-700 font-medium"
                >
                  <Plus size={14} />
                  Add
                </button>
              </div>

              {booking.addons && booking.addons.length > 0 ? (
                <div className="space-y-2">
                  {booking.addons.map((a) => (
                    <div key={a.id} className="flex items-center justify-between py-1.5">
                      <div>
                        <p className="text-sm text-sand-900">{ADDON_LABELS[a.type]}</p>
                        {a.description && <p className="text-xs text-sand-400">{a.description}</p>}
                      </div>
                      <span className="text-sm font-semibold text-emerald-600">{formatCurrency(a.amount)}</span>
                    </div>
                  ))}
                  <div className="flex justify-between pt-2 border-t border-sand-100">
                    <span className="text-xs text-sand-500">Total Add-ons</span>
                    <span className="text-sm font-bold text-emerald-600">{formatCurrency(booking.addon_revenue)}</span>
                  </div>
                </div>
              ) : (
                !showAddAddon && <p className="text-sm text-sand-400 text-center py-2">No add-ons yet</p>
              )}

              {showAddAddon && (
                <div className="mt-3 space-y-3 pt-3 border-t border-sand-100">
                  <select
                    value={addonType}
                    onChange={(e) => setAddonType(e.target.value as AddonType)}
                    className="w-full bg-sand-50 border border-sand-200 rounded-xl px-3 py-2.5 text-sm text-sand-900 focus:outline-none"
                  >
                    {Object.entries(ADDON_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>{v}</option>
                    ))}
                  </select>
                  <input
                    placeholder="Description (optional)"
                    value={addonDesc}
                    onChange={(e) => setAddonDesc(e.target.value)}
                    className="w-full bg-sand-50 border border-sand-200 rounded-xl px-3 py-2.5 text-sm text-sand-900 placeholder-sand-400 focus:outline-none"
                  />
                  <div className="flex gap-2">
                    <input
                      type="number"
                      placeholder="Amount (USD)"
                      value={addonAmount}
                      onChange={(e) => setAddonAmount(e.target.value)}
                      className="flex-1 bg-sand-50 border border-sand-200 rounded-xl px-3 py-2.5 text-sm text-sand-900 placeholder-sand-400 focus:outline-none"
                    />
                    <button
                      onClick={handleAddAddon}
                      className="px-4 py-2.5 bg-sand-800 text-white font-semibold rounded-xl text-sm"
                    >
                      Save
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {(booking.source === 'instagram' || booking.source === 'whatsapp') && (
            <div className="rounded-xl bg-white border border-sand-200 p-4">
              <div className="flex items-center gap-2 mb-3">
                <ExternalLink size={15} className="text-sand-500" />
                <h3 className="text-xs font-semibold text-sand-400 uppercase tracking-wider">GoHighLevel</h3>
              </div>
              <p className="text-sm text-sand-600 mb-3">
                This booking originated from a {booking.source === 'whatsapp' ? 'WhatsApp' : 'Instagram'} conversation.
              </p>
              <a
                href="https://app.gohighlevel.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-sand-200 bg-sand-50 text-sand-700 text-sm font-medium hover:bg-sand-100 transition-colors"
              >
                <ExternalLink size={14} />
                View Contact in GHL
              </a>
            </div>
          )}

          {(booking.notes || booking.internal_notes) && (
            <div className="rounded-xl bg-white border border-sand-200 p-4">
              <div className="flex items-center gap-2 mb-3">
                <FileText size={15} className="text-sand-500" />
                <h3 className="text-xs font-semibold text-sand-400 uppercase tracking-wider">Notes</h3>
              </div>
              {booking.notes && (
                <p className="text-sm text-sand-700 leading-relaxed">{booking.notes}</p>
              )}
              {booking.internal_notes && (
                <p className="text-xs text-sand-400 mt-2 leading-relaxed">[Internal] {booking.internal_notes}</p>
              )}
            </div>
          )}
        </div>
      </div>

      {confirmDelete && (
        <div className="fixed inset-0 z-60 flex items-end justify-center bg-black/30">
          <div className="w-full max-w-lg bg-white rounded-t-3xl p-6 space-y-4">
            <h3 className="text-sand-900 font-bold text-lg">Delete Booking?</h3>
            <p className="text-sand-500 text-sm">
              This will permanently delete the booking for {booking.guest_name}. This cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setConfirmDelete(false)}
                className="flex-1 py-3 rounded-xl bg-sand-100 text-sand-700 font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={onDelete}
                className="flex-1 py-3 rounded-xl bg-red-500 text-white font-semibold"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
