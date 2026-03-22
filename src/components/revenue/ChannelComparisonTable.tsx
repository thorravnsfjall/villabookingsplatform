import { useState, useMemo } from 'react';
import { LayoutGrid, List, ArrowUpDown, ArrowUp, ArrowDown, GitCompare, X } from 'lucide-react';
import { ChannelMetrics } from '../../lib/types';
import { formatPercent, SOURCE_CONFIG, CALENDAR_COLORS } from '../../lib/utils';
import { useCurrency } from '../../lib/CurrencyContext';

interface Props {
  channelMetrics: ChannelMetrics[];
  totalBookings: number;
  totalNights: number;
  totalGross: number;
  totalNet: number;
}

type SortKey = 'bookings' | 'nights' | 'grossRevenue' | 'netRevenue' | 'adr' | 'totalFees' | 'margin' | 'bookingShare' | 'nightShare';
type SortDir = 'asc' | 'desc';

type MetricDef = { key: SortKey; label: string; short: string; format: (c: ChannelMetrics & { margin: number; bookingShare: number; nightShare: number }, max: Record<SortKey, number>) => { value: string; bar?: number; highlight?: string } };

function getMetrics(fmtCurrency: (n: number) => string): MetricDef[] {
  return [
    {
      key: 'bookings', label: 'Bookings', short: 'Bkgs',
      format: (c) => ({ value: String(c.bookings), bar: c.bookingShare }),
    },
    {
      key: 'bookingShare', label: '% of Bookings', short: '% Bkgs',
      format: (c) => ({ value: formatPercent(c.bookingShare, 1), bar: c.bookingShare }),
    },
    {
      key: 'nights', label: 'Nights', short: 'Nights',
      format: (c) => ({ value: String(c.nights), bar: c.nightShare }),
    },
    {
      key: 'nightShare', label: '% of Nights', short: '% Nights',
      format: (c) => ({ value: formatPercent(c.nightShare, 1), bar: c.nightShare }),
    },
    {
      key: 'adr', label: 'Avg Nightly Rate', short: 'ADR',
      format: (c, max) => ({
        value: fmtCurrency(c.adr),
        bar: max.adr > 0 ? (c.adr / max.adr) * 100 : 0,
        highlight: c.adr > 0 ? 'emerald' : undefined,
      }),
    },
    {
      key: 'grossRevenue', label: 'Gross Revenue', short: 'Gross',
      format: (c, max) => ({
        value: fmtCurrency(c.grossRevenue),
        bar: max.grossRevenue > 0 ? (c.grossRevenue / max.grossRevenue) * 100 : 0,
      }),
    },
    {
      key: 'netRevenue', label: 'Net Revenue', short: 'Net',
      format: (c, max) => ({
        value: fmtCurrency(c.netRevenue),
        bar: max.netRevenue > 0 ? (c.netRevenue / max.netRevenue) * 100 : 0,
        highlight: 'emerald',
      }),
    },
    {
      key: 'totalFees', label: 'Total Fees', short: 'Fees',
      format: (c, max) => ({
        value: c.totalFees > 0 ? fmtCurrency(c.totalFees) : '—',
        bar: max.totalFees > 0 ? (c.totalFees / max.totalFees) * 100 : 0,
        highlight: c.totalFees > 0 ? 'red' : undefined,
      }),
    },
    {
      key: 'margin', label: 'Net Margin', short: 'Margin',
      format: (c) => ({
        value: c.grossRevenue > 0 ? formatPercent(c.margin, 1) : '—',
        bar: c.margin,
        highlight: c.margin >= 90 ? 'emerald' : c.margin >= 75 ? 'amber' : 'red',
      }),
    },
  ];
}

function getHighlightClasses(h?: string) {
  if (!h) return 'text-sand-900';
  if (h === 'emerald') return 'text-emerald-600';
  if (h === 'amber') return 'text-amber-600';
  if (h === 'red') return 'text-red-500';
  return 'text-sand-900';
}

function getBarColor(h?: string, color?: string) {
  if (h === 'red') return '#ef4444';
  if (h === 'amber') return '#f59e0b';
  if (color) return color;
  return '#7C9A82';
}

