import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { todayStr, addDays, isDateBlocked } from './bookingUtils';

interface Props {
  checkIn: string;
  checkOut: string;
  blockedRanges: Array<{ check_in: string; check_out: string }>;
  onSelectCheckIn: (date: string) => void;
  onSelectCheckOut: (date: string) => void;
  selectingMode: 'checkin' | 'checkout';
  onModeChange: (mode: 'checkin' | 'checkout') => void;
}

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfWeek(year: number, month: number) {
  return new Date(year, month, 1).getDay();
}

function toDateStr(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export default function AvailabilityCalendar({
  checkIn,
  checkOut,
  blockedRanges,
  onSelectCheckIn,
  onSelectCheckOut,
  selectingMode,
  onModeChange,
}: Props) {
  const today = todayStr();
  const minDate = addDays(today, 1);

  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());

  const daysInMonth = getDaysInMonth(viewYear, viewMonth);
  const firstDow = getFirstDayOfWeek(viewYear, viewMonth);

  const monthLabel = new Date(viewYear, viewMonth).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  function handlePrevMonth() {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function handleNextMonth() {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  function handleDayClick(dateStr: string) {
    if (dateStr < minDate) return;
    if (isDateBlocked(dateStr, blockedRanges)) return;

    if (selectingMode === 'checkin') {
      onSelectCheckIn(dateStr);
      onModeChange('checkout');
    } else {
      if (dateStr <= checkIn) {
        onSelectCheckIn(dateStr);
        onModeChange('checkout');
      } else {
        onSelectCheckOut(dateStr);
        onModeChange('checkin');
      }
    }
  }

  const cells: (string | null)[] = [
    ...Array(firstDow).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => toDateStr(viewYear, viewMonth, i + 1)),
  ];

  while (cells.length % 7 !== 0) cells.push(null);

  return (
    <div className="select-none">
      <div className="flex items-center justify-between mb-4">
        <button
          type="button"
          onClick={handlePrevMonth}
          className="w-8 h-8 rounded-xl flex items-center justify-center text-stone-500 hover:bg-stone-100 transition-colors"
        >
          <ChevronLeft size={16} />
        </button>
        <span className="text-sm font-semibold text-stone-800">{monthLabel}</span>
        <button
          type="button"
          onClick={handleNextMonth}
          className="w-8 h-8 rounded-xl flex items-center justify-center text-stone-500 hover:bg-stone-100 transition-colors"
        >
          <ChevronRight size={16} />
        </button>
      </div>

      <div className="grid grid-cols-7 mb-2">
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
          <div key={d} className="text-center text-[10px] font-bold text-stone-400 uppercase tracking-wider py-1">
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-y-1">
        {cells.map((dateStr, idx) => {
          if (!dateStr) return <div key={idx} />;

          const isPast = dateStr < minDate;
          const blocked = isDateBlocked(dateStr, blockedRanges);
          const isCheckIn = dateStr === checkIn;
          const isCheckOut = dateStr === checkOut;
          const isInRange =
            checkIn && checkOut && dateStr > checkIn && dateStr < checkOut;
          const isToday = dateStr === today;

          let cellClass = 'relative mx-auto w-8 h-8 flex items-center justify-center text-xs rounded-full transition-all duration-150 ';

          if (isPast || blocked) {
            cellClass += 'text-stone-300 cursor-default ';
            if (blocked && !isPast) cellClass += 'line-through ';
          } else if (isCheckIn || isCheckOut) {
            cellClass += 'bg-amber-500 text-white font-bold cursor-pointer ';
          } else if (isInRange) {
            cellClass += 'bg-amber-100 text-amber-800 rounded-none cursor-pointer ';
          } else {
            cellClass += 'text-stone-700 hover:bg-amber-50 cursor-pointer ';
            if (isToday) cellClass += 'font-bold ';
          }

          const isRangeStart = isCheckIn && checkOut && checkIn !== checkOut;
          const isRangeEnd = isCheckOut && checkIn && checkIn !== checkOut;

          return (
            <div key={dateStr} className="relative flex justify-center items-center h-8">
              {isInRange && (
                <div className="absolute inset-0 bg-amber-100" />
              )}
              {isRangeStart && (
                <div className="absolute right-0 top-0 bottom-0 w-1/2 bg-amber-100" />
              )}
              {isRangeEnd && (
                <div className="absolute left-0 top-0 bottom-0 w-1/2 bg-amber-100" />
              )}
              <button
                type="button"
                onClick={() => handleDayClick(dateStr)}
                disabled={isPast || blocked}
                className={cellClass + 'z-10'}
              >
                {new Date(dateStr + 'T00:00:00').getDate()}
              </button>
            </div>
          );
        })}
      </div>

      <div className="flex items-center gap-4 mt-4 justify-center">
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-full bg-amber-500" />
          <span className="text-[10px] text-stone-400">Selected</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-full bg-stone-200" />
          <span className="text-[10px] text-stone-400">Unavailable</span>
        </div>
      </div>
    </div>
  );
}
