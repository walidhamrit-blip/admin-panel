import React, { useEffect, useId, useRef, useState } from 'react';
import { cn } from '../lib/cn';

// eslint-disable-next-line react-refresh/only-export-components
export const CHART_COLORS = [
  'var(--c-accent)',
  'var(--c-ink-3)',
  'var(--c-info)',
  'var(--c-success)',
  'var(--c-warning)',
  'var(--c-line-strong)',
];

// eslint-disable-next-line react-refresh/only-export-components
export function useWidth<T extends HTMLElement>(): [React.RefObject<T | null>, number] {
  const ref = useRef<T | null>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const e of entries) setW(e.contentRect.width);
    });
    ro.observe(el);
    setW(el.getBoundingClientRect().width);
    function setW(w: number) {
      setWidth((prev) => (Math.abs(prev - w) > 0.5 ? w : prev));
    }
    return () => ro.disconnect();
  }, []);
  return [ref, width];
}

function niceMax(v: number): number {
  if (v <= 0) return 10;
  const exp = Math.pow(10, Math.floor(Math.log10(v)));
  const f = v / exp;
  const nf = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
  return nf * exp;
}

export interface ChartPoint {
  label: string;
  fullLabel?: string;
  value: number;
  prev?: number;
}

/* ---------- Courbe en aire ---------- */

