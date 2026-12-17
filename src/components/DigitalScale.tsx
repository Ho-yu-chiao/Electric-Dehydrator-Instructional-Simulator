import React from 'react';
import { Activity, Droplets, Gauge, Scale, Timer } from 'lucide-react';
import {
  type SimulationFrame,
  type SimulationParams,
} from '../data/physics';

interface DigitalScaleProps {
  params: SimulationParams;
  frame: SimulationFrame;
  isRunning: boolean;
  isFinished: boolean;
  hideWaterRemoved?: boolean;
}

export const DigitalScale: React.FC<DigitalScaleProps> = ({
  params,
  frame,
  isRunning,
  isFinished,
  hideWaterRemoved = false,
}) => {
  const progressPct =
    params.duration > 0 ? Math.min(100, (frame.elapsed / params.duration) * 100) : 0;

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
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm md:col-span-6">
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
                乾重：
                <span className="font-mono text-slate-200">
                  {frame.dryWeight.toFixed(1)}g
                </span>{' '}
                原含水量：
                <span className="font-mono text-slate-200">
                  {frame.initialWater.toFixed(1)}g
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
      <div className="grid grid-cols-3 gap-2.5 md:col-span-6">
        <div className="flex flex-col justify-between rounded-2xl border border-sky-200 bg-sky-50/70 p-3 shadow-sm">
          <div className="flex items-center gap-1 text-xs font-bold text-sky-800">
            <Droplets className="h-3.5 w-3.5" />
            <span>甩出水量</span>
          </div>
          {hideWaterRemoved ? (
            <>
              <div className="my-1 font-mono text-2xl font-black text-sky-700/70">
                ？<span className="ml-0.5 text-xs font-bold">g</span>
              </div>
              <div className="text-[10.5px] font-semibold text-amber-700">
                請自行計算（脫前 − 脫後）
              </div>
            </>
          ) : (
            <>
              <div className="my-1 font-mono text-2xl font-black text-sky-700">
                {frame.waterRemoved.toFixed(1)}
                <span className="ml-0.5 text-xs font-bold">g</span>
              </div>
              <div className="text-[10.5px] text-sky-700/80">
                脫水前 − 脫水後
              </div>
            </>
          )}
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
    </div>
  );
};