const COMPARE_METRICS: { key: keyof (ChannelMetrics & { margin: number; bookingShare: number; nightShare: number }); label: string; format: (v: number, fmt: (n: number) => string) => string; higher: 'better' | 'worse' | 'neutral' }[] = [
  { key: 'bookings', label: 'Bookings', format: (v) => String(v), higher: 'better' },
  { key: 'bookingShare', label: 'Booking Share', format: (v) => formatPercent(v, 1), higher: 'better' },
  { key: 'nights', label: 'Nights Sold', format: (v) => String(v), higher: 'better' },
  { key: 'nightShare', label: 'Night Share', format: (v) => formatPercent(v, 1), higher: 'better' },
  { key: 'adr', label: 'Avg Nightly Rate', format: (v, fmt) => fmt(v), higher: 'better' },
  { key: 'grossRevenue', label: 'Gross Revenue', format: (v, fmt) => fmt(v), higher: 'better' },
  { key: 'netRevenue', label: 'Net Revenue', format: (v, fmt) => fmt(v), higher: 'better' },
  { key: 'totalFees', label: 'Total Fees', format: (v, fmt) => v > 0 ? fmt(v) : '—', higher: 'worse' },
  { key: 'margin', label: 'Net Margin', format: (v) => formatPercent(v, 1), higher: 'better' },
];

type EnrichedChannel = ChannelMetrics & { margin: number; bookingShare: number; nightShare: number };