export function AreaChart({
  data,
  height = 280,
  showPrev = false,
  valueFormat = (v) => String(Math.round(v)),
  axisFormat,
  curLabel = 'Période actuelle',
  prevLabel = 'Période précédente',
  color = 'var(--c-accent)',
}: {
  data: ChartPoint[];
  height?: number;
  showPrev?: boolean;
  valueFormat?: (v: number) => string;
  axisFormat?: (v: number) => string;
  curLabel?: string;
  prevLabel?: string;
  color?: string;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const gid = useId().replace(/:/g, '');

  const pad = { l: 52, r: 14, t: 12, b: 26 };
  const w = Math.max(width, 260);
  const iw = w - pad.l - pad.r;
  const ih = height - pad.t - pad.b;
  const n = data.length;

  const rawMax = Math.max(1, ...data.map((d) => Math.max(d.value, showPrev ? d.prev ?? 0 : 0)));
  const max = niceMax(rawMax);
  const x = (i: number) => pad.l + (n <= 1 ? iw / 2 : (i / (n - 1)) * iw);
  const y = (v: number) => pad.t + ih - (v / max) * ih;

  const line = (key: 'value' | 'prev') =>
    data
      .map((d, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y((d[key] as number) ?? 0).toFixed(1)}`)
      .join(' ');
  const area = `${line('value')} L${x(n - 1).toFixed(1)},${pad.t + ih} L${x(0).toFixed(1)},${pad.t + ih} Z`;

  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * max);
  const step = Math.max(1, Math.ceil(n / 7));
  const fmt = axisFormat ?? valueFormat;

  const onMove = (e: React.MouseEvent<SVGRectElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const idx = Math.round((mx / iw) * (n - 1));
    setHover(Math.max(0, Math.min(n - 1, idx)));
  };

  const d = hover !== null ? data[hover] : null;
  const tipLeft = hover !== null ? x(hover) : 0;
  const alignRight = tipLeft > w - 170;

  return (
    <div ref={ref} className="relative w-full select-none" style={{ height }}>
      {width > 0 && (
        <svg width={w} height={height} className="overflow-visible" onMouseLeave={() => setHover(null)}>
          <defs>
            <linearGradient id={gid} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.24" />
              <stop offset="100%" stopColor={color} stopOpacity="0" />
            </linearGradient>
          </defs>
          {ticks.map((t) => (
            <g key={t}>
              <line
                x1={pad.l}
                x2={w - pad.r}
                y1={y(t)}
                y2={y(t)}
                className="stroke-line"
                strokeWidth={1}
                strokeDasharray={t === 0 ? undefined : '3 3'}
              />
              <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" className="fill-ink-3 text-[11px] tabular-nums">
                {fmt(t)}
              </text>
            </g>
          ))}
          {data.map((pt, i) =>
            i % step === 0 || i === n - 1 ? (
              <text
                key={`${pt.label}-${i}`}
                x={x(i)}
                y={height - 6}
                textAnchor={i === n - 1 ? 'end' : i === 0 ? 'start' : 'middle'}
                className="fill-ink-3 text-[11px]"
              >
                {pt.label}
              </text>
            ) : null
          )}
          {showPrev && (
            <path
              d={line('prev')}
              fill="none"
              className="stroke-line-strong"
              strokeWidth={1.5}
              strokeDasharray="4 4"
              strokeLinejoin="round"
            />
          )}
          <path d={area} fill={`url(#${gid})`} />
          <path
            d={line('value')}
            fill="none"
            stroke={color}
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {hover !== null && d && (
            <g>
              <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={pad.t + ih} className="stroke-line-strong" strokeWidth={1} />
              {showPrev && (
                <circle cx={x(hover)} cy={y(d.prev ?? 0)} r={3} className="fill-surface stroke-line-strong" strokeWidth={2} />
              )}
              <circle cx={x(hover)} cy={y(d.value)} r={4} fill={color} className="stroke-surface" strokeWidth={2} />
            </g>
          )}
          <rect x={pad.l} y={pad.t} width={iw} height={ih} fill="transparent" onMouseMove={onMove} />
        </svg>
      )}
      {hover !== null && d && (
        <div
          className="pointer-events-none absolute top-2 z-10 min-w-[164px] rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-lg"
          style={{
            left: alignRight ? undefined : tipLeft + 12,
            right: alignRight ? w - tipLeft + 12 : undefined,
          }}
        >
          <p className="font-medium text-ink">{d.fullLabel ?? d.label}</p>
          <div className="mt-1.5 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full" style={{ background: color }} />
            <span className="text-ink-3">{curLabel}</span>
            <span className="ml-auto font-semibold tabular-nums text-ink">{valueFormat(d.value)}</span>
          </div>
          {showPrev && (
            <div className="mt-1 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-line-strong" />
              <span className="text-ink-3">{prevLabel}</span>
              <span className="ml-auto font-medium tabular-nums text-ink-2">{valueFormat(d.prev ?? 0)}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ---------- Histogramme ---------- */

export function BarChart({
  data,
  height = 260,
  valueFormat = (v) => String(Math.round(v)),
  showPrev = false,
  curLabel = 'Cette année',
  prevLabel = 'Année précédente',
  color = 'var(--c-accent)',
}: {
  data: ChartPoint[];
  height?: number;
  valueFormat?: (v: number) => string;
  showPrev?: boolean;
  curLabel?: string;
  prevLabel?: string;
  color?: string;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);

  const pad = { l: 52, r: 10, t: 12, b: 26 };
  const w = Math.max(width, 260);
  const iw = w - pad.l - pad.r;
  const ih = height - pad.t - pad.b;
  const n = data.length;
  const rawMax = Math.max(1, ...data.map((d) => Math.max(d.value, showPrev ? d.prev ?? 0 : 0)));
  const max = niceMax(rawMax);
  const slot = iw / Math.max(n, 1);
  const barW = Math.max(3, Math.min(34, slot * (showPrev ? 0.34 : 0.62)));
  const y = (v: number) => pad.t + ih - (v / max) * ih;
  const ticks = [0, 0.5, 1].map((t) => t * max);
  const step = Math.max(1, Math.ceil(n / 8));

  const d = hover !== null ? data[hover] : null;
  const cx = hover !== null ? pad.l + slot * hover + slot / 2 : 0;
  const alignRight = cx > w - 180;

  return (
    <div ref={ref} className="relative w-full select-none" style={{ height }}>
      {width > 0 && (
        <svg width={w} height={height} className="overflow-visible" onMouseLeave={() => setHover(null)}>
          {ticks.map((t) => (
            <g key={t}>
              <line
                x1={pad.l}
                x2={w - pad.r}
                y1={y(t)}
                y2={y(t)}
                className="stroke-line"
                strokeWidth={1}
                strokeDasharray={t === 0 ? undefined : '3 3'}
              />
              <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" className="fill-ink-3 text-[11px] tabular-nums">
                {valueFormat(t)}
              </text>
            </g>
          ))}
          {data.map((pt, i) => {
            const center = pad.l + slot * i + slot / 2;
            const active = hover === i;
            return (
              <g key={`${pt.label}-${i}`} onMouseEnter={() => setHover(i)}>
                <rect x={pad.l + slot * i} y={pad.t} width={slot} height={ih} fill="transparent" />
                {showPrev && (
                  <rect
                    x={center + 1}
                    y={y(pt.prev ?? 0)}
                    width={barW}
                    height={Math.max(0, pad.t + ih - y(pt.prev ?? 0))}
                    rx={2}
                    className="fill-line-strong"
                    opacity={active ? 1 : 0.75}
                  />
                )}
                <rect
                  x={showPrev ? center - barW - 1 : center - barW / 2}
                  y={y(pt.value)}
                  width={barW}
                  height={Math.max(0, pad.t + ih - y(pt.value))}
                  rx={Math.min(4, barW / 2)}
                  fill={color}
                  opacity={hover === null || active ? 1 : 0.45}
                />
                {(i % step === 0 || i === n - 1) && (
                  <text x={center} y={height - 6} textAnchor="middle" className="fill-ink-3 text-[11px]">
                    {pt.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      )}
      {hover !== null && d && (
        <div
          className="pointer-events-none absolute top-2 z-10 min-w-[176px] rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-lg"
          style={{
            left: alignRight ? undefined : cx + 12,
            right: alignRight ? w - cx + 12 : undefined,
          }}
        >
          <p className="font-medium text-ink">{d.fullLabel ?? d.label}</p>
          <div className="mt-1.5 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full" style={{ background: color }} />
            <span className="text-ink-3">{curLabel}</span>
            <span className="ml-auto font-semibold tabular-nums text-ink">{valueFormat(d.value)}</span>
          </div>
          {showPrev && (
            <div className="mt-1 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-line-strong" />
              <span className="text-ink-3">{prevLabel}</span>
              <span className="ml-auto font-medium tabular-nums text-ink-2">{valueFormat(d.prev ?? 0)}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ---------- Anneau ---------- */

export function Donut({
  data,
  size = 172,
  thickness = 22,
  valueFormat = (v) => String(Math.round(v)),
  centerLabel = 'Total',
}: {
  data: { label: string; value: number }[];
  size?: number;
  thickness?: number;
  valueFormat?: (v: number) => string;
  centerLabel?: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;
  const segments = data.map((d, i) => {
    const len = (d.value / total) * c;
    const segment = { ...d, i, len: Math.max(0, len - 2), offset };
    return segment;
  }).map((segment, i) => ({ ...segment, offset: data.slice(0, i).reduce((sum, d) => sum + (d.value / total) * c, 0) }));

  const active = hover !== null ? data[hover] : null;

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            className="stroke-surface-3"
            strokeWidth={thickness}
          />
          {segments.map((s) => (
            <circle
              key={s.label}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={CHART_COLORS[s.i % CHART_COLORS.length]}
              strokeWidth={hover === s.i ? thickness + 3 : thickness}
              strokeDasharray={`${s.len} ${c - s.len}`}
              strokeDashoffset={-s.offset}
              className="transition-all duration-150"
              onMouseEnter={() => setHover(s.i)}
              onMouseLeave={() => setHover(null)}
            />
          ))}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
          <span className="max-w-full truncate text-[11px] text-ink-3">{active ? active.label : centerLabel}</span>
          <span className="font-display text-xl font-semibold tabular-nums text-ink">
            {valueFormat(active ? active.value : total)}
          </span>
          {active && (
            <span className="text-[11px] tabular-nums text-ink-3">
              {((active.value / total) * 100).toFixed(1).replace('.', ',')} %
            </span>
          )}
        </div>
      </div>
      <ul className="w-full min-w-0 space-y-1">
        {data.map((d, i) => (
          <li
            key={d.label}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
            className={cn(
              'flex items-center gap-2.5 rounded-md px-1.5 py-1 text-sm transition-colors',
              hover === i ? 'bg-surface-3' : ''
            )}
          >
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ background: CHART_COLORS[i % CHART_COLORS.length] }}
            />
            <span className="min-w-0 flex-1 truncate text-ink-2">{d.label}</span>
            <span className="shrink-0 tabular-nums text-ink-3">
              {((d.value / total) * 100).toFixed(0)} %
            </span>
            <span className="w-20 shrink-0 text-right font-medium tabular-nums text-ink">
              {valueFormat(d.value)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------- Sparkline ---------- */

export function Sparkline({
  data,
  color = 'var(--c-accent)',
  width = 92,
  height = 34,
}: {
  data: number[];
  color?: string;
  width?: number;
  height?: number;
}) {
  if (data.length < 2) return null;
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const span = max - min || 1;
  const pts = data
    .map((v, i) => {
      const x = (i / (data.length - 1)) * width;
      const y = height - 3 - ((v - min) / span) * (height - 6);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  return (
    <svg width={width} height={height} className="overflow-visible" aria-hidden="true">
      <polyline
        points={pts}
        fill="none"
        stroke={color}
        strokeWidth={1.75}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

/* ---------- Entonnoir ---------- */

export function Funnel({ steps }: { steps: { label: string; value: number }[] }) {
  const max = steps[0]?.value || 1;
  return (
    <div className="space-y-3">
      {steps.map((s, i) => {
        const pct = (s.value / max) * 100;
        const prev = i > 0 ? steps[i - 1].value : null;
        const stepRate = prev ? (s.value / prev) * 100 : null;
        return (
          <div key={s.label}>
            <div className="mb-1.5 flex items-baseline justify-between gap-3">
              <span className="text-sm text-ink-2">{s.label}</span>
              <span className="flex items-baseline gap-2">
                <span className="font-medium tabular-nums text-ink">{s.value.toLocaleString('fr-FR')}</span>
                {stepRate !== null && (
                  <span className="w-14 text-right text-xs tabular-nums text-ink-3">
                    {stepRate.toFixed(1).replace('.', ',')} %
                  </span>
                )}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-3">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.max(pct, 1.5)}%`,
                  background: CHART_COLORS[i % CHART_COLORS.length],
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ---------- Carte de chaleur ---------- */

const DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

export function Heatmap({ matrix }: { matrix: number[][] }) {
  const max = Math.max(1, ...matrix.flat());
  return (
    <div className="overflow-x-auto">
      <div className="min-w-[520px]">
        <div className="grid grid-cols-[44px_repeat(12,minmax(0,1fr))] gap-1">
          <span />
          {Array.from({ length: 12 }, (_, i) => (
            <span key={i} className="text-center text-[10px] tabular-nums text-ink-3">
              {i * 2}h
            </span>
          ))}
          {matrix.map((row, r) => (
            <React.Fragment key={DAYS[r]}>
              <span className="flex items-center text-xs text-ink-3">{DAYS[r]}</span>
              {row.map((v, c) => {
                const pct = Math.round(Math.sqrt(v / max) * 100);
                return (
                  <div
                    key={`${r}-${c}`}
                    title={`${DAYS[r]} ${c * 2}h–${c * 2 + 2}h : ${v} commande${v > 1 ? 's' : ''}`}
                    className="h-7 rounded-[4px] border border-line/40"
                    style={{
                      background:
                        v === 0
                          ? 'var(--c-surface-3)'
                          : `color-mix(in srgb, var(--c-accent) ${Math.max(12, pct)}%, var(--c-surface-3))`,
                    }}
                  />
                );
              })}
            </React.Fragment>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-end gap-2 text-[11px] text-ink-3">
          <span>Moins</span>
          {[0, 25, 50, 75, 100].map((p) => (
            <span
              key={p}
              className="h-3 w-5 rounded-[3px] border border-line/40"
              style={{
                background:
                  p === 0
                    ? 'var(--c-surface-3)'
                    : `color-mix(in srgb, var(--c-accent) ${Math.max(12, p)}%, var(--c-surface-3))`,
              }}
            />
          ))}
          <span>Plus</span>
        </div>
      </div>
    </div>
  );
}

/* ---------- Barres horizontales ---------- */

export function HorizontalBars({
  data,
  valueFormat = (v) => String(Math.round(v)),
  color = 'var(--c-accent)',
}: {
  data: { label: string; value: number; hint?: string }[];
  valueFormat?: (v: number) => string;
  color?: string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="space-y-3">
      {data.map((d) => (
        <div key={d.label}>
          <div className="mb-1 flex items-baseline justify-between gap-3">
            <span className="truncate text-sm text-ink-2">{d.label}</span>
            <span className="flex shrink-0 items-baseline gap-2">
              {d.hint && <span className="text-xs tabular-nums text-ink-3">{d.hint}</span>}
              <span className="font-medium tabular-nums text-ink">{valueFormat(d.value)}</span>
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-surface-3">
            <div
              className="h-full rounded-full"
              style={{ width: `${Math.max((d.value / max) * 100, 2)}%`, background: color }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}