import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  CheckSquare,
  Download,
  FileText,
  Printer,
  RotateCcw,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  getMaterial,
  getPlacement,
  type ExperimentRecord,
} from '../data/physics';
import {
  ExperimentChart,
  type ChartMetric,
  type ChartType,
} from './ExperimentChart';

export interface WorksheetFormState {
  grade: string;
  className: string;
  groupNo: string;
  studentName: string;
  dateStr: string;
  checkedVars: {
    rpm: boolean;
    duration: boolean;
    material: boolean;
    placement: boolean;
  };
  prediction: string;
  ruleFinding: string;
  balanceFinding: string;
  bestCondition: string;
}

interface WorksheetPrintViewProps {
  records: ExperimentRecord[];
  form: WorksheetFormState;
  onChangeForm: (next: WorksheetFormState) => void;
  onExportCsv: () => void;
  hideWaterRemoved: boolean;
  onToggleHideWaterRemoved: (val: boolean) => void;
  onUpdateStudentWaterRemoved: (id: string, value: string) => void;
}

export const WorksheetPrintView: React.FC<WorksheetPrintViewProps> = ({
  records,
  form,
  onChangeForm,
  onExportCsv,
  hideWaterRemoved,
  onToggleHideWaterRemoved,
  onUpdateStudentWaterRemoved,
}) => {
  const [includeData, setIncludeData] = useState(true);
  const [includeChart, setIncludeChart] = useState(true);
  const [showHighlightHint, setShowHighlightHint] = useState(true);
  const [chartType, setChartType] = useState<ChartType>('bar');
  const [metric, setMetric] = useState<ChartMetric>('dehydrationRate');

  const selectedRecords = useMemo(
    () => records.filter((r) => r.selected),
    [records]
  );

  // Determine which variables actually varied in the selected records
  const autoDetectedVars = useMemo(() => {
    if (selectedRecords.length < 2) return null;
    const rpms = new Set(selectedRecords.map((r) => r.params.rpm)).size > 1;
    const durs = new Set(selectedRecords.map((r) => r.params.duration)).size > 1;
    const mats = new Set(selectedRecords.map((r) => r.params.materialId)).size > 1;
    const places = new Set(selectedRecords.map((r) => r.params.placementId)).size > 1;
    return { rpm: rpms, duration: durs, material: mats, placement: places };
  }, [selectedRecords]);

  // Best trial summary
  const bestTrial = useMemo(() => {
    if (selectedRecords.length === 0) return null;
    return [...selectedRecords].sort(
      (a, b) => b.dehydrationRate - a.dehydrationRate
    )[0];
  }, [selectedRecords]);

  const handleApplyAutoVars = () => {
    if (!autoDetectedVars) return;
    onChangeForm({
      ...form,
      checkedVars: { ...autoDetectedVars },
    });
  };

  const handleClearAnswers = () => {
    onChangeForm({
      ...form,
      prediction: '',
      ruleFinding: '',
      balanceFinding: '',
      bestCondition: '',
    });
  };

  const displayRows = includeData ? selectedRecords : [];
  const blankRowCount = Math.max(0, 5 - displayRows.length);

  return (
    <div className="space-y-4">
      {/* Screen-only Print & Configuration Toolbar */}
      <div className="no-print rounded-2xl border border-emerald-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-800">
              <FileText className="h-5 w-5 text-emerald-600" />
              活動三學習單產出與列印中心
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              可直接於下方學習單輸入姓名與心得後印出，或留空列印成紙本手寫繳交（支援 A4 滿版列印 / 另存 PDF）。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onExportCsv}
              disabled={selectedRecords.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              匯出 CSV 數據
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.98]"
            >
              <Printer className="h-4 w-4" />
              列印學習單 / 另存 PDF
            </button>
          </div>
        </div>

        {/* Customization Toggles */}
        <div className="mt-3.5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-100 pt-3 text-xs font-medium text-slate-700">
          <label className="inline-flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={includeData}
              onChange={(e) => setIncludeData(e.target.checked)}
              className="h-4 w-4 rounded accent-emerald-600"
            />
            帶入已勾選的 {selectedRecords.length} 筆實驗數據
          </label>

          <label className="inline-flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={includeChart}
              onChange={(e) => setIncludeChart(e.target.checked)}
              className="h-4 w-4 rounded accent-emerald-600"
            />
            內嵌統計圖表（不勾選則改印空白方格紙）
          </label>

          <label
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 transition ${
              hideWaterRemoved
                ? 'bg-amber-100 font-bold text-amber-900 ring-1 ring-amber-300'
                : ''
            }`}
          >
            <input
              type="checkbox"
              checked={hideWaterRemoved}
              onChange={(e) => onToggleHideWaterRemoved(e.target.checked)}
              className="h-4 w-4 rounded accent-amber-600"
            />
            教師選項：留白「甩出水量」讓學生自己填
          </label>

          <label className="inline-flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={showHighlightHint}
              onChange={(e) => setShowHighlightHint(e.target.checked)}
              className="h-4 w-4 rounded accent-emerald-600"
            />
            顯示最佳實驗提示框
          </label>

          {includeChart && (
            <div className="flex items-center gap-1.5 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setChartType('bar')}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold ${
                  chartType === 'bar'
                    ? 'bg-white text-emerald-700 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                <BarChart3 className="h-3.5 w-3.5" />
                長條圖
              </button>
              <button
                type="button"
                onClick={() => setChartType('line')}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold ${
                  chartType === 'line'
                    ? 'bg-white text-emerald-700 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                <TrendingUp className="h-3.5 w-3.5" />
                折線圖
              </button>
              <span className="mx-0.5 text-slate-300">|</span>
              <button
                type="button"
                onClick={() => setMetric('dehydrationRate')}
                className={`rounded-md px-2 py-1 text-xs font-semibold ${
                  metric === 'dehydrationRate'
                    ? 'bg-white text-sky-700 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                脫水率%
              </button>
              <button
                type="button"
                onClick={() => setMetric('waterRemoved')}
                className={`rounded-md px-2 py-1 text-xs font-semibold ${
                  metric === 'waterRemoved'
                    ? 'bg-white text-sky-700 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                甩出水量g
              </button>
            </div>
          )}

          <div className="ml-auto flex items-center gap-2">
            {autoDetectedVars && (
              <button
                type="button"
                onClick={handleApplyAutoVars}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
              >
                <Sparkles className="h-3.5 w-3.5" />
                自動勾選本次測試變因
              </button>
            )}
            <button
              type="button"
              onClick={handleClearAnswers}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-200"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              清空作答內容
            </button>
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* A4 PRINTABLE WORKSHEET (Styled to match Lesson Plan Pages 12-13)  */}
      {/* ================================================================= */}
      <div className="worksheet-sheet mx-auto max-w-[210mm] rounded-2xl border border-slate-200 bg-white px-7 py-6 text-slate-800 shadow-md">
        {/* Header Row matching Lesson Plan Worksheets */}
        <div className="flex items-center justify-between">
          <span className="inline-block rounded-md bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
            自然與科技跨領域課程・活動三學習單
          </span>
          <span className="text-xs font-medium text-slate-500">國小高年級適用</span>
        </div>

        <h1 className="mt-2.5 text-2xl font-black tracking-tight text-slate-900">
          電動脫水機模擬器與變因控制探究學習單
        </h1>

        {/* Student Info Bar */}
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-slate-200 bg-slate-50/80 px-4 py-2.5 text-sm">
          <div className="flex items-center gap-1">
            <span className="font-semibold text-slate-700">班級：</span>
            <input
              type="text"
              value={form.grade}
              onChange={(e) => onChangeForm({ ...form, grade: e.target.value })}
              placeholder="六"
              className="w-8 border-b border-slate-400 bg-transparent text-center font-semibold focus:border-emerald-600 focus:outline-none"
            />
            <span>年</span>
            <input
              type="text"
              value={form.className}
              onChange={(e) => onChangeForm({ ...form, className: e.target.value })}
              placeholder="  "
              className="w-8 border-b border-slate-400 bg-transparent text-center font-semibold focus:border-emerald-600 focus:outline-none"
            />
            <span>班</span>
          </div>

          <div className="flex items-center gap-1">
            <span className="font-semibold text-slate-700">第</span>
            <input
              type="text"
              value={form.groupNo}
              onChange={(e) => onChangeForm({ ...form, groupNo: e.target.value })}
              placeholder="  "
              className="w-8 border-b border-slate-400 bg-transparent text-center font-semibold focus:border-emerald-600 focus:outline-none"
            />
            <span className="font-semibold text-slate-700">組</span>
          </div>

          <div className="flex flex-1 items-center gap-1 min-w-[140px]">
            <span className="font-semibold text-slate-700">姓名：</span>
            <input
              type="text"
              value={form.studentName}
              onChange={(e) => onChangeForm({ ...form, studentName: e.target.value })}
              placeholder="請輸入或印出後填寫"
              className="w-full border-b border-slate-400 bg-transparent px-1 font-semibold focus:border-emerald-600 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1">
            <span className="font-semibold text-slate-700">日期：</span>
            <input
              type="text"
              value={form.dateStr}
              onChange={(e) => onChangeForm({ ...form, dateStr: e.target.value })}
              className="w-24 border-b border-slate-400 bg-transparent text-center text-xs font-semibold focus:border-emerald-600 focus:outline-none"
            />
          </div>
        </div>

        {/* Green Accent Divider */}
        <div className="my-3 h-0.5 w-full bg-emerald-600" />

        {/* Section 1: Inquiry Variable & Prediction */}
        <section className="avoid-break mb-4">
          <h2 className="mb-2 flex items-center gap-2 text-sm font-black text-emerald-800">
            <span className="inline-block h-4 w-1 rounded-full bg-emerald-600" />
            一、實驗探究主題與預測（一次只改變一個變因！）
          </h2>
          <div className="rounded-xl border border-slate-200 p-3 text-xs">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <span className="font-bold text-slate-700">
                1. 本次我想探究改變哪個變因（操縱變因，可勾選）：
              </span>
              {(
                [
                  ['rpm', '轉速 (RPM)'],
                  ['duration', '脫水時間 (秒)'],
                  ['material', '脫水物材質'],
                  ['placement', '擺放方式（揉成一坨／平放／摺好／均勻貼壁）'],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="inline-flex cursor-pointer items-center gap-1 font-medium text-slate-700"
                >
                  <input
                    type="checkbox"
                    checked={form.checkedVars[key]}
                    onChange={(e) =>
                      onChangeForm({
                        ...form,
                        checkedVars: {
                          ...form.checkedVars,
                          [key]: e.target.checked,
                        },
                      })
                    }
                    className="h-3.5 w-3.5 rounded accent-emerald-600"
                  />
                  {label}
                </label>
              ))}
            </div>

            <div className="mt-2.5">
              <div className="font-bold text-slate-700">
                2. 實驗前預測：當我改變這個變因時，我猜測「甩出水量」和「機身震動」會發生什麼變化？
              </div>
              <textarea
                rows={2}
                value={form.prediction}
                onChange={(e) =>
                  onChangeForm({ ...form, prediction: e.target.value })
                }
                placeholder="（可在此輸入預測，或留空印出後以鉛筆手寫）"
                className="no-print mt-1.5 w-full resize-none rounded-lg border border-dashed border-slate-300 bg-slate-50/50 p-2 text-xs text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-none"
              />
              {/* Print rendering of prediction */}
              <div className="print-only hidden pt-1.5">
                {form.prediction.trim() ? (
                  <p className="min-h-[34px] whitespace-pre-wrap rounded border border-slate-200 px-2.5 py-1.5 text-xs leading-relaxed text-slate-800">
                    {form.prediction}
                  </p>
                ) : (
                  <div className="space-y-4 pt-3">
                    <div className="border-b border-dashed border-slate-400" />
                    <div className="border-b border-dashed border-slate-400" />
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Experiment Data Table */}
        <section className="avoid-break mb-4">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-black text-emerald-800">
              <span className="inline-block h-4 w-1 rounded-full bg-emerald-600" />
              二、模擬實驗數據紀錄表
            </h2>
            <span className="text-[11px] text-slate-500">
              公式提醒：甩出水量 ＝ 脫水前重量 − 脫水後重量
            </span>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-300">
            <table className="w-full border-collapse text-center text-[11px]">
              <thead>
                <tr className="bg-emerald-50 text-emerald-950">
                  <th className="border-b border-r border-slate-300 px-1.5 py-1.5 font-bold">
                    編號
                  </th>
                  <th className="border-b border-r border-slate-300 px-1.5 py-1.5 font-bold">
                    脫水物材質
                  </th>
                  <th className="border-b border-r border-slate-300 px-1.5 py-1.5 font-bold">
                    擺放方式
                  </th>
                  <th className="border-b border-r border-slate-300 px-1.5 py-1.5 font-bold">
                    轉速
                    <br />
                    (RPM)
                  </th>
                  <th className="border-b border-r border-slate-300 px-1.5 py-1.5 font-bold">
                    時間
                    <br />
                    (秒)
                  </th>
                  <th className="border-b border-r border-slate-300 px-1.5 py-1.5 font-bold">
                    脫水前
                    <br />
                    (g)
                  </th>
                  <th className="border-b border-r border-slate-300 px-1.5 py-1.5 font-bold">
                    脫水後
                    <br />
                    (g)
                  </th>
                  <th className="border-b border-r border-slate-300 px-1.5 py-1.5 font-bold text-sky-900">
                    甩出水量
                    <br />
                    (g)
                  </th>
                  <th className="border-b border-r border-slate-300 px-1.5 py-1.5 font-bold text-emerald-900">
                    脫水率
                    <br />
                    (%)
                  </th>
                  <th className="border-b border-slate-300 px-1.5 py-1.5 font-bold">
                    機身穩定度
                  </th>
                </tr>
              </thead>
              <tbody>
                {displayRows.map((rec) => (
                  <tr key={rec.id} className="odd:bg-white even:bg-slate-50/50">
                    <td className="border-b border-r border-slate-200 px-1.5 py-1.5 font-bold">
                      #{rec.trialNumber}
                    </td>
                    <td className="border-b border-r border-slate-200 px-1.5 py-1.5">
                      {getMaterial(rec.params.materialId).shortName}
                      <span className="text-[10px] text-slate-500">
                        （乾{getMaterial(rec.params.materialId).dryWeight}g）
                      </span>
                    </td>
                    <td className="border-b border-r border-slate-200 px-1.5 py-1.5">
                      {getPlacement(rec.params.placementId).shortName}
                    </td>
                    <td className="border-b border-r border-slate-200 px-1.5 py-1.5 font-mono">
                      {rec.params.rpm}
                    </td>
                    <td className="border-b border-r border-slate-200 px-1.5 py-1.5 font-mono">
                      {rec.params.duration}
                    </td>
                    <td className="border-b border-r border-slate-200 px-1.5 py-1.5 font-mono">
                      {rec.initialWeight.toFixed(1)}
                    </td>
                    <td className="border-b border-r border-slate-200 px-1.5 py-1.5 font-mono">
                      {rec.finalWeight.toFixed(1)}
                    </td>
                    <td className="border-b border-r border-slate-200 px-1.5 py-1.5 font-mono font-bold text-sky-800">
                      {hideWaterRemoved ? (
                        <>
                          <input
                            type="text"
                            inputMode="decimal"
                            value={rec.studentWaterRemoved ?? ''}
                            onChange={(e) =>
                              onUpdateStudentWaterRemoved(rec.id, e.target.value)
                            }
                            placeholder="自己填"
                            aria-label={`實驗 #${rec.trialNumber} 甩出水量`}
                            className="no-print w-14 rounded border border-dashed border-amber-400 bg-amber-50/60 px-1 py-0.5 text-center font-mono text-[11px] font-bold text-sky-900 placeholder:font-sans placeholder:font-normal placeholder:text-amber-600/80 focus:border-amber-600 focus:bg-white focus:outline-none"
                          />
                          <span className="print-only hidden">
                            {rec.studentWaterRemoved?.trim() || ''}
                          </span>
                        </>
                      ) : (
                        rec.waterRemoved.toFixed(1)
                      )}
                    </td>
                    <td className="border-b border-r border-slate-200 px-1.5 py-1.5 font-mono font-bold text-emerald-800">
                      {`${rec.dehydrationRate.toFixed(1)}%`}
                    </td>
                    <td className="border-b border-slate-200 px-1.5 py-1.5 font-medium">
                      {rec.stabilityLabel}
                    </td>
                  </tr>
                ))}

                {/* Blank rows for handwriting */}
                {Array.from({ length: blankRowCount }).map((_, i) => (
                  <tr key={`blank-${i}`} className="h-7 bg-white">
                    {Array.from({ length: 10 }).map((__, colIdx) => (
                      <td
                        key={colIdx}
                        className={`border-b border-slate-200 ${colIdx < 9 ? 'border-r' : ''}`}
                      />
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Section 3: Statistical Chart or Blank Graph Paper */}
        <section className="avoid-break mb-4">
          <div className="mb-1.5 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-black text-emerald-800">
              <span className="inline-block h-4 w-1 rounded-full bg-emerald-600" />
              三、實驗數據統計圖表（{includeChart && includeData && selectedRecords.length > 0 ? (chartType === 'bar' ? '長條圖' : '折線圖') : '方格紙繪圖區'}）
            </h2>
            {showHighlightHint && bestTrial && includeData && (
              <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[10.5px] font-bold text-amber-800 ring-1 ring-amber-200">
                ★ 最高脫水率：實驗 #{bestTrial.trialNumber}（
                {getMaterial(bestTrial.params.materialId).shortName}・
                {getPlacement(bestTrial.params.placementId).shortName}・
                {bestTrial.params.rpm} RPM・{bestTrial.params.duration}秒 →{' '}
                {bestTrial.dehydrationRate.toFixed(1)}%）
              </span>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 p-2">
            {includeChart && includeData && selectedRecords.length > 0 ? (
              <ExperimentChart
                records={selectedRecords}
                chartType={chartType}
                metric={metric}
                compact
                hideWaterRemoved={hideWaterRemoved}
              />
            ) : (
              /* Printable Graph Grid Template for Hand-Drawing Charts (Page 11 Pedagogy!) */
              <div className="p-2">
                <div className="mb-1 flex justify-between text-[10.5px] text-slate-500">
                  <span>縱軸（Y軸）：□ 甩出水量 (g)　□ 脫水率 (%)</span>
                  <span>橫軸（X軸）：實驗編號／變因條件</span>
                </div>
                <svg viewBox="0 0 640 165" className="h-auto w-full">
                  {Array.from({ length: 9 }).map((_, r) => (
                    <line
                      key={`h-${r}`}
                      x1="40"
                      y1={12 + r * 17}
                      x2="620"
                      y2={12 + r * 17}
                      stroke={r === 8 ? '#334155' : '#cbd5e1'}
                      strokeWidth={r === 8 ? 1.5 : 0.8}
                    />
                  ))}
                  {Array.from({ length: 16 }).map((_, c) => (
                    <line
                      key={`v-${c}`}
                      x1={40 + c * 38.6}
                      y1="12"
                      x2={40 + c * 38.6}
                      y2="148"
                      stroke={c === 0 ? '#334155' : '#cbd5e1'}
                      strokeWidth={c === 0 ? 1.5 : 0.8}
                    />
                  ))}
                  <text x="32" y="152" fontSize="10" fill="#475569" textAnchor="end">
                    0
                  </text>
                </svg>
              </div>
            )}
          </div>
        </section>

        {/* Section 4: Reflection & Scientific Conclusions */}
        <section className="avoid-break mb-3">
          <h2 className="mb-2 flex items-center gap-2 text-sm font-black text-emerald-800">
            <span className="inline-block h-4 w-1 rounded-full bg-emerald-600" />
            四、實驗結果歸納與科學發現
          </h2>

          <div className="space-y-2.5 rounded-xl border border-slate-200 p-3 text-xs">
            {/* Q1 */}
            <div>
              <div className="font-bold text-slate-800">
                1.【規律歸納】從實驗數據與圖表中，我發現「改變某個變因 → 結果如何改變」的規律是：
              </div>
              <textarea
                rows={2}
                value={form.ruleFinding}
                onChange={(e) =>
                  onChangeForm({ ...form, ruleFinding: e.target.value })
                }
                placeholder="例如：當轉速從 600 提高到 1800 RPM 時，離心力變強，甩出水量明顯增加..."
                className="no-print mt-1 w-full resize-none rounded-lg border border-dashed border-slate-300 bg-slate-50/50 p-2 text-xs focus:border-emerald-500 focus:bg-white focus:outline-none"
              />
              <div className="print-only hidden pt-1">
                {form.ruleFinding.trim() ? (
                  <p className="min-h-[30px] whitespace-pre-wrap rounded border border-slate-200 px-2 py-1 text-xs leading-relaxed">
                    {form.ruleFinding}
                  </p>
                ) : (
                  <div className="space-y-4 pt-3">
                    <div className="border-b border-dashed border-slate-400" />
                    <div className="border-b border-dashed border-slate-400" />
                  </div>
                )}
              </div>
            </div>

            {/* Q2 */}
            <div>
              <div className="font-bold text-slate-800">
                2.【重心與擺放方式】比較「揉成一坨」、「平放單側」、「摺好再放」與「均勻攤平貼壁」，哪一種機體最穩、脫水效率最好？為什麼？
              </div>
              <textarea
                rows={2}
                value={form.balanceFinding}
                onChange={(e) =>
                  onChangeForm({ ...form, balanceFinding: e.target.value })
                }
                placeholder="例如：揉成一坨會讓重心偏在同一邊造成劇烈震動，水分也悶在裡面；均勻貼壁重心最穩..."
                className="no-print mt-1 w-full resize-none rounded-lg border border-dashed border-slate-300 bg-slate-50/50 p-2 text-xs focus:border-emerald-500 focus:bg-white focus:outline-none"
              />
              <div className="print-only hidden pt-1">
                {form.balanceFinding.trim() ? (
                  <p className="min-h-[30px] whitespace-pre-wrap rounded border border-slate-200 px-2 py-1 text-xs leading-relaxed">
                    {form.balanceFinding}
                  </p>
                ) : (
                  <div className="space-y-4 pt-3">
                    <div className="border-b border-dashed border-slate-400" />
                    <div className="border-b border-dashed border-slate-400" />
                  </div>
                )}
              </div>
            </div>

            {/* Q3 */}
            <div>
              <div className="font-bold text-slate-800">
                3.【最佳脫水條件與改良想法】綜合考量「脫得乾、機身穩、不浪費時間與電力」，你建議的最佳脫水條件或改良方式是什麼？
              </div>
              <textarea
                rows={2}
                value={form.bestCondition}
                onChange={(e) =>
                  onChangeForm({ ...form, bestCondition: e.target.value })
                }
                placeholder="例如：先把衣物均勻鋪平貼在內壁，使用中高轉速脫水約 25~30 秒..."
                className="no-print mt-1 w-full resize-none rounded-lg border border-dashed border-slate-300 bg-slate-50/50 p-2 text-xs focus:border-emerald-500 focus:bg-white focus:outline-none"
              />
              <div className="print-only hidden pt-1">
                {form.bestCondition.trim() ? (
                  <p className="min-h-[30px] whitespace-pre-wrap rounded border border-slate-200 px-2 py-1 text-xs leading-relaxed">
                    {form.bestCondition}
                  </p>
                ) : (
                  <div className="space-y-4 pt-3">
                    <div className="border-b border-dashed border-slate-400" />
                    <div className="border-b border-dashed border-slate-400" />
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Self-Check & Footer matching Lesson Plan */}
        <div className="avoid-break mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-2.5 text-[11px] text-slate-500">
          <div className="flex items-center gap-3">
            <span>電動脫水機跨領域教案・活動三學習單</span>
            <span className="inline-flex items-center gap-1 text-emerald-700">
              <CheckSquare className="h-3.5 w-3.5" />
              變因控制實驗紀錄
            </span>
          </div>
          <div className="font-semibold text-slate-600">
            教師評閱／簽章：______________________
          </div>
        </div>
      </div>
    </div>
  );
};
