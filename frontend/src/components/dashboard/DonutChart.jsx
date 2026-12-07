import { useState } from 'react';

/**
 * Reusable pure-SVG Donut Chart with interactive hover highlights and legend.
 */
export default function DonutChart({
  title,
  subtitle,
  data = [],
  centerLabel = 'Total',
  centerValue,
  formatValue = (val) => String(val),
  emptyText = 'No data in selected period',
}) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const normalized = data.map((item) => ({
    ...item,
    numericValue: Math.max(0, Number(item.value) || 0),
  }));

  const total = normalized.reduce((acc, item) => acc + item.numericValue, 0);
  const nonZero = normalized.filter((item) => item.numericValue > 0);

  const size = 148;
  const center = size / 2;
  const radius = 52;
  const strokeWidth = 20;
  const circumference = 2 * Math.PI * radius;

  let offset = 0;
  const segments = nonZero.map((item) => {
    const ratio = total > 0 ? item.numericValue / total : 0;
    const length = ratio * circumference;
    const segment = {
      ...item,
      percent: Math.round(ratio * 1000) / 10,
      dasharray: `${length} ${Math.max(0, circumference - length)}`,
      dashoffset: -offset,
    };
    offset += length;
    return segment;
  });

  const activeItem =
    hoveredIdx !== null ? segments.find((s) => s.label === normalized[hoveredIdx]?.label) : null;

  return (
    <div className="flex flex-col rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-stone-900">{title}</h3>
        {subtitle && <p className="text-xs text-stone-500">{subtitle}</p>}
      </div>

      <div className="flex flex-1 flex-col items-center gap-5 sm:flex-row sm:items-center">
        <div className="relative shrink-0">
          <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="overflow-visible">
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="transparent"
              stroke="#E8E2D6"
              strokeWidth={strokeWidth}
            />
            <g transform={`rotate(-90 ${center} ${center})`}>
              {segments.map((seg) => {
                const isHovered = activeItem?.label === seg.label;
                return (
                  <circle
                    key={seg.label}
                    cx={center}
                    cy={center}
                    r={radius}
                    fill="transparent"
                    stroke={seg.color}
                    strokeWidth={isHovered ? strokeWidth + 4 : strokeWidth}
                    strokeDasharray={seg.dasharray}
                    strokeDashoffset={seg.dashoffset}
                    className="cursor-pointer transition-all duration-200"
                    onMouseEnter={() => {
                      const idx = normalized.findIndex((x) => x.label === seg.label);
                      setHoveredIdx(idx >= 0 ? idx : null);
                    }}
                    onMouseLeave={() => setHoveredIdx(null)}
                  />
                );
              })}
            </g>
          </svg>

          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
            <span className="max-w-[92px] truncate text-[10px] font-medium uppercase tracking-wide text-stone-500">
              {activeItem ? activeItem.label : centerLabel}
            </span>
            <span className="mt-0.5 max-w-[96px] truncate text-sm font-bold text-stone-900">
              {activeItem
                ? `${activeItem.percent}%`
                : centerValue !== undefined
                  ? centerValue
                  : formatValue(total)}
            </span>
          </div>
        </div>

        <div className="w-full min-w-0 flex-1 space-y-2">
          {total === 0 ? (
            <p className="text-xs text-stone-500">{emptyText}</p>
          ) : (
            normalized.map((item, idx) => {
              const pct = total > 0 ? ((item.numericValue / total) * 100).toFixed(1) : '0.0';
              const isHighlighted = hoveredIdx === idx;
              return (
                <div
                  key={item.label}
                  onMouseEnter={() => item.numericValue > 0 && setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className={`flex items-center justify-between gap-2 rounded-md px-2 py-1 text-xs transition ${
                    isHighlighted ? 'bg-stone-100' : ''
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="truncate font-medium text-stone-700">{item.label}</span>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="font-semibold text-stone-900">{formatValue(item.numericValue)}</span>
                    <span className="ml-1.5 text-stone-400">({pct}%)</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
