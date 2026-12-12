import React from 'react';
import {
  getMaterial,
  getPlacement,
  type ExperimentRecord,
} from '../data/physics';

export type ChartType = 'bar' | 'line';
export type ChartMetric = 'dehydrationRate' | 'waterRemoved';

interface ExperimentChartProps {
  records: ExperimentRecord[];
  chartType: ChartType;
  metric: ChartMetric;
  compact?: boolean;
}

export const ExperimentChart: React.FC<ExperimentChartProps> = ({
  records,
  chartType,
  metric,
  compact = false,
}) => {
  if (records.length === 0) {
    return (
      <div className="flex h-44 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-4 text-center text-sm text-slate-500">
        <p className="font-semibold text-slate-600">尚無可繪製的實驗數據</p>
        <p className="mt-1 text-xs">請先在「模擬實驗室」完成至少 1 次脫水實驗，圖表將會自動產生！</p>
      </div>
    );
  }

  const width = 680;
  const height = compact ? 215 : 270;
  const padL = 56;
  const padR = 26;
  const padT = 26;
  const padB = 56;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const isRate = metric === 'dehydrationRate';
  const values = records.map((r) => (isRate ? r.dehydrationRate : r.waterRemoved));
  const rawMax = Math.max(...values, isRate ? 100 : 10);
  const yMax = isRate ? 100 : Math.ceil(rawMax / 5) * 5;
  const ticks = 5;

  const stepX = plotW / Math.max(records.length, 1);

  const getBarColor = (rec: ExperimentRecord) => {
    if (rec.stabilityLevel === 'severe') return '#ef4444';
    if (rec.stabilityLevel === 'moderate') return '#f59e0b';
    if (rec.stabilityLevel === 'mild') return '#0284c7';
    return '#10b981';
  };

  // Detect which variables actually changed across the displayed records so X labels are super informative
  const uniqueRpms = new Set(records.map((r) => r.params.rpm)).size;
  const uniqueDurs = new Set(records.map((r) => r.params.duration)).size;
  const uniqueMats = new Set(records.map((r) => r.params.materialId)).size;
  const uniquePlaces = new Set(records.map((r) => r.params.placementId)).size;

  const formatSubLabel = (r: ExperimentRecord) => {
    const parts: string[] = [];
    if (uniqueMats > 1) parts.push(getMaterial(r.params.materialId).shortName);
    if (uniquePlaces > 1) parts.push(getPlacement(r.params.placementId).shortName);
    if (uniqueRpms > 1) parts.push(`轉速${r.params.rpm}`);
    if (uniqueDurs > 1) parts.push(`${r.params.duration}秒`);
    if (parts.length === 0) {
      return `轉速${r.params.rpm}/${r.params.duration}秒`;
    }
    return parts.slice(0, 2).join('・');
  };

  const lineCoords = records.map((r, i) => {
    const val = isRate ? r.dehydrationRate : r.waterRemoved;
    const cx = padL + stepX * i + stepX / 2;
    const cy = padT + plotH - (val / yMax) * plotH;
    return { cx, cy, val, r };
  });

  const linePath = lineCoords
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.cx.toFixed(1)} ${pt.cy.toFixed(1)}`)
    .join(' ');

  const areaPath =
    lineCoords.length > 0
      ? `${linePath} L ${lineCoords[lineCoords.length - 1].cx.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${lineCoords[0].cx.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
      : '';

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full select-none"
        role="img"
        aria-label="脫水實驗統計圖表"
      >
        {/* Background */}
        <rect x="0" y="0" width={width} height={height} fill="#ffffff" rx="8" />

        {/* Y-Axis Title */}
        <text
          x="14"
          y={padT + plotH / 2}
          transform={`rotate(-90 14 ${padT + plotH / 2})`}
          textAnchor="middle"
          fontSize="11"
          fontWeight="700"
          fill="#334155"
        >
          {isRate ? '脫水率 (%)' : '甩出水量 (g)'}
        </text>

        {/* Horizontal Gridlines & Y Ticks */}
        {Array.from({ length: ticks + 1 }).map((_, idx) => {
          const val = (yMax / ticks) * idx;
          const y = padT + plotH - (val / yMax) * plotH;
          return (
            <g key={idx}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                stroke={idx === 0 ? '#64748b' : '#e2e8f0'}
                strokeWidth={idx === 0 ? 1.5 : 1}
                strokeDasharray={idx === 0 ? undefined : '4 3'}
              />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="10.5"
                fill="#475569"
                fontFamily="monospace"
              >
                {isRate ? `${Math.round(val)}%` : `${val.toFixed(0)}g`}
              </text>
            </g>
          );
        })}

        {/* Y Axis line */}
        <line
          x1={padL}
          y1={padT}
          x2={padL}
          y2={padT + plotH}
          stroke="#64748b"
          strokeWidth="1.5"
        />

        {/* Bar Chart Rendering */}
        {chartType === 'bar' &&
          records.map((r, i) => {
            const val = isRate ? r.dehydrationRate : r.waterRemoved;
            const barW = Math.min(54, stepX * 0.56);
            const barH = (val / yMax) * plotH;
            const x = padL + stepX * i + (stepX - barW) / 2;
            const y = padT + plotH - barH;
            const color = getBarColor(r);

            return (
              <g key={r.id}>
                <rect
                  x={x}
                  y={y}
                  width={barW}
                  height={Math.max(2, barH)}
                  rx="5"
                  fill={color}
                  fillOpacity="0.88"
                />
                <text
                  x={x + barW / 2}
                  y={y - 6}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="700"
                  fill="#0f172a"
                >
                  {isRate ? `${val.toFixed(1)}%` : `${val.toFixed(1)}g`}
                </text>
              </g>
            );
          })}

        {/* Line Chart Rendering */}
        {chartType === 'line' && (
          <g>
            {lineCoords.length > 1 && (
              <>
                <path d={areaPath} fill="#0284c7" fillOpacity="0.1" />
                <path
                  d={linePath}
                  fill="none"
                  stroke="#0284c7"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </>
            )}
            {lineCoords.map(({ cx, cy, val, r }) => (
              <g key={r.id}>
                <circle
                  cx={cx}
                  cy={cy}
                  r="6"
                  fill={getBarColor(r)}
                  stroke="#ffffff"
                  strokeWidth="2.2"
                />
                <text
                  x={cx}
                  y={cy - 11}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="700"
                  fill="#0f172a"
                >
                  {isRate ? `${val.toFixed(1)}%` : `${val.toFixed(1)}g`}
                </text>
              </g>
            ))}
          </g>
        )}

        {/* X-Axis Labels */}
        {records.map((r, i) => {
          const cx = padL + stepX * i + stepX / 2;
          return (
            <g key={`x-${r.id}`}>
              <text
                x={cx}
                y={padT + plotH + 17}
                textAnchor="middle"
                fontSize="11"
                fontWeight="700"
                fill="#1e293b"
              >
                實驗 #{r.trialNumber}
              </text>
              <text
                x={cx}
                y={padT + plotH + 32}
                textAnchor="middle"
                fontSize="9.5"
                fill="#64748b"
              >
                {formatSubLabel(r)}
              </text>
            </g>
          );
        })}

        {/* Legend for Stability Color Coding */}
        <g transform={`translate(${width - 285}, 12)`}>
          <circle cx="0" cy="0" r="4" fill="#10b981" />
          <text x="8" y="3.5" fontSize="9.5" fill="#475569">
            平穩
          </text>
          <circle cx="48" cy="0" r="4" fill="#0284c7" />
          <text x="56" y="3.5" fontSize="9.5" fill="#475569">
            輕微震動
          </text>
          <circle cx="118" cy="0" r="4" fill="#f59e0b" />
          <text x="126" y="3.5" fontSize="9.5" fill="#475569">
            明顯晃動
          </text>
          <circle cx="188" cy="0" r="4" fill="#ef4444" />
          <text x="196" y="3.5" fontSize="9.5" fill="#475569">
            劇烈震動
          </text>
        </g>
      </svg>
    </div>
  );
};
