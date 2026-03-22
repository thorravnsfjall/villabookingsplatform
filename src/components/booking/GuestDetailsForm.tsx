import { Mail, Phone, Globe, MessageSquare, User } from 'lucide-react';
import { COUNTRIES } from './bookingUtils';

export interface GuestDetails {
  name: string;
  email: string;
  phone: string;
  nationality: string;
  notes: string;
}

interface Props {
  details: GuestDetails;
  onChange: (details: GuestDetails) => void;
  errors: Partial<Record<keyof GuestDetails, string>>;
}

const inputClass =
  'w-full bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-3 text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100 transition-all';

const errorInputClass =
  'w-full bg-red-50 border border-red-300 rounded-xl px-3.5 py-3 text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100 transition-all';

const labelClass = 'block text-[11px] font-bold text-stone-400 uppercase tracking-wider mb-1.5 flex items-center gap-1.5';

export default function GuestDetailsForm({ details, onChange, errors }: Props) {
  function update(key: keyof GuestDetails, value: string) {
    onChange({ ...details, [key]: value });
  }

  return (
    <div className="space-y-4">
      <div>
        <label className={labelClass}>
          <User size={10} />
          Full Name <span className="text-red-400">*</span>
        </label>
        <input
          value={details.name}
          onChange={(e) => update('name', e.target.value)}
          placeholder="Your full name"
          className={errors.name ? errorInputClass : inputClass}
        />
        {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
      </div>

      <div>
        <label className={labelClass}>
          <Mail size={10} />
          Email Address <span className="text-red-400">*</span>
        </label>
        <input
          type="email"
          value={details.email}
          onChange={(e) => update('email', e.target.value)}
          placeholder="you@example.com"
          className={errors.email ? errorInputClass : inputClass}
        />
        {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
      </div>

      <div>
        <label className={labelClass}>
          <Phone size={10} />
          WhatsApp / Phone
        </label>
        <input
          type="tel"
          value={details.phone}
          onChange={(e) => update('phone', e.target.value)}
          placeholder="+62 812 3456 7890"
          className={inputClass}
        />
      </div>

      <div>
        <label className={labelClass}>
          <Globe size={10} />
          Nationality
        </label>
        <select
          value={details.nationality}
          onChange={(e) => update('nationality', e.target.value)}
          className={inputClass}
        >
          <option value="">Select country</option>
          {COUNTRIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      <div>
        <label className={labelClass}>
          <MessageSquare size={10} />
          Special Requests
        </label>
        <textarea
          value={details.notes}
          onChange={(e) => update('notes', e.target.value)}
          placeholder="Dietary requirements, arrival time, special occasions..."
          rows={3}
          className={inputClass + ' resize-none'}
        />
      </div>
    </div>
  );
}
