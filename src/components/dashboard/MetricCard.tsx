import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

interface Props {
  label: string;
  value: string;
  sub?: string;
  icon?: React.ReactNode;
  accent?: boolean;
  className?: string;
  delta?: number;
  sparkData?: number[];
  sparkColor?: string;
}

function MiniSparkline({ data, color = '#7C9A82' }: { data: number[]; color?: string }) {
  if (data.length < 2) return null;
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const range = max - min || 1;
  const w = 64;
  const h = 24;
  const points = data.map((v, i) => ({
    x: (i / (data.length - 1)) * w,
    y: h - ((v - min) / range) * h,
  }));
  const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');
  const area = `${line} L${w},${h} L0,${h} Z`;
  const gradId = `spark-${color.replace('#', '')}`;

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="flex-shrink-0">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.2} />
          <stop offset="100%" stopColor={color} stopOpacity={0.01} />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gradId})`} />
      <path d={line} fill="none" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function MetricCard({ label, value, sub, icon, accent, className = '', delta, sparkData, sparkColor }: Props) {
  const hasDelta = delta !== undefined && delta !== 0;

  return (
    <div
      className={`rounded-xl p-4 transition-all bg-white shadow-card border border-sand-100 hover:shadow-card-hover ${
        accent ? 'border-l-2 border-l-sand-400' : ''
      } ${className}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-medium text-sand-400 uppercase tracking-wider truncate">{label}</p>
          <p className="text-2xl font-light mt-0.5 tracking-tight text-sand-900">{value}</p>
          <div className="flex items-center gap-2 mt-0.5">
            {hasDelta && (
              <span className={`inline-flex items-center gap-0.5 text-[10px] font-medium px-1.5 py-0.5 rounded-full ${
                delta! > 0 ? 'text-emerald-700 bg-emerald-50/80' : 'text-red-600 bg-red-50/80'
              }`}>
                {delta! > 0 ? <TrendingUp size={9} /> : <TrendingDown size={9} />}
                {delta! > 0 ? '+' : ''}{delta!.toFixed(1)}%
              </span>
            )}
            {sub && !hasDelta && <p className="text-xs text-sand-400 truncate">{sub}</p>}
          </div>
          {sub && hasDelta && <p className="text-xs text-sand-400 truncate mt-0.5">{sub}</p>}
        </div>
        <div className="flex flex-col items-end gap-1.5">
          {icon && (
            <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 bg-sand-100 text-sand-500">
              {icon}
            </div>
          )}
          {sparkData && sparkData.length > 1 && (
            <MiniSparkline data={sparkData} color={sparkColor || '#7C9A82'} />
          )}
        </div>
      </div>
    </div>
  );
}
