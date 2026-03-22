import { BookingSource, BookingStatus, PaymentStatus } from './types';

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatShortDate(dateStr: string): string {
  return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function formatPercent(value: number, decimals = 1): string {
  return `${value.toFixed(decimals)}%`;
}

export function diffDays(start: string, end: string): number {
  const s = new Date(start + 'T00:00:00');
  const e = new Date(end + 'T00:00:00');
  return Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24));
}

export function todayStr(): string {
  return new Date().toISOString().split('T')[0];
}

export function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr + 'T00:00:00');
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

export const SOURCE_CONFIG: Record<BookingSource, { label: string; color: string; bg: string; dot: string }> = {
  direct: {
    label: 'Direct',
    color: 'text-emerald-700',
    bg: 'bg-emerald-50 border-emerald-200',
    dot: 'bg-emerald-500',
  },
  airbnb: {
    label: 'Airbnb',
    color: 'text-rose-700',
    bg: 'bg-rose-50 border-rose-200',
    dot: 'bg-rose-500',
  },
  booking_com: {
    label: 'Booking.com',
    color: 'text-blue-700',
    bg: 'bg-blue-50 border-blue-200',
    dot: 'bg-blue-500',
  },
  agoda: {
    label: 'Agoda',
    color: 'text-orange-700',
    bg: 'bg-orange-50 border-orange-200',
    dot: 'bg-orange-500',
  },
  owner: {
    label: 'Owner Stay',
    color: 'text-amber-700',
    bg: 'bg-amber-50 border-amber-200',
    dot: 'bg-amber-500',
  },
  maintenance: {
    label: 'Maintenance',
    color: 'text-gray-600',
    bg: 'bg-gray-100 border-gray-200',
    dot: 'bg-gray-400',
  },
  referral: {
    label: 'Referral',
    color: 'text-cyan-700',
    bg: 'bg-cyan-50 border-cyan-200',
    dot: 'bg-cyan-500',
  },
  whatsapp: {
    label: 'WhatsApp',
    color: 'text-green-700',
    bg: 'bg-green-50 border-green-200',
    dot: 'bg-green-500',
  },
  agent: {
    label: 'Agent',
    color: 'text-violet-700',
    bg: 'bg-violet-50 border-violet-200',
    dot: 'bg-violet-500',
  },
  repeat_guest: {
    label: 'Repeat Guest',
    color: 'text-teal-700',
    bg: 'bg-teal-50 border-teal-200',
    dot: 'bg-teal-500',
  },
  other: {
    label: 'Other',
    color: 'text-zinc-600',
    bg: 'bg-zinc-100 border-zinc-200',
    dot: 'bg-zinc-400',
  },
};

export const STATUS_CONFIG: Record<BookingStatus, { label: string; color: string; bg: string }> = {
  confirmed: { label: 'Confirmed', color: 'text-emerald-700', bg: 'bg-emerald-50' },
  pending: { label: 'Pending', color: 'text-amber-700', bg: 'bg-amber-50' },
  cancelled: { label: 'Cancelled', color: 'text-red-700', bg: 'bg-red-50' },
  completed: { label: 'Completed', color: 'text-gray-600', bg: 'bg-gray-100' },
  blocked: { label: 'Blocked', color: 'text-gray-500', bg: 'bg-gray-100' },
};

export const PAYMENT_STATUS_CONFIG: Record<PaymentStatus, { label: string; color: string; bg: string }> = {
  paid: { label: 'Paid', color: 'text-emerald-700', bg: 'bg-emerald-50' },
  partial: { label: 'Partial', color: 'text-amber-700', bg: 'bg-amber-50' },
  pending: { label: 'Pending', color: 'text-orange-700', bg: 'bg-orange-50' },
  overdue: { label: 'Overdue', color: 'text-red-700', bg: 'bg-red-50' },
  refunded: { label: 'Refunded', color: 'text-blue-700', bg: 'bg-blue-50' },
  cancelled: { label: 'Cancelled', color: 'text-gray-500', bg: 'bg-gray-100' },
};

export const CALENDAR_COLORS: Record<BookingSource, string> = {
  direct: '#10b981',
  airbnb: '#f43f5e',
  booking_com: '#3b82f6',
  agoda: '#f97316',
  owner: '#f59e0b',
  maintenance: '#9ca3af',
  referral: '#06b6d4',
  whatsapp: '#22c55e',
  agent: '#8b5cf6',
  repeat_guest: '#14b8a6',
  other: '#a1a1aa',
};
