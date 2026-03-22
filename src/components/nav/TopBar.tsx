import { RefreshCw, Plus } from 'lucide-react';
import { ViewType } from '../../lib/types';
import { useCurrency } from '../../lib/CurrencyContext';

interface Props {
  currentView: ViewType;
  onAddBooking: () => void;
  onRefresh: () => void;
  loading: boolean;
}

const VIEW_TITLES: Record<ViewType, string> = {
  dashboard: 'Villa Kayu Sari',
  calendar: 'Calendar',
  bookings: 'Bookings',
  revenue: 'Revenue',
  analytics: 'Analytics',
  alerts: 'Alerts',
  pnl: 'Income & ROI',
  instagram: 'Conversations',
};

export default function TopBar({ currentView, onAddBooking, onRefresh, loading }: Props) {
  const { currency, toggleCurrency } = useCurrency();

  return (
    <header className="sticky top-0 z-40 bg-sand-50/95 backdrop-blur-md border-b border-sand-200/60">
      <div className="flex items-center justify-between h-16 px-6">
        <div>
          <p className="text-[10px] font-medium tracking-[0.2em] text-sand-400 uppercase">
            Booking OS
          </p>
          <h1 className="text-base font-semibold text-sand-900 leading-tight">
            {VIEW_TITLES[currentView]}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={toggleCurrency}
            className="h-9 px-3 flex items-center gap-1.5 rounded-lg border border-sand-200 bg-white text-sand-600 text-xs font-semibold tracking-wide hover:bg-sand-50 active:bg-sand-100 transition-colors"
            title={`Switch to ${currency === 'USD' ? 'IDR' : 'USD'}`}
          >
            <span className={`transition-opacity ${currency === 'USD' ? 'opacity-100' : 'opacity-40'}`}>$</span>
            <span className="text-sand-300">/</span>
            <span className={`transition-opacity ${currency === 'IDR' ? 'opacity-100' : 'opacity-40'}`}>Rp</span>
          </button>
          <button
            onClick={onRefresh}
            className="w-9 h-9 flex items-center justify-center rounded-lg bg-sand-100 text-sand-500 hover:bg-sand-200 active:bg-sand-200 transition-colors"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>
          <button
            onClick={onAddBooking}
            className="flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-sand-800 text-white font-medium text-sm hover:bg-sand-900 active:bg-sand-900 transition-colors"
          >
            <Plus size={16} strokeWidth={2.5} />
            <span>Add</span>
          </button>
        </div>
      </div>
    </header>
  );
}
