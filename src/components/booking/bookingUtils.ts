export const NIGHTLY_RATE = 350;
export const CLEANING_FEE = 80;
export const MAX_GUESTS = 10;
export const VILLA_ID = 'villa-1';
export const DEFAULT_DEPOSIT_PERCENT = 30;

export const PHOTOS = [
  'https://images.pexels.com/photos/1134176/pexels-photo-1134176.jpeg?auto=compress&cs=tinysrgb&w=1600',
  'https://images.pexels.com/photos/261102/pexels-photo-261102.jpeg?auto=compress&cs=tinysrgb&w=1600',
  'https://images.pexels.com/photos/2029698/pexels-photo-2029698.jpeg?auto=compress&cs=tinysrgb&w=1600',
  'https://images.pexels.com/photos/1428348/pexels-photo-1428348.jpeg?auto=compress&cs=tinysrgb&w=1600',
  'https://images.pexels.com/photos/258154/pexels-photo-258154.jpeg?auto=compress&cs=tinysrgb&w=1600',
];

export type BookingStep = 'showcase' | 'dates' | 'details' | 'payment' | 'success';
export type PaymentProvider = 'stripe' | 'airwallex';
export type AddonKey = 'airport_transfer' | 'early_checkin' | 'late_checkout' | 'chef' | 'scooter';

export interface SelectedAddon {
  key: AddonKey;
  label: string;
  price: number;
  description: string;
}

export const ADDONS: SelectedAddon[] = [
  { key: 'airport_transfer', label: 'Airport Transfer', price: 35, description: 'Return airport pickup & drop-off' },
  { key: 'early_checkin', label: 'Early Check-in', price: 40, description: 'Check in from 10:00 AM (subject to availability)' },
  { key: 'late_checkout', label: 'Late Checkout', price: 40, description: 'Check out until 3:00 PM' },
  { key: 'chef', label: 'Private Chef', price: 120, description: 'In-villa chef for one evening meal (up to 6 guests)' },
  { key: 'scooter', label: 'Scooter Rental', price: 15, description: 'Per day scooter hire with helmet' },
];

export const COUNTRIES = [
  'Australia', 'Austria', 'Belgium', 'Brazil', 'Canada', 'China', 'Denmark',
  'Finland', 'France', 'Germany', 'Hong Kong', 'India', 'Indonesia', 'Ireland',
  'Israel', 'Italy', 'Japan', 'Malaysia', 'Mexico', 'Netherlands', 'New Zealand',
  'Norway', 'Philippines', 'Poland', 'Portugal', 'Russia', 'Singapore', 'South Korea',
  'Spain', 'Sweden', 'Switzerland', 'Taiwan', 'Thailand', 'United Arab Emirates',
  'United Kingdom', 'United States', 'Vietnam', 'Other',
];

export function todayStr(): string {
  return new Date().toISOString().split('T')[0];
}

export function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr + 'T00:00:00');
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

export function diffDays(start: string, end: string): number {
  return Math.round(
    (new Date(end + 'T00:00:00').getTime() - new Date(start + 'T00:00:00').getTime()) / 86400000
  );
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateShort(dateStr: string): string {
  return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function formatCurrency(n: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
  }).format(n);
}

export function isDateBlocked(
  dateStr: string,
  blockedRanges: Array<{ check_in: string; check_out: string }>
): boolean {
  return blockedRanges.some((b) => dateStr >= b.check_in && dateStr < b.check_out);
}

export function hasConflict(
  checkIn: string,
  checkOut: string,
  blockedRanges: Array<{ check_in: string; check_out: string }>
): boolean {
  if (!checkIn || !checkOut) return false;
  return blockedRanges.some((b) => checkIn < b.check_out && checkOut > b.check_in);
}

export function calcPricing(
  numNights: number,
  addonTotal: number,
  depositPercent: number | null
) {
  const roomTotal = NIGHTLY_RATE * numNights;
  const subtotal = roomTotal + CLEANING_FEE + addonTotal;
  const amountDueNow =
    depositPercent !== null ? Math.round(subtotal * (depositPercent / 100)) : subtotal;
  const balanceDueOnArrival = subtotal - amountDueNow;
  return { roomTotal, subtotal, amountDueNow, balanceDueOnArrival };
}

export function generateICS(
  checkIn: string,
  checkOut: string,
  guestName: string
): string {
  const start = checkIn.replace(/-/g, '');
  const end = checkOut.replace(/-/g, '');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'BEGIN:VEVENT',
    `DTSTART;VALUE=DATE:${start}`,
    `DTEND;VALUE=DATE:${end}`,
    'SUMMARY:Villa Serenity - Bali Stay',
    `DESCRIPTION:Booking for ${guestName} at Villa Serenity, Canggu, Bali.`,
    'LOCATION:Canggu, Bali, Indonesia',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}
