import type { CashflowPoint, CategorySlice } from './analytics';
import { formatMoney } from '../utils/format';
import { escapeHtml } from '../utils/dom';
import { icon } from './icons';

type Point = { x: number; y: number };

function smoothPath(points: Point[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
}

export type SparkTone = 'positive' | 'negative' | 'accent' | 'brand' | 'muted';

/** Compact trend line for KPI cards and account tiles. */
export function sparkline(values: number[], tone: SparkTone = 'brand'): string {
  const safe = values.length > 0 ? values : [0, 0];
  const width = 100;
  const height = 36;
  const pad = 4;
  const min = Math.min(...safe);
  const max = Math.max(...safe);
  const span = max - min;
  const effectiveSpan = span > 0.0001 ? span : Math.max(Math.abs(max) * 0.08, 1);
  const mid = span > 0.0001 ? (min + max) / 2 : max;
  const points: Point[] = safe.map((value, index) => ({
    x: pad + (index / (safe.length - 1 || 1)) * (width - pad * 2),
    y: pad + (1 - (value - (mid - effectiveSpan / 2)) / effectiveSpan) * (height - pad * 2),
  }));
  const line = smoothPath(points);
  const area = `${line} L ${(width - pad).toFixed(2)} ${height} L ${pad} ${height} Z`;
  return `<svg class="sparkline sparkline-${tone}" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path class="spark-area" d="${area}"/><path class="spark-line" d="${line}" vector-effect="non-scaling-stroke"/></svg>`;
}

/** Soft area chart used on the dark net-worth card. */
export function netWorthAreaChart(values: number[]): string {
  const safe = values.length > 1 ? values : [0, 0];
  const width = 440;
  const height = 116;
  const padX = 8;
  const padTop = 14;
  const padBottom = 6;
  const min = Math.min(...safe);
  const max = Math.max(...safe);
  const span = max - min;
  const effectiveSpan = span > 0.0001 ? span : Math.max(Math.abs(max) * 0.08, 1);
  const mid = span > 0.0001 ? (min + max) / 2 : max;
  const points: Point[] = safe.map((value, index) => ({
    x: padX + (index / (safe.length - 1)) * (width - padX * 2),
    y: padTop + (1 - (value - (mid - effectiveSpan / 2)) / effectiveSpan) * (height - padTop - padBottom),
  }));
  const line = smoothPath(points);
  const area = `${line} L ${width - padX} ${height} L ${padX} ${height} Z`;
  const grids = [0.25, 0.55, 0.85]
    .map((ratio) => `<line class="nw-grid" x1="0" x2="${width}" y1="${(height * ratio).toFixed(1)}" y2="${(height * ratio).toFixed(1)}" vector-effect="non-scaling-stroke"/>`)
    .join('');
  return `<svg class="nw-chart" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="nwFill" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="rgba(243,239,224,0.35)"/>
        <stop offset="100%" stop-color="rgba(243,239,224,0)"/>
      </linearGradient>
    </defs>
    ${grids}
    <path class="nw-area" d="${area}" fill="url(#nwFill)"/>
    <path class="nw-line" d="${line}" vector-effect="non-scaling-stroke"/>
  </svg>`;
}

function niceStep(raw: number): number {
  if (!Number.isFinite(raw) || raw <= 0) return 1;
  const power = 10 ** Math.floor(Math.log10(raw));
  const fraction = raw / power;
  const candidates = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
  const factor = candidates.find((candidate) => candidate >= fraction - 1e-9) ?? 10;
  return factor * power;
}

/** Grouped income-vs-spending bars with HTML axis labels so text stays crisp. */
export function cashflowChart(points: CashflowPoint[]): string {
  if (points.length === 0) {
    return `<div class="chart-empty">${icon('trending-up', 22)}<p>No cash flow data yet.</p></div>`;
  }
  const maxValue = Math.max(0, ...points.flatMap((point) => [point.income, point.expenses]));
  const step = maxValue > 0 ? niceStep(maxValue / 3) : 0;
  const scaleMax = step > 0 ? step * 3 : 1;
  const ticks = [scaleMax, scaleMax * (2 / 3), scaleMax * (1 / 3), 0];
  const width = 600;
  const height = 210;
  const top = 8;
  const baseline = 202;
  const plotHeight = baseline - top;
  const slot = width / points.length;
  const barWidth = Math.min(28, slot * 0.17);
  const gap = 6;

  const gridLines = [0, 1, 2]
    .map((index) => {
      const y = baseline - plotHeight * (1 - index / 3);
      return `<line class="cf-grid" x1="0" x2="${width}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" vector-effect="non-scaling-stroke"/>`;
    })
    .join('');

  const bars = points
    .map((point, index) => {
      const center = slot * (index + 0.5);
      const incomeHeight = point.income > 0 ? Math.max(3, (point.income / scaleMax) * plotHeight) : 0;
      const expenseHeight = point.expenses > 0 ? Math.max(3, (point.expenses / scaleMax) * plotHeight) : 0;
      const incomeX = center - gap / 2 - barWidth;
      const expenseX = center + gap / 2;
      const tooltip = `${point.label}: income ${formatMoney(point.income)} · spending ${formatMoney(point.expenses)} · net ${formatMoney(point.net)}`;
      return `<g class="cf-group${index === points.length - 1 ? ' is-current' : ''}" tabindex="0" role="listitem" aria-label="${escapeHtml(tooltip)}">
        <title>${escapeHtml(tooltip)}</title>
        <rect class="cf-bar cf-bar-income" x="${incomeX.toFixed(1)}" y="${(baseline - incomeHeight).toFixed(1)}" width="${barWidth.toFixed(1)}" height="${incomeHeight.toFixed(1)}" rx="4"/>
        <rect class="cf-bar cf-bar-expense" x="${expenseX.toFixed(1)}" y="${(baseline - expenseHeight).toFixed(1)}" width="${barWidth.toFixed(1)}" height="${expenseHeight.toFixed(1)}" rx="4"/>
      </g>`;
    })
    .join('');

  const totalIncome = points.reduce((sum, point) => sum + point.income, 0);
  const totalExpenses = points.reduce((sum, point) => sum + point.expenses, 0);
  const ariaLabel = `${points.length}-month cash flow: ${formatMoney(totalIncome, { compact: true })} income and ${formatMoney(totalExpenses, { compact: true })} spending in total.`;

  return `<div class="cf-chart" role="img" aria-label="${escapeHtml(ariaLabel)}">
    <div class="cf-yaxis" aria-hidden="true">${ticks.map((tick) => `<span>${formatMoney(tick, { compact: true, whole: true })}</span>`).join('')}</div>
    <div class="cf-plot">
      <svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        ${gridLines}
        <line class="cf-baseline" x1="0" x2="${width}" y1="${baseline}" y2="${baseline}" vector-effect="non-scaling-stroke"/>
        <g role="list">${bars}</g>
      </svg>
    </div>
    <div class="cf-xaxis" style="grid-template-columns: repeat(${points.length}, minmax(0, 1fr));" aria-hidden="true">
      ${points.map((point, index) => `<span class="${index === points.length - 1 ? 'is-current' : ''}">${escapeHtml(point.label)}</span>`).join('')}
    </div>
  </div>`;
}

/** Donut chart plus legend for spending by category. */
export function donutChart(slices: CategorySlice[], centerValue: string, centerCaption = 'spent'): string {
  const size = 148;
  const center = size / 2;
  const radius = 54;
  const total = slices.reduce((sum, slice) => sum + slice.amount, 0);

  if (slices.length === 0 || total <= 0) {
    return `<div class="donut-layout">
      <div class="donut-wrap">
        <svg viewBox="0 0 ${size} ${size}" role="img" aria-label="No spending recorded for this month">
          <circle class="donut-track" cx="${center}" cy="${center}" r="${radius}" fill="none" stroke-width="18"/>
        </svg>
        <div class="donut-center"><strong>${escapeHtml(centerValue)}</strong><span>${escapeHtml(centerCaption)}</span></div>
      </div>
      <div class="donut-empty">No spending yet this month.<br/>Your categories will appear here.</div>
    </div>`;
  }

  let cumulative = 0;
  const gap = slices.length > 1 ? 0.7 : 0;
  const circles = slices
    .map((slice) => {
      const rawPercent = (slice.amount / total) * 100;
      const dash = Math.max(rawPercent - gap, 0.2);
      const offset = -cumulative;
      cumulative += rawPercent;
      const label = `${slice.category.name}: ${formatMoney(slice.amount)} (${rawPercent.toFixed(0)}%)`;
      return `<circle cx="${center}" cy="${center}" r="${radius}" fill="none" stroke="${escapeHtml(slice.category.color)}" stroke-width="18" pathLength="100" stroke-dasharray="${dash.toFixed(3)} ${(100 - dash).toFixed(3)}" stroke-dashoffset="${offset.toFixed(3)}" transform="rotate(-90 ${center} ${center})"><title>${escapeHtml(label)}</title></circle>`;
    })
    .join('');

  const legend = slices
    .map(
      (slice) => `<li class="donut-legend-item">
        <span class="legend-dot" style="background:${escapeHtml(slice.category.color)}"></span>
        <span class="legend-name">${escapeHtml(slice.category.name)}</span>
        <span class="legend-value">${escapeHtml(formatMoney(slice.amount, { whole: true }))}<small>${escapeHtml(slice.percent.toFixed(0))}%</small></span>
      </li>`,
    )
    .join('');

  return `<div class="donut-layout">
    <div class="donut-wrap">
      <svg viewBox="0 0 ${size} ${size}" role="img" aria-label="Spending by category">
        <circle class="donut-track" cx="${center}" cy="${center}" r="${radius}" fill="none" stroke-width="18"/>
        ${circles}
      </svg>
      <div class="donut-center"><strong>${escapeHtml(centerValue)}</strong><span>${escapeHtml(centerCaption)}</span></div>
    </div>
    <ul class="donut-legend">${legend}</ul>
  </div>`;
}

/** Thin progress bar for budgets, with an over-budget state. */
export function progressBar(percent: number, tone: 'brand' | 'accent' | 'danger' | 'positive' = 'brand'): string {
  const width = Math.max(0, Math.min(100, Number.isFinite(percent) ? percent : 0));
  return `<div class="progress progress-${tone}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(width)}"><span style="width:${width.toFixed(1)}%"></span></div>`;
}
