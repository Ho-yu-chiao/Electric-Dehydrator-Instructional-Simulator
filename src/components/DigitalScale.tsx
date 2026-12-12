import React, { useMemo } from 'react';
import { Activity, Droplets, Gauge, Scale, Timer } from 'lucide-react';
import {
  generateTimeSeries,
  type SimulationFrame,
  type SimulationParams,
} from '../data/physics';

interface DigitalScaleProps {
  params: SimulationParams;
  frame: SimulationFrame;
  isRunning: boolean;
  isFinished: boolean;
}

export const DigitalScale: React.FC<DigitalScaleProps> = ({
  params,
  frame,
  isRunning,
  isFinished,
}) => {
  const curvePoints = useMemo(() => generateTimeSeries(params, 30), [params]);

  const progressPct =
    params.duration > 0 ? Math.min(100, (frame.elapsed / params.duration) * 100) : 0;

  // Mini SVG sparkline for live dehydration curve
  const maxWater = Math.max(1, frame.initialWater);
  const svgW = 280;
  const svgH = 74;
  const padL = 26;
  const padR = 10;
  const padT = 8;
  const padB = 18;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const fullPath = curvePoints
    .map((pt, i) => {
      const x = padL + (pt.t / params.duration) * plotW;
      const y = padT + plotH - (pt.waterRemoved / maxWater) * plotH;
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  const activePoints = curvePoints.filter((pt) => pt.t <= frame.elapsed + 0.01);
  const activePath = activePoints
    .map((pt, i) => {
      const x = padL + (pt.t / params.duration) * plotW;
      const y = padT + plotH - (pt.waterRemoved / maxWater) * plotH;
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  const curX = padL + (frame.elapsed / params.duration) * plotW;
  const curY = padT + plotH - (frame.waterRemoved / maxWater) * plotH;

  const stabilityStyles = {
    stable: {
      badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      bar: 'bg-emerald-500',
    },
    mild: {
      badge: 'bg-sky-100 text-sky-800 border-sky-200',
      bar: 'bg-sky-500',
    },
    moderate: {
      badge: 'bg-amber-100 text-amber-800 border-amber-200',
      bar: 'bg-amber-500',
    },
    severe: {
      badge: 'bg-red-100 text-red-800 border-red-200',
      bar: 'bg-red-500',
    },
  }[frame.stabilityLevel];

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
      {/* Electronic Scale Display */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm md:col-span-5">
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
            <Scale className="h-4 w-4 text-emerald-600" />
            <span>電子秤即時量測（單位：公克 g）</span>
          </div>
          <span className="flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
            <Timer className="h-3 w-3" />
            {frame.elapsed.toFixed(1)} / {params.duration} 秒
          </span>
        </div>

        {/* LCD Screen */}
        <div className="rounded-xl border-2 border-slate-700 bg-slate-900 px-3.5 py-2.5 text-emerald-300 shadow-inner">
          <div className="flex items-end justify-between">
            <div>
              <div className="text-[10px] font-medium tracking-wider text-emerald-400/80 uppercase">
                {isFinished ? '脫水後重量' : isRunning ? '即時重量' : '脫水前重量'}
              </div>
              <div className="font-mono text-3xl font-black tracking-tight text-emerald-300">
                {frame.currentWeight.toFixed(1)}
                <span className="ml-1 text-base font-bold text-emerald-400">g</span>
              </div>
            </div>
            <div className="text-right text-xs">
              <div className="text-slate-400">
                脫水前：<span className="font-mono font-bold text-white">{frame.initialWeight.toFixed(1)} g</span>
              </div>
              <div className="text-slate-400">
                乾重 / 含水：
                <span className="font-mono text-slate-200">
                  {frame.dryWeight.toFixed(1)} / {frame.initialWater.toFixed(1)} g
                </span>
              </div>
            </div>
          </div>

          {/* Time progress bar */}
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-700">
            <div
              className="h-full rounded-full bg-emerald-400 transition-all duration-100"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Key Metrics: Water Removed, Dehydration Rate, Stability */}
      <div className="grid grid-cols-3 gap-2.5 md:col-span-4">
        <div className="flex flex-col justify-between rounded-2xl border border-sky-200 bg-sky-50/70 p-3 shadow-sm">
          <div className="flex items-center gap-1 text-xs font-bold text-sky-800">
            <Droplets className="h-3.5 w-3.5" />
            <span>甩出水量</span>
          </div>
          <div className="my-1 font-mono text-2xl font-black text-sky-700">
            {frame.waterRemoved.toFixed(1)}
            <span className="ml-0.5 text-xs font-bold">g</span>
          </div>
          <div className="text-[10.5px] text-sky-700/80">
            脫水前 − 脫水後
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3 shadow-sm">
          <div className="flex items-center gap-1 text-xs font-bold text-emerald-800">
            <Gauge className="h-3.5 w-3.5" />
            <span>脫水率</span>
          </div>
          <div className="my-1 font-mono text-2xl font-black text-emerald-700">
            {frame.dehydrationRate.toFixed(1)}
            <span className="ml-0.5 text-xs font-bold">%</span>
          </div>
          <div className="text-[10.5px] text-emerald-700/80">
            減少水量 ÷ 原本水量
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
          <div className="flex items-center gap-1 text-xs font-bold text-slate-700">
            <Activity className="h-3.5 w-3.5 text-amber-500" />
            <span>機身穩定</span>
          </div>
          <div className="my-1">
            <span
              className={`inline-block rounded-md border px-1.5 py-0.5 text-xs font-bold ${stabilityStyles.badge}`}
            >
              {frame.stabilityLabel}
            </span>
          </div>
          <div>
            <div className="mb-1 flex justify-between text-[10px] text-slate-500">
              <span>震動指數</span>
              <span className="font-mono font-bold">{frame.vibrationIndex}</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full transition-all duration-200 ${stabilityStyles.bar}`}
                style={{ width: `${frame.vibrationIndex}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Live Dehydration Curve Sparkline */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm md:col-span-3">
        <div className="mb-1 flex items-center justify-between text-xs font-bold text-slate-600">
          <span>即時甩水曲線 (g)</span>
          <span className="font-mono text-[11px] font-semibold text-sky-600">
            離心力 {frame.centrifugalG} G
          </span>
        </div>
        <svg viewBox={`0 0 ${svgW} ${svgH}`} className="h-auto w-full">
          {/* Grid lines */}
          <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#cbd5e1" strokeWidth="1" />
          <line
            x1={padL}
            y1={padT + plotH}
            x2={svgW - padR}
            y2={padT + plotH}
            stroke="#cbd5e1"
            strokeWidth="1"
          />
          <text x={padL - 4} y={padT + 4} textAnchor="end" fontSize="9" fill="#64748b">
            {maxWater.toFixed(0)}g
          </text>
          <text x={padL - 4} y={padT + plotH} textAnchor="end" fontSize="9" fill="#64748b">
            0
          </text>
          <text x={svgW - padR} y={svgH - 3} textAnchor="end" fontSize="9" fill="#64748b">
            {params.duration}秒
          </text>
          <text x={padL} y={svgH - 3} textAnchor="start" fontSize="9" fill="#64748b">
            0秒
          </text>

          {/* Faint reference curve */}
          <path
            d={fullPath}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="2"
            strokeDasharray="3 3"
          />

          {/* Elapsed progress curve */}
          {activePath && (
            <path
              d={activePath}
              fill="none"
              stroke="#0284c7"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          )}

          {/* Current position dot */}
          <circle cx={curX} cy={curY} r="4" fill="#059669" stroke="#ffffff" strokeWidth="1.5" />
        </svg>
      </div>
    </div>
  );
};
