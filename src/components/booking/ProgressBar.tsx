import type { BookingStep } from './bookingUtils';

interface Props {
  step: BookingStep;
}

const STEPS: { key: BookingStep; label: string }[] = [
  { key: 'dates', label: 'Dates' },
  { key: 'details', label: 'Details' },
  { key: 'payment', label: 'Payment' },
];

export default function ProgressBar({ step }: Props) {
  const currentIdx = STEPS.findIndex((s) => s.key === step);

  return (
    <div className="bg-white border-b border-stone-100 px-6 py-3">
      <div className="max-w-lg mx-auto flex items-center justify-between relative">
        <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-px bg-stone-200 z-0" />
        {STEPS.map((s, idx) => {
          const isCompleted = idx < currentIdx;
          const isActive = idx === currentIdx;
          return (
            <div key={s.key} className="flex flex-col items-center gap-1 z-10">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 ${
                  isCompleted
                    ? 'bg-amber-500 text-white'
                    : isActive
                    ? 'bg-amber-500 text-white ring-4 ring-amber-100'
                    : 'bg-white border-2 border-stone-200 text-stone-400'
                }`}
              >
                {isCompleted ? (
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                    <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ) : (
                  idx + 1
                )}
              </div>
              <span
                className={`text-[10px] font-semibold uppercase tracking-wider ${
                  isActive ? 'text-amber-600' : isCompleted ? 'text-stone-500' : 'text-stone-300'
                }`}
              >
                {s.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
