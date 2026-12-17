import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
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
  hideWaterRemoved?: boolean;
}

const MIN_SLOT_WIDTH = 108;

export const ExperimentChart: React.FC<ExperimentChartProps> = ({
  records,
  chartType,
  metric,
  compact = false,
  hideWaterRemoved = false,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [scrollState, setScrollState] = useState({
    left: 0,
    maxScroll: 0,
    containerW: 620,
  });

  const syncScrollState = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    setScrollState({
      left: el.scrollLeft,
      maxScroll,
      containerW: el.clientWidth || 620,
    });
  }, []);

  useEffect(() => {
    if (compact) return;
    syncScrollState();
    const raf = requestAnimationFrame(() => syncScrollState());
    const el = scrollRef.current;
    if (!el || typeof ResizeObserver === 'undefined') {
      return () => cancelAnimationFrame(raf);
    }
    const ro = new ResizeObserver(() => syncScrollState());
    ro.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [compact, records.length, syncScrollState]);

  if (records.length === 0) {
    return (
      <div className="flex h-44 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-4 text-center text-sm text-slate-500">
        <p className="font-semibold text-slate-600">尚無可繪製的實驗數據</p>
        <p className="mt-1 text-xs">
          請先在「模擬實驗室」完成至少 1 次脫水實驗，圖表將會自動產生！
        </p>
      </div>
    );
  }

  const isRate = metric === 'dehydrationRate';

  const getPointMetric = (r: ExperimentRecord): { val: number; label: string } => {
    if (isRate) {
      return { val: r.dehydrationRate, label: `${r.dehydrationRate.toFixed(1)}%` };
    }
    if (hideWaterRemoved) {
      const raw = (r.studentWaterRemoved ?? '').trim();
      const parsed = Number(raw);
      if (raw !== '' && Number.isFinite(parsed) && parsed >= 0) {
        return { val: parsed, label: `${parsed.toFixed(1)}g` };
      }
      return { val: 0, label: '？g' };
    }
    return { val: r.waterRemoved, label: `${r.waterRemoved.toFixed(1)}g` };
  };

  const values = records.map((r) => getPointMetric(r).val);
  const rawMax = Math.max(...values, isRate ? 100 : 10);
  const yMax = isRate ? 100 : Math.ceil(rawMax / 5) * 5;
  const ticks = 5;

  const getBarColor = (rec: ExperimentRecord) => {
    if (rec.stabilityLevel === 'severe') return '#ef4444';
    if (rec.stabilityLevel === 'moderate') return '#f59e0b';
    if (rec.stabilityLevel === 'mild') return '#0284c7';
    return '#10b981';
  };

  // Detect which variables actually changed across displayed records so X labels stay informative
  const uniqueRpms = new Set(records.map((r) => r.params.rpm)).size;
  const uniqueDurs = new Set(records.map((r) => r.params.duration)).size;
  const uniqueMats = new Set(records.map((r) => r.params.materialId)).size;
  const uniquePlaces = new Set(records.map((r) => r.params.placementId)).size;

  const formatSubLabel = (r: ExperimentRecord) => {
    const parts: string[] = [];
    if (uniqueMats > 1) parts.push(getMaterial(r.params.materialId).shortName);
    if (uniquePlaces > 1)
      parts.push(getPlacement(r.params.placementId).shortName);
    if (uniqueRpms > 1) parts.push(`轉速${r.params.rpm}`);
    if (uniqueDurs > 1) parts.push(`${r.params.duration}秒`);
    if (parts.length === 0) {
      return `轉速${r.params.rpm}/${r.params.duration}秒`;
    }
    return parts.slice(0, 2).join('・');
  };

  // =====================================================
  // COMPACT MODE (A4 Printable Worksheet — fits page cleanly)
  // =====================================================
  if (compact) {
    const width = 680;
    const isCrowded = records.length > 7;
    const height = isCrowded ? 235 : 215;
    const padL = 56;
    const padR = 22;
    const padT = 26;
    const padB = isCrowded ? 70 : 52;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;
    const stepX = plotW / Math.max(records.length, 1);

    const lineCoords = records.map((r, i) => {
      const { val, label } = getPointMetric(r);
      const cx = padL + stepX * i + stepX / 2;
      const cy = padT + plotH - (val / yMax) * plotH;
      return { cx, cy, val, label, r };
    });

    const linePath = lineCoords
      .map(
        (pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.cx.toFixed(1)} ${pt.cy.toFixed(1)}`
      )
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
          <rect x="0" y="0" width={width} height={height} fill="#ffffff" rx="8" />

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
                  fontSize="10"
                  fill="#475569"
                  fontFamily="monospace"
                >
                  {isRate ? `${Math.round(val)}%` : `${val.toFixed(0)}g`}
                </text>
              </g>
            );
          })}

          <line
            x1={padL}
            y1={padT}
            x2={padL}
            y2={padT + plotH}
            stroke="#64748b"
            strokeWidth="1.5"
          />

          {chartType === 'bar' &&
            records.map((r, i) => {
              const { val, label } = getPointMetric(r);
              const barW = Math.min(48, stepX * 0.56);
              const barH = (val / yMax) * plotH;
              const x = padL + stepX * i + (stepX - barW) / 2;
              const y = padT + plotH - barH;
              return (
                <g key={r.id}>
                  <rect
                    x={x}
                    y={y}
                    width={barW}
                    height={Math.max(2, barH)}
                    rx="4"
                    fill={getBarColor(r)}
                    fillOpacity="0.88"
                  />
                  <text
                    x={x + barW / 2}
                    y={y - 5}
                    textAnchor="middle"
                    fontSize={isCrowded ? '9' : '10.5'}
                    fontWeight="700"
                    fill="#0f172a"
                  >
                    {label}
                  </text>
                </g>
              );
            })}

          {chartType === 'line' && (
            <g>
              {lineCoords.length > 1 && (
                <>
                  <path d={areaPath} fill="#0284c7" fillOpacity="0.1" />
                  <path
                    d={linePath}
                    fill="none"
                    stroke="#0284c7"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </>
              )}
              {lineCoords.map(({ cx, cy, label, r }) => (
                <g key={r.id}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isCrowded ? '4.5' : '5.5'}
                    fill={getBarColor(r)}
                    stroke="#ffffff"
                    strokeWidth="2"
                  />
                  <text
                    x={cx}
                    y={cy - 9}
                    textAnchor="middle"
                    fontSize={isCrowded ? '9' : '10.5'}
                    fontWeight="700"
                    fill="#0f172a"
                  >
                    {label}
                  </text>
                </g>
              ))}
            </g>
          )}

          {records.map((r, i) => {
            const cx = padL + stepX * i + stepX / 2;
            const yBase = padT + plotH + 15;
            return (
              <g key={`x-${r.id}`}>
                <text
                  x={cx}
                  y={yBase}
                  textAnchor="middle"
                  fontSize={isCrowded ? '9.5' : '10.5'}
                  fontWeight="700"
                  fill="#1e293b"
                >
                  #{r.trialNumber}
                </text>
                <text
                  x={cx}
                  y={yBase + 14}
                  textAnchor={isCrowded ? 'end' : 'middle'}
                  transform={
                    isCrowded ? `rotate(-24 ${cx} ${yBase + 14})` : undefined
                  }
                  fontSize={isCrowded ? '8.5' : '9.5'}
                  fill="#64748b"
                >
                  {formatSubLabel(r)}
                </text>
              </g>
            );
          })}

          <g transform={`translate(${width - 275}, 12)`}>
            <circle cx="0" cy="0" r="3.8" fill="#10b981" />
            <text x="7" y="3.5" fontSize="9" fill="#475569">
              平穩
            </text>
            <circle cx="44" cy="0" r="3.8" fill="#0284c7" />
            <text x="51" y="3.5" fontSize="9" fill="#475569">
              輕微震動
            </text>
            <circle cx="110" cy="0" r="3.8" fill="#f59e0b" />
            <text x="117" y="3.5" fontSize="9" fill="#475569">
              明顯晃動
            </text>
            <circle cx="176" cy="0" r="3.8" fill="#ef4444" />
            <text x="183" y="3.5" fontSize="9" fill="#475569">
              劇烈震動
            </text>
          </g>
        </svg>
      </div>
    );
  }

  // =====================================================
  // INTERACTIVE MODE (Fixed Y-Axis + Horizontal Scroll + Left/Right Controls)
  // =====================================================
  const yAxisW = 60;
  const height = 264;
  const padT = 26;
  const padB = 56;
  const padR = 24;
  const plotH = height - padT - padB;

  const minNeededW = records.length * MIN_SLOT_WIDTH + padR;
  const plotSvgW = Math.max(scrollState.containerW, minNeededW);
  const plotAreaW = plotSvgW - padR;
  const stepX = plotAreaW / Math.max(records.length, 1);
  const isScrollable = scrollState.maxScroll > 2;

  const lineCoords = records.map((r, i) => {
    const { val, label } = getPointMetric(r);
    const cx = stepX * i + stepX / 2;
    const cy = padT + plotH - (val / yMax) * plotH;
    return { cx, cy, val, label, r };
  });

  const linePath = lineCoords
    .map(
      (pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.cx.toFixed(1)} ${pt.cy.toFixed(1)}`
    )
    .join(' ');

  const areaPath =
    lineCoords.length > 0
      ? `${linePath} L ${lineCoords[lineCoords.length - 1].cx.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${lineCoords[0].cx.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
      : '';

  const handleScrollBy = (delta: number) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({ left: delta, behavior: 'smooth' });
  };

  const handleSliderChange = (nextLeft: number) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollLeft = nextLeft;
    setScrollState((prev) => ({ ...prev, left: nextLeft }));
  };

  const canScrollLeft = scrollState.left > 2;
  const canScrollRight = scrollState.left < scrollState.maxScroll - 2;

  return (
    <div className="w-full space-y-2.5">
      {/* Top Legend & Scroll Controls Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-600">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            平穩
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-sky-600" />
            輕微震動
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
            明顯晃動
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
            劇烈震動
          </span>
        </div>

        {isScrollable && (
          <div className="no-print flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1">
            <button
              type="button"
              onClick={() => handleScrollBy(-MIN_SLOT_WIDTH * 3)}
              disabled={!canScrollLeft}
              className="inline-flex items-center gap-0.5 rounded-lg bg-white px-2 py-1 text-xs font-bold text-slate-700 shadow-2xs ring-1 ring-slate-200 transition hover:bg-emerald-50 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="往左瀏覽實驗數據"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              往左
            </button>

            <input
              type="range"
              min={0}
              max={Math.max(1, Math.round(scrollState.maxScroll))}
              value={Math.round(scrollState.left)}
              onChange={(e) => handleSliderChange(Number(e.target.value))}
              aria-label="左右捲動實驗數據圖表"
              className="h-1.5 w-24 cursor-pointer sm:w-36"
            />

            <button
              type="button"
              onClick={() => handleScrollBy(MIN_SLOT_WIDTH * 3)}
              disabled={!canScrollRight}
              className="inline-flex items-center gap-0.5 rounded-lg bg-white px-2 py-1 text-xs font-bold text-slate-700 shadow-2xs ring-1 ring-slate-200 transition hover:bg-emerald-50 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="往右瀏覽實驗數據"
            >
              往右
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Chart Container: Fixed Left Y-Axis + Horizontally Scrollable Plot */}
      <div className="flex w-full overflow-hidden rounded-xl border border-slate-200 bg-white">
        {/* Pinned Y-Axis SVG */}
        <svg
          width={yAxisW}
          height={height}
          viewBox={`0 0 ${yAxisW} ${height}`}
          className="shrink-0 bg-white select-none"
          aria-hidden="true"
        >
          <text
            x="14"
            y={padT + plotH / 2}
            transform={`rotate(-90 14 ${padT + plotH / 2})`}
            textAnchor="middle"
            fontSize="11.5"
            fontWeight="700"
            fill="#334155"
          >
            {isRate ? '脫水率 (%)' : '甩出水量 (g)'}
          </text>

          {Array.from({ length: ticks + 1 }).map((_, idx) => {
            const val = (yMax / ticks) * idx;
            const y = padT + plotH - (val / yMax) * plotH;
            return (
              <text
                key={idx}
                x={yAxisW - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="10.5"
                fill="#475569"
                fontFamily="monospace"
              >
                {isRate ? `${Math.round(val)}%` : `${val.toFixed(0)}g`}
              </text>
            );
          })}

          <line
            x1={yAxisW - 1}
            y1={padT}
            x2={yAxisW - 1}
            y2={padT + plotH}
            stroke="#64748b"
            strokeWidth="1.5"
          />
        </svg>

        {/* Scrollable Plot Area */}
        <div
          ref={scrollRef}
          onScroll={syncScrollState}
          className="min-w-0 flex-1 overflow-x-auto"
        >
          <svg
            width={plotSvgW}
            height={height}
            viewBox={`0 0 ${plotSvgW} ${height}`}
            className="block select-none"
            role="img"
            aria-label="脫水實驗統計圖表"
          >
            {/* Horizontal Gridlines */}
            {Array.from({ length: ticks + 1 }).map((_, idx) => {
              const val = (yMax / ticks) * idx;
              const y = padT + plotH - (val / yMax) * plotH;
              return (
                <line
                  key={idx}
                  x1={0}
                  y1={y}
                  x2={plotAreaW}
                  y2={y}
                  stroke={idx === 0 ? '#64748b' : '#e2e8f0'}
                  strokeWidth={idx === 0 ? 1.5 : 1}
                  strokeDasharray={idx === 0 ? undefined : '4 3'}
                />
              );
            })}

            {/* Bar Chart */}
            {chartType === 'bar' &&
              records.map((r, i) => {
                const { val, label } = getPointMetric(r);
                const barW = Math.min(54, stepX * 0.52);
                const barH = (val / yMax) * plotH;
                const x = stepX * i + (stepX - barW) / 2;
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
                      {label}
                    </text>
                  </g>
                );
              })}

            {/* Line Chart */}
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
                {lineCoords.map(({ cx, cy, label, r }) => (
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
                      {label}
                    </text>
                  </g>
                ))}
              </g>
            )}

            {/* X-Axis Labels */}
            {records.map((r, i) => {
              const cx = stepX * i + stepX / 2;
              return (
                <g key={`x-${r.id}`}>
                  <text
                    x={cx}
                    y={padT + plotH + 18}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="700"
                    fill="#1e293b"
                  >
                    實驗 #{r.trialNumber}
                  </text>
                  <text
                    x={cx}
                    y={padT + plotH + 34}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#64748b"
                  >
                    {formatSubLabel(r)}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {isScrollable && (
        <div className="no-print text-center text-[11px] text-slate-400">
          提示：目前共有 {records.length} 筆實驗數據，可點擊上方「◀ 往左 / 往右 ▶」、拖曳滑桿或直接左右滑動圖表瀏覽
        </div>
      )}
    </div>
  );
};
