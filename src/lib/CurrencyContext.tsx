import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';

export type CurrencyCode = 'USD' | 'IDR';

const IDR_PER_USD = 15800;

interface CurrencyContextValue {
  currency: CurrencyCode;
  toggleCurrency: () => void;
  formatCurrency: (amount: number) => string;
  formatCompact: (amount: number) => string;
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

function formatUSD(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatIDR(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

function compactUSD(amount: number): string {
  if (Math.abs(amount) >= 1_000_000) {
    return `$${(amount / 1_000_000).toFixed(1)}M`;
  }
  if (Math.abs(amount) >= 1_000) {
    return `$${(amount / 1_000).toFixed(1)}k`;
  }
  return formatUSD(amount);
}

function compactIDR(amount: number): string {
  const idr = amount * IDR_PER_USD;
  if (Math.abs(idr) >= 1_000_000_000) {
    return `Rp${(idr / 1_000_000_000).toFixed(1)}B`;
  }
  if (Math.abs(idr) >= 1_000_000) {
    return `Rp${(idr / 1_000_000).toFixed(1)}M`;
  }
  return formatIDR(idr);
}

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrency] = useState<CurrencyCode>(() => {
    try {
      const saved = localStorage.getItem('villa-currency');
      if (saved === 'IDR' || saved === 'USD') return saved;
    } catch { /* noop */ }
    return 'USD';
  });

  const toggleCurrency = useCallback(() => {
    setCurrency((prev) => {
      const next = prev === 'USD' ? 'IDR' : 'USD';
      try { localStorage.setItem('villa-currency', next); } catch { /* noop */ }
      return next;
    });
  }, []);

  const fmt = useCallback(
    (amount: number) => {
      if (currency === 'IDR') return formatIDR(amount * IDR_PER_USD);
      return formatUSD(amount);
    },
    [currency],
  );

  const fmtCompact = useCallback(
    (amount: number) => {
      if (currency === 'IDR') return compactIDR(amount);
      return compactUSD(amount);
    },
    [currency],
  );

  return (
    <CurrencyContext.Provider value={{ currency, toggleCurrency, formatCurrency: fmt, formatCompact: fmtCompact }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const ctx = useContext(CurrencyContext);
  if (!ctx) throw new Error('useCurrency must be used inside CurrencyProvider');
  return ctx;
}
