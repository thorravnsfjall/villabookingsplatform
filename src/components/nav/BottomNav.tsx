import { LayoutDashboard, Calendar, BookOpen, TrendingUp, BarChart3, Receipt, MessageCircle } from 'lucide-react';
import { ViewType } from '../../lib/types';

interface Props {
  current: ViewType;
  onChange: (v: ViewType) => void;
  alertCount: number;
}

const TABS: { id: ViewType; label: string; icon: React.ElementType }[] = [
  { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
  { id: 'calendar', label: 'Calendar', icon: Calendar },
  { id: 'bookings', label: 'Bookings', icon: BookOpen },
  { id: 'revenue', label: 'Revenue', icon: TrendingUp },
  { id: 'pnl', label: 'P&L', icon: Receipt },
  { id: 'instagram', label: 'Convos', icon: MessageCircle },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
];

export default function BottomNav({ current, onChange, alertCount }: Props) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-sand-50/95 backdrop-blur-md border-t border-sand-200/60">
      <div className="flex items-center justify-around h-16 px-1 max-w-2xl mx-auto w-full">
        {TABS.map(({ id, label, icon: Icon }) => {
          const active = current === id;
          return (
            <button
              key={id}
              onClick={() => onChange(id)}
              className="flex flex-col items-center justify-center flex-1 h-full gap-0.5 relative"
            >
              <div className="relative">
                <Icon
                  size={20}
                  className={`transition-colors ${active ? 'text-sand-800' : 'text-sand-400'}`}
                  strokeWidth={active ? 2.2 : 1.6}
                />
                {id === 'dashboard' && alertCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center text-[9px] font-bold text-white">
                    {alertCount > 9 ? '9+' : alertCount}
                  </span>
                )}
              </div>
              <span className={`text-[10px] transition-colors ${active ? 'font-medium text-sand-800' : 'text-sand-400'}`}>
                {label}
              </span>
              {active && (
                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-6 h-0.5 bg-sand-700 rounded-full" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