function CompareView({ channels, onClose }: { channels: EnrichedChannel[]; onClose: () => void }) {
  const { formatCurrency } = useCurrency();
  const [selA, setSelA] = useState<string>(channels[0]?.source ?? '');
  const [selB, setSelB] = useState<string>(channels[1]?.source ?? '');

  const chA = channels.find((c) => c.source === selA);
  const chB = channels.find((c) => c.source === selB);
  const colorA = selA ? CALENDAR_COLORS[selA] : '#888';
  const colorB = selB ? CALENDAR_COLORS[selB] : '#888';

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-[11px] font-semibold text-sand-400 uppercase tracking-wider">Compare Channels</h2>
        <button
          onClick={onClose}
          className="flex items-center gap-1.5 text-xs text-sand-500 bg-white border border-sand-200 rounded-xl px-3 py-1.5 hover:border-sand-300 transition-colors"
        >
          <X size={13} />
          Close
        </button>
      </div>

      <div className="rounded-xl bg-white border border-sand-200 overflow-hidden">
        <div className="grid grid-cols-2 gap-px bg-sand-100 border-b border-sand-200">
          <div className="bg-white p-3">
            <label className="block text-[10px] font-semibold text-sand-400 uppercase tracking-wider mb-1.5">Channel A</label>
            <select
              value={selA}
              onChange={(e) => setSelA(e.target.value)}
              className="w-full text-sm font-semibold text-sand-900 border border-sand-200 rounded-lg px-2.5 py-1.5 bg-white outline-none focus:border-sand-400 transition-colors"
            >
              {channels.map((c) => (
                <option key={c.source} value={c.source}>{SOURCE_CONFIG[c.source]?.label ?? c.source}</option>
              ))}
            </select>
            {selA && <div className="h-1 rounded-full mt-2" style={{ backgroundColor: colorA }} />}
          </div>
          <div className="bg-white p-3">
            <label className="block text-[10px] font-semibold text-sand-400 uppercase tracking-wider mb-1.5">Channel B</label>
            <select
              value={selB}
              onChange={(e) => setSelB(e.target.value)}
              className="w-full text-sm font-semibold text-sand-900 border border-sand-200 rounded-lg px-2.5 py-1.5 bg-white outline-none focus:border-sand-400 transition-colors"
            >
              {channels.map((c) => (
                <option key={c.source} value={c.source}>{SOURCE_CONFIG[c.source]?.label ?? c.source}</option>
              ))}
            </select>
            {selB && <div className="h-1 rounded-full mt-2" style={{ backgroundColor: colorB }} />}
          </div>
        </div>

        {chA && chB && selA !== selB ? (
          <div>
            {COMPARE_METRICS.map((m, idx) => {
              const vA = Number(chA[m.key] ?? 0);
              const vB = Number(chB[m.key] ?? 0);
              const maxVal = Math.max(vA, vB, 1);
              const barA = (vA / maxVal) * 100;
              const barB = (vB / maxVal) * 100;
              const diff = vB > 0 ? ((vA - vB) / vB) * 100 : null;
              const aWins = m.higher === 'better' ? vA > vB : vA < vB;
              const bWins = m.higher === 'better' ? vB > vA : vB < vA;
              const isLast = idx === COMPARE_METRICS.length - 1;

              return (
                <div key={m.key} className={`px-4 py-3 ${!isLast ? 'border-b border-sand-100' : ''}`}>
                  <p className="text-[10px] font-semibold text-sand-400 uppercase tracking-wider mb-2">{m.label}</p>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-semibold w-12 text-right shrink-0" style={{ color: colorA }}>
                        {SOURCE_CONFIG[selA]?.label ?? selA}
                      </span>
                      <div className="flex-1 h-5 bg-sand-100 rounded-md overflow-hidden">
                        <div
                          className="h-full rounded-md flex items-center justify-end pr-1.5 transition-all duration-500"
                          style={{ width: `${barA}%`, backgroundColor: colorA + 'cc' }}
                        >
                          {barA > 25 && (
                            <span className="text-[9px] font-bold text-white">{m.format(vA, formatCurrency)}</span>
                          )}
                        </div>
                      </div>
                      {barA <= 25 && (
                        <span className="text-[10px] font-semibold text-sand-700 shrink-0 w-16">{m.format(vA, formatCurrency)}</span>
                      )}
                      {aWins && diff !== null && Math.abs(diff) > 0.1 && (
                        <span className="text-[9px] font-bold text-emerald-600 shrink-0">+{Math.abs(diff).toFixed(1)}%</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-semibold w-12 text-right shrink-0" style={{ color: colorB }}>
                        {SOURCE_CONFIG[selB]?.label ?? selB}
                      </span>
                      <div className="flex-1 h-5 bg-sand-100 rounded-md overflow-hidden">
                        <div
                          className="h-full rounded-md flex items-center justify-end pr-1.5 transition-all duration-500"
                          style={{ width: `${barB}%`, backgroundColor: colorB + 'cc' }}
                        >
                          {barB > 25 && (
                            <span className="text-[9px] font-bold text-white">{m.format(vB, formatCurrency)}</span>
                          )}
                        </div>
                      </div>
                      {barB <= 25 && (
                        <span className="text-[10px] font-semibold text-sand-700 shrink-0 w-16">{m.format(vB, formatCurrency)}</span>
                      )}
                      {bWins && diff !== null && Math.abs(diff) > 0.1 && (
                        <span className="text-[9px] font-bold text-emerald-600 shrink-0">+{Math.abs(diff).toFixed(1)}%</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            <div className="bg-sand-50 border-t border-sand-200 px-4 py-3">
              <p className="text-[10px] font-semibold text-sand-400 uppercase tracking-wider mb-2">Summary</p>
              <div className="flex items-center gap-3">
                {(() => {
                  let aScore = 0;
                  let bScore = 0;
                  COMPARE_METRICS.forEach((m) => {
                    const vA = Number(chA[m.key] ?? 0);
                    const vB = Number(chB[m.key] ?? 0);
                    if (m.higher === 'better') { if (vA > vB) aScore++; else if (vB > vA) bScore++; }
                    else { if (vA < vB) aScore++; else if (vB < vA) bScore++; }
                  });
                  const winner = aScore > bScore ? selA : bScore > aScore ? selB : null;
                  const winnerColor = winner === selA ? colorA : colorB;
                  return (
                    <>
                      <div className="flex items-center gap-2 flex-1">
                        <div className="text-center">
                          <p className="text-lg font-bold" style={{ color: colorA }}>{aScore}</p>
                          <p className="text-[9px] text-sand-400">{SOURCE_CONFIG[selA]?.label}</p>
                        </div>
                        <div className="text-sand-300 text-sm font-bold flex-1 text-center">vs</div>
                        <div className="text-center">
                          <p className="text-lg font-bold" style={{ color: colorB }}>{bScore}</p>
                          <p className="text-[9px] text-sand-400">{SOURCE_CONFIG[selB]?.label}</p>
                        </div>
                      </div>
                      {winner && (
                        <div className="px-3 py-1.5 rounded-lg text-[10px] font-bold text-white" style={{ backgroundColor: winnerColor }}>
                          {SOURCE_CONFIG[winner]?.label} wins
                        </div>
                      )}
                      {!winner && (
                        <div className="px-3 py-1.5 rounded-lg text-[10px] font-bold bg-sand-200 text-sand-600">Tied</div>
                      )}
                    </>
                  );
                })()}
              </div>
            </div>
          </div>
        ) : selA === selB ? (
          <div className="px-4 py-8 text-center text-sm text-sand-400">Select two different channels to compare</div>
        ) : (
          <div className="px-4 py-8 text-center text-sm text-sand-400">Select channels above to begin</div>
        )}
      </div>
    </div>
  );
}

export default function ChannelComparisonTable({ channelMetrics, totalBookings, totalNights, totalGross, totalNet }: Props) {
  const { formatCurrency } = useCurrency();
  const METRICS = useMemo(() => getMetrics(formatCurrency), [formatCurrency]);
  const [view, setView] = useState<'cards' | 'table' | 'compare'>('cards');
  const [sortKey, setSortKey] = useState<SortKey>('grossRevenue');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  const channels: EnrichedChannel[] = channelMetrics
    .filter((c) => c.source !== 'owner' && c.source !== 'maintenance')
    .map((c) => ({
      ...c,
      margin: c.grossRevenue > 0 ? (c.netRevenue / c.grossRevenue) * 100 : 0,
      bookingShare: totalBookings > 0 ? (c.bookings / totalBookings) * 100 : 0,
      nightShare: totalNights > 0 ? (c.nights / totalNights) * 100 : 0,
    }));

  const maxValues: Record<SortKey, number> = {
    bookings: Math.max(...channels.map((c) => c.bookings), 1),
    nights: Math.max(...channels.map((c) => c.nights), 1),
    grossRevenue: Math.max(...channels.map((c) => c.grossRevenue), 1),
    netRevenue: Math.max(...channels.map((c) => c.netRevenue), 1),
    adr: Math.max(...channels.map((c) => c.adr), 1),
    totalFees: Math.max(...channels.map((c) => c.totalFees), 1),
    margin: 100,
    bookingShare: 100,
    nightShare: 100,
  };

  const sorted = [...channels].sort((a, b) => {
    const av = a[sortKey] as number;
    const bv = b[sortKey] as number;
    return sortDir === 'desc' ? bv - av : av - bv;
  });

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortKey(key); setSortDir('desc'); }
  }

  function SortBtn({ k, label }: { k: SortKey; label: string }) {
    const active = sortKey === k;
    return (
      <button
        onClick={() => toggleSort(k)}
        className={`flex items-center gap-1 text-left whitespace-nowrap transition-colors ${active ? 'text-sand-700' : 'text-sand-400 hover:text-sand-600'}`}
      >
        <span className="text-[10px] font-semibold uppercase tracking-wider">{label}</span>
        {active
          ? sortDir === 'desc'
            ? <ArrowDown size={9} />
            : <ArrowUp size={9} />
          : <ArrowUpDown size={9} className="opacity-40" />}
      </button>
    );
  }

  if (view === 'compare') {
    return <CompareView channels={channels} onClose={() => setView('cards')} />;
  }

  const ViewToggle = () => (
    <div className="flex items-center gap-1.5">
      <button
        onClick={() => setView('compare')}
        className="flex items-center gap-1.5 text-xs text-sand-500 bg-white border border-sand-200 rounded-xl px-3 py-1.5 hover:border-sand-300 transition-colors"
      >
        <GitCompare size={13} />
        Compare
      </button>
      <button
        onClick={() => setView(view === 'cards' ? 'table' : 'cards')}
        className="flex items-center gap-1.5 text-xs text-sand-500 bg-white border border-sand-200 rounded-xl px-3 py-1.5 hover:border-sand-300 transition-colors"
      >
        {view === 'cards' ? <><List size={13} /> Table</> : <><LayoutGrid size={13} /> Cards</>}
      </button>
    </div>
  );

  if (view === 'table') {
    return (
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-[11px] font-semibold text-sand-400 uppercase tracking-wider">Channel Comparison</h2>
          <ViewToggle />
        </div>

        <div className="rounded-xl bg-white border border-sand-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px]">
              <thead>
                <tr className="border-b border-sand-100 bg-sand-50/80">
                  <th className="text-left px-4 py-3">
                    <span className="text-[10px] font-semibold text-sand-400 uppercase tracking-wider">Channel</span>
                  </th>
                  {METRICS.map((m) => (
                    <th key={m.key} className="px-3 py-3 text-right">
                      <SortBtn k={m.key} label={m.short} />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sorted.map((c, idx) => {
                  const src = SOURCE_CONFIG[c.source];
                  const color = CALENDAR_COLORS[c.source];
                  const isLast = idx === sorted.length - 1;
                  return (
                    <tr key={c.source} className={`${!isLast ? 'border-b border-sand-100' : ''} hover:bg-sand-50/60 transition-colors`}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />
                          <span className="text-sm font-semibold text-sand-900 whitespace-nowrap">{src.label}</span>
                        </div>
                      </td>
                      {METRICS.map((m) => {
                        const formatted = m.format(c, maxValues);
                        return (
                          <td key={m.key} className="px-3 py-3">
                            <div className="text-right">
                              <span className={`text-xs font-semibold ${getHighlightClasses(formatted.highlight)}`}>
                                {formatted.value}
                              </span>
                              {formatted.bar !== undefined && formatted.bar > 0 && (
                                <div className="h-1 bg-sand-100 rounded-full mt-1 overflow-hidden">
                                  <div
                                    className="h-full rounded-full transition-all duration-500"
                                    style={{
                                      width: `${Math.min(100, formatted.bar)}%`,
                                      backgroundColor: getBarColor(formatted.highlight, color),
                                      opacity: 0.7,
                                    }}
                                  />
                                </div>
                              )}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t border-sand-200 bg-sand-50/80">
                  <td className="px-4 py-3">
                    <span className="text-xs font-bold text-sand-700">Total</span>
                  </td>
                  <td className="px-3 py-3 text-right"><span className="text-xs font-bold text-sand-900">{totalBookings}</span></td>
                  <td className="px-3 py-3 text-right"><span className="text-xs font-bold text-sand-900">100%</span></td>
                  <td className="px-3 py-3 text-right"><span className="text-xs font-bold text-sand-900">{totalNights}</span></td>
                  <td className="px-3 py-3 text-right"><span className="text-xs font-bold text-sand-900">100%</span></td>
                  <td className="px-3 py-3 text-right"><span className="text-xs font-bold text-sand-900">—</span></td>
                  <td className="px-3 py-3 text-right"><span className="text-xs font-bold text-sand-900">{formatCurrency(totalGross)}</span></td>
                  <td className="px-3 py-3 text-right"><span className="text-xs font-bold text-emerald-600">{formatCurrency(totalNet)}</span></td>
                  <td className="px-3 py-3 text-right">
                    <span className="text-xs font-bold text-red-500">
                      {totalGross > 0 ? formatCurrency(totalGross - totalNet) : '—'}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right">
                    <span className="text-xs font-bold text-sand-900">
                      {totalGross > 0 ? formatPercent((totalNet / totalGross) * 100, 1) : '—'}
                    </span>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-[11px] font-semibold text-sand-400 uppercase tracking-wider">Channel Comparison</h2>
        <ViewToggle />
      </div>

      <div className="space-y-2.5">
        {sorted.map((c) => {
          const src = SOURCE_CONFIG[c.source];
          const color = CALENDAR_COLORS[c.source];
          const revenueShare = totalGross > 0 ? (c.grossRevenue / totalGross) * 100 : 0;

          return (
            <div
              key={c.source}
              className="bg-white rounded-xl border border-sand-200 overflow-hidden"
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-sand-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />
                  <span className="text-sm font-bold text-sand-900">{src.label}</span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full" style={{ backgroundColor: color + '18', color }}>
                    {revenueShare.toFixed(1)}% of revenue
                  </span>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-emerald-600">{formatCurrency(c.netRevenue)}</p>
                  <p className="text-[10px] text-sand-400">net</p>
                </div>
              </div>

              <div className="px-4 pt-2 pb-1">
                <div className="h-1.5 bg-sand-100 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${revenueShare}%`, backgroundColor: color }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-4 divide-x divide-sand-100 border-t border-sand-100 mt-2">
                <div className="px-3 py-2.5 text-center">
                  <p className="text-[10px] text-sand-400 font-medium mb-0.5">Bookings</p>
                  <p className="text-sm font-bold text-sand-900">{c.bookings}</p>
                  <p className="text-[10px] text-sand-400">{formatPercent(c.bookingShare, 0)}</p>
                </div>
                <div className="px-3 py-2.5 text-center">
                  <p className="text-[10px] text-sand-400 font-medium mb-0.5">Avg Rate</p>
                  <p className="text-sm font-bold text-sand-900">{c.adr > 0 ? formatCurrency(c.adr) : '—'}</p>
                  <p className="text-[10px] text-sand-400">per night</p>
                </div>
                <div className="px-3 py-2.5 text-center">
                  <p className="text-[10px] text-sand-400 font-medium mb-0.5">Gross</p>
                  <p className="text-sm font-bold text-sand-900">{formatCurrency(c.grossRevenue)}</p>
                  <p className="text-[10px] text-sand-400">{c.nights}n</p>
                </div>
                <div className="px-3 py-2.5 text-center">
                  <p className="text-[10px] text-sand-400 font-medium mb-0.5">Margin</p>
                  <p className={`text-sm font-bold ${c.margin >= 90 ? 'text-emerald-600' : c.margin >= 75 ? 'text-amber-600' : c.grossRevenue > 0 ? 'text-red-500' : 'text-sand-400'}`}>
                    {c.grossRevenue > 0 ? formatPercent(c.margin, 0) : '—'}
                  </p>
                  {c.totalFees > 0 && (
                    <p className="text-[10px] text-red-400">−{formatCurrency(c.totalFees)}</p>
                  )}
                </div>
              </div>

              <div className="px-4 pb-3 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <div className="flex justify-between mb-0.5">
                      <span className="text-[10px] text-sand-400">% of bookings</span>
                      <span className="text-[10px] font-semibold text-sand-600">{formatPercent(c.bookingShare, 1)}</span>
                    </div>
                    <div className="h-1 bg-sand-100 rounded-full overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${c.bookingShare}%`, backgroundColor: color, opacity: 0.6 }} />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between mb-0.5">
                      <span className="text-[10px] text-sand-400">% of nights</span>
                      <span className="text-[10px] font-semibold text-sand-600">{formatPercent(c.nightShare, 1)}</span>
                    </div>
                    <div className="h-1 bg-sand-100 rounded-full overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${c.nightShare}%`, backgroundColor: color, opacity: 0.6 }} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        <div className="bg-sand-900 rounded-xl p-4 text-white">
          <p className="text-[10px] font-semibold text-sand-400 uppercase tracking-wider mb-3">Combined Total</p>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <p className="text-[10px] text-sand-400">Gross</p>
              <p className="text-base font-bold">{formatCurrency(totalGross)}</p>
            </div>
            <div>
              <p className="text-[10px] text-sand-400">Net</p>
              <p className="text-base font-bold text-emerald-400">{formatCurrency(totalNet)}</p>
            </div>
            <div>
              <p className="text-[10px] text-sand-400">Overall Margin</p>
              <p className="text-base font-bold text-amber-400">
                {totalGross > 0 ? formatPercent((totalNet / totalGross) * 100, 1) : '—'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
