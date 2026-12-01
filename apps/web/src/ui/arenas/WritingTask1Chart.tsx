import { useState, type JSX } from 'react';
import type { ChartSeries, WritingChartSpec } from '../../game/classmateEngine.js';

interface WritingTask1ChartProps {
  readonly chartSpec: WritingChartSpec;
}

function renderMarker(
  marker: ChartSeries['marker'],
  cx: number,
  cy: number,
  color: string,
  active: boolean
): JSX.Element {
  const r = active ? 5.5 : 4;
  if (marker === 'diamond') {
    return (
      <polygon
        points={`${String(cx)},${String(cy - r - 1)} ${String(cx + r + 1)},${String(cy)} ${String(cx)},${String(cy + r + 1)} ${String(cx - r - 1)},${String(cy)}`}
        fill={color}
        stroke="#0f172a"
        strokeWidth="1.5"
      />
    );
  }
  if (marker === 'square') {
    return (
      <rect
        x={cx - r}
        y={cy - r}
        width={r * 2}
        height={r * 2}
        fill={color}
        stroke="#0f172a"
        strokeWidth="1.5"
      />
    );
  }
  return <circle cx={cx} cy={cy} r={r} fill={color} stroke="#0f172a" strokeWidth="1.5" />;
}

export function WritingTask1Chart({ chartSpec }: WritingTask1ChartProps): JSX.Element {
  const [selectedIdx, setSelectedIdx] = useState<number>(chartSpec.xLabels.length - 1);

  const width = 560;
  const height = 182;
  const padLeft = 42;
  const padRight = 22;
  const padTop = 14;
  const padBottom = 28;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const xCount = Math.max(2, chartSpec.xLabels.length);
  const toX = (idx: number): number => padLeft + (idx / (xCount - 1)) * plotW;
  const toY = (val: number): number => {
    const ratio = (val - chartSpec.yMin) / Math.max(1, chartSpec.yMax - chartSpec.yMin);
    return padTop + plotH - ratio * plotH;
  };

  const yTicks = [0, 10, 20, 30, 40, 50];
  const activeLabel = chartSpec.xLabels[selectedIdx] ?? chartSpec.xLabels[0] ?? '';

  return (
    <div
      data-testid="writing-task1-chart"
      className="rounded-xl border border-amber-500/35 bg-slate-950/95 p-2.5 space-y-1.5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="text-xs font-bold text-amber-300">{chartSpec.title}</div>
          <div className="text-[11px] text-slate-400">{chartSpec.subtitle}</div>
        </div>

        {/* Live Selected Year Telemetry */}
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1">
          <span className="font-bold text-white">{`${activeLabel}:`}</span>
          {chartSpec.series.map((s) => (
            <span key={s.id} style={{ color: s.color }} className="font-bold">
              {`${s.label.split(' ')[0] ?? s.label} ${String(s.values[selectedIdx] ?? 0)}${chartSpec.unit}`}
            </span>
          ))}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${String(width)} ${String(height)}`}
        className="w-full h-36 rounded-lg bg-slate-900/75 border border-slate-800"
        role="img"
        aria-label={chartSpec.title}
      >
        {/* Y-Axis Gridlines */}
        {yTicks.map((tick) => {
          const y = toY(tick);
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#1e293b"
                strokeWidth="1"
              />
              <text
                x={padLeft - 8}
                y={y + 3.5}
                textAnchor="end"
                fill="#94a3b8"
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
              >
                {`${String(tick)}${chartSpec.unit}`}
              </text>
            </g>
          );
        })}

        {/* Active Year Vertical Guide */}
        <line
          x1={toX(selectedIdx)}
          y1={padTop}
          x2={toX(selectedIdx)}
          y2={height - padBottom}
          stroke="#475569"
          strokeWidth="1.2"
          strokeDasharray="4 3"
        />

        {/* Series Polylines + Points */}
        {chartSpec.series.map((series) => {
          const pts = series.values
            .map((v, i) => `${String(toX(i))},${String(toY(v))}`)
            .join(' ');
          return (
            <g key={series.id}>
              <polyline
                fill="none"
                stroke={series.color}
                strokeWidth="2.5"
                strokeLinejoin="round"
                points={pts}
              />
              {series.values.map((v, i) => (
                <g key={String(i)}>
                  {renderMarker(series.marker, toX(i), toY(v), series.color, i === selectedIdx)}
                </g>
              ))}
            </g>
          );
        })}

        {/* X-Axis Labels + Interactive Hit Columns */}
        {chartSpec.xLabels.map((label, idx) => {
          const x = toX(idx);
          const isSelected = idx === selectedIdx;
          return (
            <g
              key={label}
              onClick={() => {
                setSelectedIdx(idx);
              }}
              onMouseEnter={() => {
                setSelectedIdx(idx);
              }}
              className="cursor-pointer"
            >
              <rect
                x={x - 24}
                y={padTop}
                width={48}
                height={plotH + 26}
                fill="transparent"
              />
              <text
                x={x}
                y={height - 12}
                textAnchor="middle"
                fill={isSelected ? '#fbbf24' : '#94a3b8'}
                fontSize="10.5"
                fontWeight={isSelected ? 'bold' : 'normal'}
                fontFamily="JetBrains Mono, monospace"
              >
                {label}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Series Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300">
        <div className="flex flex-wrap items-center gap-4">
          {chartSpec.series.map((s) => (
            <span key={s.id} className="inline-flex items-center gap-1.5 font-semibold">
              <span
                className="inline-block w-2.5 h-2.5 rounded-sm"
                style={{ backgroundColor: s.color }}
              />
              <span>{`${s.label} (${s.marker})`}</span>
            </span>
          ))}
        </div>
        <span className="text-[10.5px] text-slate-400">
          Di chuột hoặc nhấn vào từng năm trên biểu đồ để đọc số liệu chi tiết
        </span>
      </div>
    </div>
  );
}
