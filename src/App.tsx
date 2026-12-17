import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Compass,
  Download,
  FastForward,
  FileSpreadsheet,
  FlaskConical,
  Info,
  Layers,
  Pause,
  PencilLine,
  Play,
  Printer,
  RotateCcw,
  Sliders,
  Sparkles,
  Tag,
  Trash2,
  TrendingUp,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import { DigitalScale } from './components/DigitalScale';
import {
  ExperimentChart,
  type ChartMetric,
  type ChartType,
} from './components/ExperimentChart';
import { SpinDryerVisualizer } from './components/SpinDryerVisualizer';
import { TeacherGuideModal } from './components/TeacherGuideModal';
import {
  WorksheetPrintView,
  type WorksheetFormState,
} from './components/WorksheetPrintView';
import {
  analyzeVariableControl,
  computeSimulationFrame,
  createExperimentRecord,
  createTeacherDemoRecords,
  getMaterial,
  getPlacement,
  MATERIALS,
  PLACEMENTS,
  type ClassroomMission,
  type ExperimentRecord,
  type SimulationParams,
} from './data/physics';
import { soundEngine } from './utils/sound';

type ActiveTab = 'lab' | 'data' | 'worksheet';

const STORAGE_RECORDS_KEY = 'spin-dryer-sim-records-v1';
const STORAGE_FORM_KEY = 'spin-dryer-sim-worksheet-v1';
const STORAGE_HIDE_WATER_KEY = 'spin-dryer-sim-hide-water-v1';

function getTodayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;
}

const DEFAULT_WORKSHEET_FORM: WorksheetFormState = {
  grade: '六',
  className: '',
  groupNo: '',
  studentName: '',
  dateStr: getTodayStr(),
  checkedVars: {
    rpm: true,
    duration: false,
    material: false,
    placement: false,
  },
  prediction: '',
  ruleFinding: '',
  balanceFinding: '',
  bestCondition: '',
};

const DEFAULT_PARAMS: SimulationParams = {
  materialId: 'wet_wipe',
  placementId: 'even_wall',
  rpm: 1200,
  duration: 20,
};

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('lab');
  const [params, setParams] = useState<SimulationParams>(DEFAULT_PARAMS);
  const [elapsed, setElapsed] = useState<number>(0);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [isFinished, setIsFinished] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(2);
  const [showAnnotations, setShowAnnotations] = useState<boolean>(true);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [guideOpen, setGuideOpen] = useState<boolean>(false);
  const [activeMission, setActiveMission] = useState<ClassroomMission | null>(null);
  const [hideWaterRemoved, setHideWaterRemoved] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_HIDE_WATER_KEY) === 'true';
    } catch {
      return false;
    }
  });

  // Chart state on Data tab
  const [chartType, setChartType] = useState<ChartType>('bar');
  const [chartMetric, setChartMetric] = useState<ChartMetric>('dehydrationRate');

  // Persisted experiment records
  const [records, setRecords] = useState<ExperimentRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_RECORDS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  // Persisted worksheet form
  const [worksheetForm, setWorksheetForm] = useState<WorksheetFormState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_FORM_KEY);
      if (saved) {
        return { ...DEFAULT_WORKSHEET_FORM, ...JSON.parse(saved) };
      }
    } catch {
      // ignore
    }
    return DEFAULT_WORKSHEET_FORM;
  });

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_RECORDS_KEY, JSON.stringify(records));
    } catch {
      // ignore
    }
  }, [records]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_FORM_KEY, JSON.stringify(worksheetForm));
    } catch {
      // ignore
    }
  }, [worksheetForm]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_HIDE_WATER_KEY, String(hideWaterRemoved));
    } catch {
      // ignore
    }
  }, [hideWaterRemoved]);

  const frame = useMemo(
    () => computeSimulationFrame(params, elapsed),
    [params, elapsed]
  );

  // Ref for stable access inside animation timer
  const paramsRef = useRef(params);
  paramsRef.current = params;
  const speedRef = useRef(playbackSpeed);
  speedRef.current = playbackSpeed;

  const appendRecord = useCallback((runParams: SimulationParams) => {
    setRecords((prev) => {
      const nextTrial =
        prev.length > 0 ? Math.max(...prev.map((r) => r.trialNumber)) + 1 : 1;
      const rec = createExperimentRecord(runParams, nextTrial);
      return [...prev, rec];
    });
  }, []);

  // Simulation timer loop
  useEffect(() => {
    if (!isRunning) {
      soundEngine.stopMotor();
      return;
    }

    const startFrame = computeSimulationFrame(paramsRef.current, elapsed);
    soundEngine.startMotor(paramsRef.current.rpm, startFrame.vibrationIndex);

    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dtSec = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;

      setElapsed((prev) => {
        const next = prev + dtSec * speedRef.current;
        if (next >= paramsRef.current.duration) {
          setIsRunning(false);
          setIsFinished(true);
          soundEngine.stopMotor();
          soundEngine.playCompleteChime();
          appendRecord(paramsRef.current);
          return paramsRef.current.duration;
        }
        return next;
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      soundEngine.stopMotor();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRunning, appendRecord]);

  // Update sound toggle
  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    soundEngine.setEnabled(next);
    if (next && isRunning) {
      soundEngine.startMotor(params.rpm, frame.vibrationIndex);
    }
  };

  // Parameter change handler (stops/resets idle run cleanly)
  const updateParams = (patch: Partial<SimulationParams>) => {
    if (isRunning) {
      setIsRunning(false);
      soundEngine.stopMotor();
    }
    setElapsed(0);
    setIsFinished(false);
    setParams((prev) => ({ ...prev, ...patch }));
  };

  const handleStartOrPause = () => {
    if (isRunning) {
      setIsRunning(false);
      return;
    }
    if (isFinished || elapsed >= params.duration) {
      setElapsed(0);
      setIsFinished(false);
    }
    setIsRunning(true);
  };

  const handleReset = () => {
    setIsRunning(false);
    setElapsed(0);
    setIsFinished(false);
    soundEngine.stopMotor();
  };

  const handleInstantRun = () => {
    setIsRunning(false);
    soundEngine.stopMotor();
    setElapsed(params.duration);
    setIsFinished(true);
    soundEngine.playCompleteChime();
    appendRecord(params);
  };

  const handleSelectMission = (mission: ClassroomMission) => {
    setActiveMission(mission);
    updateParams(mission.presetStart);
    setActiveTab('lab');
  };

  const handleLoadDemoData = () => {
    const demos = createTeacherDemoRecords();
    setRecords(demos);
  };

  const handleToggleSelectRecord = (id: string) => {
    setRecords((prev) =>
      prev.map((r) => (r.id === id ? { ...r, selected: !r.selected } : r))
    );
  };

  const handleUpdateStudentWaterRemoved = (id: string, value: string) => {
    setRecords((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, studentWaterRemoved: value } : r
      )
    );
  };

  const handleDeleteRecord = (id: string) => {
    setRecords((prev) => prev.filter((r) => r.id !== id));
  };

  const handleClearRecords = () => {
    if (records.length === 0) return;
    if (window.confirm('確定要清空所有實驗紀錄嗎？')) {
      setRecords([]);
    }
  };

  const handleExportCsv = () => {
    const selected = records.filter((r) => r.selected);
    const target = selected.length > 0 ? selected : records;
    if (target.length === 0) return;

    const header = [
      '實驗編號',
      '脫水物材質',
      '擺放方式',
      '轉速(RPM)',
      '時間(秒)',
      '脫水前重量(g)',
      '脫水後重量(g)',
      '甩出水量(g)',
      '脫水率(%)',
      '震動指數',
      '機身穩定度',
      '離心力(G)',
    ];
    const rows = target.map((r) => [
      `#${r.trialNumber}`,
      getMaterial(r.params.materialId).name,
      getPlacement(r.params.placementId).name,
      r.params.rpm,
      r.params.duration,
      r.initialWeight.toFixed(1),
      r.finalWeight.toFixed(1),
      hideWaterRemoved ? (r.studentWaterRemoved?.trim() ?? '') : r.waterRemoved.toFixed(1),
      `${r.dehydrationRate.toFixed(1)}%`,
      r.vibrationIndex,
      r.stabilityLabel,
      r.centrifugalG,
    ]);

    const csvContent =
      '\uFEFF' + [header, ...rows].map((row) => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `脫水機模擬實驗數據_${getTodayStr().replace(/\//g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Latest variable control analysis (compares last two records)
  const latestAnalysis = useMemo(() => {
    if (records.length < 2) return null;
    return analyzeVariableControl(
      records[records.length - 2],
      records[records.length - 1]
    );
  }, [records]);

  const selectedRecords = useMemo(
    () => records.filter((r) => r.selected),
    [records]
  );

  // Pair comparator on Data tab
  const [compareA, setCompareA] = useState<string>('');
  const [compareB, setCompareB] = useState<string>('');

  const pairAnalysis = useMemo(() => {
    const recA = records.find((r) => r.id === compareA) ?? records[records.length - 2];
    const recB = records.find((r) => r.id === compareB) ?? records[records.length - 1];
    if (!recA || !recB || recA.id === recB.id) return null;
    return {
      recA,
      recB,
      analysis: analyzeVariableControl(recA, recB),
    };
  }, [records, compareA, compareB]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      {/* ================================================================= */}
      {/* TOP NAVIGATION HEADER (Hidden when printing worksheet)            */}
      {/* ================================================================= */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5">
          {/* Brand Title */}
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-sky-600 text-white shadow-sm">
              <Wind className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-black tracking-tight text-slate-900 sm:text-lg">
                  電動脫水機模擬器
                </h1>
                <span className="hidden rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 sm:inline-block">
                  活動三・變因控制探究
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                國小六年級自然與科技跨領域教案
              </p>
            </div>
          </div>

          {/* Main Tabs */}
          <nav className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setActiveTab('lab')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition sm:text-sm ${
                activeTab === 'lab'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FlaskConical className="h-4 w-4" />
              模擬實驗室
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('data')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition sm:text-sm ${
                activeTab === 'data'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BarChart3 className="h-4 w-4" />
              數據與圖表
              {records.length > 0 && (
                <span className="rounded-full bg-emerald-600 px-1.5 py-0.2 text-[10px] font-extrabold text-white">
                  {records.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('worksheet')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition sm:text-sm ${
                activeTab === 'worksheet'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Printer className="h-4 w-4" />
              產出學習單
            </button>
          </nav>

          {/* Utility Buttons */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setHideWaterRemoved((v) => !v)}
              title="教師選項：留白甩出水量，讓學生自行用「脫水前 − 脫水後」計算填寫"
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                hideWaterRemoved
                  ? 'border-amber-300 bg-amber-100 text-amber-900 shadow-2xs'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <PencilLine className="h-3.5 w-3.5" />
              <span>{hideWaterRemoved ? '留白甩出水量：開' : '留白甩出水量'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowAnnotations((v) => !v)}
              title="切換構造與離心力標示"
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                showAnnotations
                  ? 'border-sky-200 bg-sky-50 text-sky-700'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Tag className="h-3.5 w-3.5" />
              <span className="hidden md:inline">構造標示</span>
            </button>

            <button
              type="button"
              onClick={handleToggleSound}
              title={soundEnabled ? '關閉馬達音效' : '開啟馬達音效'}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                soundEnabled
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {soundEnabled ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
              <span className="hidden md:inline">
                {soundEnabled ? '音效開' : '靜音'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>導覽與任務</span>
            </button>
          </div>
        </div>
      </header>

      {/* ================================================================= */}
      {/* MAIN CONTENT                                                      */}
      {/* ================================================================= */}
      <main className="mx-auto max-w-7xl px-4 py-4">
        {/* TAB 1: SIMULATOR LAB */}
        {activeTab === 'lab' && (
          <div className="space-y-4">
            {/* Active Guided Mission Strip (optional) */}
            {activeMission && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-xs">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 font-black text-emerald-900">
                    <Compass className="h-4 w-4 text-emerald-600" />
                    <span>{activeMission.title}</span>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[10.5px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                      本次只改變：{activeMission.targetVariable}
                    </span>
                  </div>
                  <p className="text-emerald-900/80">{activeMission.goal}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveMission(null)}
                  className="rounded-lg bg-white px-2.5 py-1 font-semibold text-emerald-800 ring-1 ring-emerald-200 hover:bg-emerald-100"
                >
                  結束任務提示
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              {/* RIGHT: CONTROLS PANEL (4 cols) */}
              <div className="space-y-3.5 self-start rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:order-2 lg:col-span-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <h2 className="flex items-center gap-2 text-sm font-black text-slate-800">
                    <Sliders className="h-4 w-4 text-emerald-600" />
                    實驗變因控制台
                  </h2>
                  <button
                    type="button"
                    onClick={() => setGuideOpen(true)}
                    className="text-xs font-semibold text-emerald-700 hover:underline"
                  >
                    選擇課堂任務 →
                  </button>
                </div>

                {/* Variable 1: Material */}
                <div>
                  <label className="mb-1.5 flex items-center justify-between text-xs font-bold text-slate-700">
                    <span>1. 脫水物材質</span>
                    <span className="font-normal text-slate-500">
                      原始濕重：{frame.initialWeight.toFixed(1)} g
                    </span>
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-2">
                    {MATERIALS.map((mat) => {
                      const active = params.materialId === mat.id;
                      return (
                        <button
                          key={mat.id}
                          type="button"
                          onClick={() => updateParams({ materialId: mat.id })}
                          className={`flex flex-col items-start rounded-xl border p-2 text-left transition ${
                            active
                              ? 'border-emerald-500 bg-emerald-50/70 ring-1 ring-emerald-500'
                              : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex w-full items-center justify-between gap-1">
                            <span className="flex items-center gap-1 text-xs font-bold text-slate-800">
                              <span
                                className="inline-block h-3 w-3 shrink-0 rounded-full border"
                                style={{
                                  backgroundColor: mat.wetColor,
                                  borderColor: mat.strokeColor,
                                }}
                              />
                              <span>
                                {mat.shortName}
                                <span className="font-semibold text-slate-500">
                                  （乾{mat.dryWeight}g）
                                </span>
                              </span>
                            </span>
                          </div>
                          <span className="mt-1 text-[10px] text-slate-500">
                            含水 {mat.initialWater}g・濕重 {mat.dryWeight + mat.initialWater}g
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Variable 2: Placement */}
                <div>
                  <label className="mb-1.5 flex items-center justify-between text-xs font-bold text-slate-700">
                    <span className="flex items-center gap-1">
                      <Layers className="h-3.5 w-3.5 text-sky-600" />
                      2. 脫水物擺放方式（重心與摺疊）
                    </span>
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {PLACEMENTS.map((pl) => {
                      const active = params.placementId === pl.id;
                      return (
                        <button
                          key={pl.id}
                          type="button"
                          onClick={() => updateParams({ placementId: pl.id })}
                          className={`flex flex-col items-start rounded-xl border p-2 text-left transition ${
                            active
                              ? 'border-sky-500 bg-sky-50/80 ring-1 ring-sky-500'
                              : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex w-full items-center justify-between gap-1">
                            <span className="text-xs font-bold text-slate-800">
                              {pl.shortName}
                            </span>
                          </div>
                          <span className="mt-0.5 line-clamp-2 text-[10px] leading-tight text-slate-500">
                            {pl.id === 'crumpled'
                              ? '重心偏置劇烈晃動・內部難乾'
                              : pl.id === 'flat_offcenter'
                                ? '展開好透水・但單側偏重晃動'
                                : pl.id === 'folded'
                                  ? '整齊較穩・多層重疊透水稍慢'
                                  : '重心平衡最穩・貼壁離心力最大'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Variable 3: Spin Speed (RPM) */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700">
                      3. 馬達轉速 (RPM)
                    </span>
                    <span className="rounded-md bg-white px-2 py-0.5 font-mono text-sm font-black text-emerald-700 ring-1 ring-slate-200">
                      {params.rpm} RPM
                    </span>
                  </div>
                  <input
                    type="range"
                    min={300}
                    max={1800}
                    step={100}
                    value={params.rpm}
                    onChange={(e) => updateParams({ rpm: Number(e.target.value) })}
                    className="w-full cursor-pointer"
                  />
                  <div className="mt-1.5 flex items-center justify-between gap-1">
                    {[
                      { label: '低速 600', val: 600 },
                      { label: '中速 1200', val: 1200 },
                      { label: '高速 1800', val: 1800 },
                    ].map((preset) => (
                      <button
                        key={preset.val}
                        type="button"
                        onClick={() => updateParams({ rpm: preset.val })}
                        className={`flex-1 rounded-lg py-1 text-[11px] font-bold transition ${
                          params.rpm === preset.val
                            ? 'bg-emerald-600 text-white'
                            : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Variable 4: Spin Duration */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700">
                      4. 脫水時間 (秒)
                    </span>
                    <span className="rounded-md bg-white px-2 py-0.5 font-mono text-sm font-black text-sky-700 ring-1 ring-slate-200">
                      {params.duration} 秒
                    </span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={60}
                    step={5}
                    value={params.duration}
                    onChange={(e) =>
                      updateParams({ duration: Number(e.target.value) })
                    }
                    className="w-full cursor-pointer"
                  />
                  <div className="mt-1.5 flex items-center justify-between gap-1">
                    {[10, 20, 30, 60].map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => updateParams({ duration: sec })}
                        className={`flex-1 rounded-lg py-1 text-[11px] font-bold transition ${
                          params.duration === sec
                            ? 'bg-sky-600 text-white'
                            : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {sec}秒
                      </button>
                    ))}
                  </div>
                </div>

                {/* Playback Speed & Action Buttons */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-600">
                      模擬播放速度：
                    </span>
                    <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5">
                      {[1, 2, 5].map((spd) => (
                        <button
                          key={spd}
                          type="button"
                          onClick={() => setPlaybackSpeed(spd)}
                          className={`rounded-md px-2.5 py-0.5 text-[11px] font-bold transition ${
                            playbackSpeed === spd
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          {spd}x{spd === 1 ? ' 即時' : ''}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleStartOrPause}
                      className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-black text-white shadow-sm transition active:scale-[0.98] ${
                        isRunning
                          ? 'bg-amber-500 hover:bg-amber-600'
                          : 'bg-emerald-600 hover:bg-emerald-700'
                      }`}
                    >
                      {isRunning ? (
                        <>
                          <Pause className="h-4 w-4" />
                          暫停運轉
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4" />
                          {isFinished ? '再測一次' : '開始脫水實驗'}
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleReset}
                      title="重置時間"
                      className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-3.5 text-slate-600 transition hover:bg-slate-50"
                    >
                      <RotateCcw className="h-4 w-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleInstantRun}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
                  >
                    <FastForward className="h-3.5 w-3.5 text-sky-600" />
                    略過動畫・直接完成並記入紀錄表
                  </button>
                </div>
              </div>

              {/* LEFT: VISUALIZER + ELECTRONIC SCALE + LIVE FEEDBACK (8 cols) */}
              <div className="space-y-3.5 lg:order-1 lg:col-span-8">
                {/* Animated Spin Dryer Dual Canvas */}
                <SpinDryerVisualizer
                  params={params}
                  frame={frame}
                  isRunning={isRunning}
                  showAnnotations={showAnnotations}
                  playbackSpeed={playbackSpeed}
                  hideWaterRemoved={hideWaterRemoved}
                />

                {/* Electronic Scale & Live Curve */}
                <DigitalScale
                  params={params}
                  frame={frame}
                  isRunning={isRunning}
                  isFinished={isFinished}
                  hideWaterRemoved={hideWaterRemoved}
                />

                {/* Current Material & Placement Quick Insight */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <Info className="h-4 w-4 shrink-0 text-sky-600" />
                    <span>
                      <strong>{getMaterial(params.materialId).name}</strong>（
                      {getPlacement(params.placementId).name}）：
                      {getPlacement(params.placementId).description}
                    </span>
                  </div>
                </div>

                {/* Variable Control Instant Checker Banner */}
                {latestAnalysis && (
                  <div
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3.5 ${
                      latestAnalysis.isControlled
                        ? 'border-emerald-200 bg-emerald-50/80 text-emerald-950'
                        : latestAnalysis.isIdentical
                          ? 'border-sky-200 bg-sky-50/80 text-sky-950'
                          : 'border-amber-200 bg-amber-50/90 text-amber-950'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      {latestAnalysis.isControlled ? (
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                      ) : (
                        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                      )}
                      <div>
                        <div className="text-sm font-black">
                          {latestAnalysis.headline}
                        </div>
                        <p className="mt-0.5 text-xs leading-relaxed opacity-90">
                          {latestAnalysis.detail}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveTab('data')}
                        className="rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-xs ring-1 ring-slate-200 hover:bg-slate-50"
                      >
                        看統計圖表
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('worksheet')}
                        className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-700"
                      >
                        產出學習單 →
                      </button>
                    </div>
                  </div>
                )}

                {/* Recent Trials Mini Table */}
                <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="flex items-center gap-1.5 text-xs font-black text-slate-700">
                      <ClipboardList className="h-4 w-4 text-emerald-600" />
                      本次實驗紀錄（已自動記錄 {records.length} 筆）
                    </h3>
                    <div className="flex items-center gap-2">
                      {records.length === 0 && (
                        <button
                          type="button"
                          onClick={handleLoadDemoData}
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700 hover:bg-indigo-100"
                        >
                          <Sparkles className="h-3 w-3" />
                          載入教師示範數據
                        </button>
                      )}
                      {records.length > 0 && (
                        <>
                          <button
                            type="button"
                            onClick={() => setActiveTab('data')}
                            className="text-xs font-bold text-sky-700 hover:underline"
                          >
                            檢視完整圖表 ({records.length})
                          </button>
                          <button
                            type="button"
                            onClick={() => setActiveTab('worksheet')}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-emerald-700"
                          >
                            <Printer className="h-3 w-3" />
                            印學習單
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {records.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 py-5 text-center text-xs text-slate-500">
                      尚未有實驗紀錄。調整右側變因後按下「<strong>開始脫水實驗</strong>」，系統會自動記錄每組數據並協助檢查變因控制！
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-center text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-[11px] text-slate-500">
                            <th className="py-1.5">編號</th>
                            <th className="py-1.5">材質</th>
                            <th className="py-1.5">擺放方式</th>
                            <th className="py-1.5">轉速</th>
                            <th className="py-1.5">時間</th>
                            <th className="py-1.5">脫前→脫後</th>
                            <th className="py-1.5 text-sky-700">甩出水量</th>
                            <th className="py-1.5 text-emerald-700">脫水率</th>
                            <th className="py-1.5">穩定度</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {records.slice(-4).map((r) => (
                            <tr key={r.id} className="hover:bg-slate-50">
                              <td className="py-1.5 font-bold text-slate-700">
                                #{r.trialNumber}
                              </td>
                              <td className="py-1.5">
                                {getMaterial(r.params.materialId).shortName}
                                <span className="text-[10.5px] text-slate-500">
                                  （乾{getMaterial(r.params.materialId).dryWeight}g）
                                </span>
                              </td>
                              <td className="py-1.5">
                                {getPlacement(r.params.placementId).shortName}
                              </td>
                              <td className="py-1.5 font-mono">{r.params.rpm}</td>
                              <td className="py-1.5 font-mono">
                                {r.params.duration}s
                              </td>
                              <td className="py-1.5 font-mono text-slate-500">
                                {r.initialWeight.toFixed(1)}→
                                {r.finalWeight.toFixed(1)}g
                              </td>
                              <td className="py-1.5 font-mono font-bold text-sky-700">
                                {hideWaterRemoved ? (
                                  <input
                                    type="text"
                                    inputMode="decimal"
                                    value={r.studentWaterRemoved ?? ''}
                                    onChange={(e) =>
                                      handleUpdateStudentWaterRemoved(
                                        r.id,
                                        e.target.value
                                      )
                                    }
                                    placeholder="自己填"
                                    aria-label={`實驗 #${r.trialNumber} 甩出水量`}
                                    className="w-16 rounded border border-dashed border-amber-400 bg-amber-50/70 px-1.5 py-0.5 text-center font-mono text-xs font-bold text-sky-900 placeholder:font-sans placeholder:font-normal placeholder:text-amber-600/80 focus:border-amber-600 focus:bg-white focus:outline-none"
                                  />
                                ) : (
                                  `${r.waterRemoved.toFixed(1)}g`
                                )}
                              </td>
                              <td className="py-1.5 font-mono font-bold text-emerald-700">
                                {r.dehydrationRate.toFixed(1)}%
                              </td>
                              <td className="py-1.5">
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                    r.stabilityLevel === 'stable'
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : r.stabilityLevel === 'mild'
                                        ? 'bg-sky-100 text-sky-800'
                                        : r.stabilityLevel === 'moderate'
                                          ? 'bg-amber-100 text-amber-800'
                                          : 'bg-red-100 text-red-700'
                                  }`}
                                >
                                  {r.stabilityLabel}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: DATA & CHARTS */}
        {activeTab === 'data' && (
          <div className="space-y-4">
            {/* Top Chart Card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="flex items-center gap-2 text-base font-black text-slate-900">
                    <BarChart3 className="h-5 w-5 text-emerald-600" />
                    實驗數據統計圖表（顯示已勾選的 {selectedRecords.length} 筆實驗）
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    可自由切換長條圖／折線圖，或比較「脫水率 (%)」與「甩出水量 (g)」，顏色代表機身穩定度。
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
                    <button
                      type="button"
                      onClick={() => setChartType('bar')}
                      className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold ${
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
                      className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold ${
                        chartType === 'line'
                          ? 'bg-white text-emerald-700 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      <TrendingUp className="h-3.5 w-3.5" />
                      折線圖
                    </button>
                  </div>

                  <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
                    <button
                      type="button"
                      onClick={() => setChartMetric('dehydrationRate')}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                        chartMetric === 'dehydrationRate'
                          ? 'bg-white text-sky-700 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      脫水率 (%)
                    </button>
                    <button
                      type="button"
                      onClick={() => setChartMetric('waterRemoved')}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                        chartMetric === 'waterRemoved'
                          ? 'bg-white text-sky-700 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      甩出水量 (g)
                    </button>
                  </div>
                </div>
              </div>

              <ExperimentChart
                records={selectedRecords}
                chartType={chartType}
                metric={chartMetric}
                hideWaterRemoved={hideWaterRemoved}
              />
            </div>

            {/* Interactive Pair Variable-Control Comparator */}
            {records.length >= 2 && pairAnalysis && (
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-sm font-black text-slate-800">
                    🔍 兩組實驗「控制變因」對照分析器
                  </h3>
                  <div className="flex items-center gap-2 text-xs">
                    <select
                      value={pairAnalysis.recA.id}
                      onChange={(e) => setCompareA(e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-semibold"
                    >
                      {records.map((r) => (
                        <option key={r.id} value={r.id}>
                          實驗 #{r.trialNumber}（
                          {getMaterial(r.params.materialId).shortName}/
                          {getPlacement(r.params.placementId).shortName}/
                          轉速{r.params.rpm}/{r.params.duration}秒）
                        </option>
                      ))}
                    </select>
                    <span className="font-bold text-slate-400">VS</span>
                    <select
                      value={pairAnalysis.recB.id}
                      onChange={(e) => setCompareB(e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-semibold"
                    >
                      {records.map((r) => (
                        <option key={r.id} value={r.id}>
                          實驗 #{r.trialNumber}（
                          {getMaterial(r.params.materialId).shortName}/
                          {getPlacement(r.params.placementId).shortName}/
                          轉速{r.params.rpm}/{r.params.duration}秒）
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div
                  className={`mt-3 rounded-xl border p-3 text-xs ${
                    pairAnalysis.analysis.isControlled
                      ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
                      : 'border-amber-200 bg-amber-50/70 text-amber-950'
                  }`}
                >
                  <div className="font-bold">{pairAnalysis.analysis.headline}</div>
                  <p className="mt-1">{pairAnalysis.analysis.detail}</p>
                </div>
              </div>
            )}

            {/* Full Experiment Log Table */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-base font-black text-slate-900">
                  <FileSpreadsheet className="h-5 w-5 text-emerald-600" />
                  完整實驗數據紀錄表
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleLoadDemoData}
                    className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    載入 5 筆示範數據
                  </button>
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    disabled={records.length === 0}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    <Download className="h-3.5 w-3.5" />
                    匯出 CSV
                  </button>
                  <button
                    type="button"
                    onClick={handleClearRecords}
                    disabled={records.length === 0}
                    className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    清空紀錄
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('worksheet')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-700"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    帶入數據產出學習單 →
                  </button>
                </div>
              </div>

              {records.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-sm text-slate-500">
                  <p>目前還沒有實驗數據喔！</p>
                  <div className="mt-3 flex justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab('lab')}
                      className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      前往模擬實驗室做實驗
                    </button>
                    <button
                      type="button"
                      onClick={handleLoadDemoData}
                      className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
                    >
                      載入示範數據看看效果
                    </button>
                  </div>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-center text-xs">
                    <thead>
                      <tr className="border-b-2 border-slate-200 bg-slate-50 text-slate-600">
                        <th className="px-2 py-2">列印/繪圖</th>
                        <th className="px-2 py-2">編號</th>
                        <th className="px-2 py-2">脫水物材質</th>
                        <th className="px-2 py-2">擺放方式</th>
                        <th className="px-2 py-2">轉速 (RPM)</th>
                        <th className="px-2 py-2">時間 (秒)</th>
                        <th className="px-2 py-2">脫水前 (g)</th>
                        <th className="px-2 py-2">脫水後 (g)</th>
                        <th className="px-2 py-2 text-sky-800">甩出水量 (g)</th>
                        <th className="px-2 py-2 text-emerald-800">脫水率 (%)</th>
                        <th className="px-2 py-2">機身穩定度</th>
                        <th className="px-2 py-2">操作</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {records.map((rec) => (
                        <tr key={rec.id} className="hover:bg-slate-50/80">
                          <td className="px-2 py-2">
                            <input
                              type="checkbox"
                              checked={rec.selected}
                              onChange={() => handleToggleSelectRecord(rec.id)}
                              className="h-4 w-4 cursor-pointer accent-emerald-600"
                            />
                          </td>
                          <td className="px-2 py-2 font-bold">
                            #{rec.trialNumber}
                          </td>
                          <td className="px-2 py-2 font-medium">
                            {getMaterial(rec.params.materialId).name}
                          </td>
                          <td className="px-2 py-2">
                            {getPlacement(rec.params.placementId).name}
                          </td>
                          <td className="px-2 py-2 font-mono">{rec.params.rpm}</td>
                          <td className="px-2 py-2 font-mono">
                            {rec.params.duration}
                          </td>
                          <td className="px-2 py-2 font-mono">
                            {rec.initialWeight.toFixed(1)}
                          </td>
                          <td className="px-2 py-2 font-mono">
                            {rec.finalWeight.toFixed(1)}
                          </td>
                          <td className="px-2 py-2 font-mono font-bold text-sky-700">
                            {hideWaterRemoved ? (
                              <input
                                type="text"
                                inputMode="decimal"
                                value={rec.studentWaterRemoved ?? ''}
                                onChange={(e) =>
                                  handleUpdateStudentWaterRemoved(
                                    rec.id,
                                    e.target.value
                                  )
                                }
                                placeholder="請填寫"
                                aria-label={`實驗 #${rec.trialNumber} 甩出水量`}
                                className="w-16 rounded border border-dashed border-amber-400 bg-amber-50/70 px-1.5 py-0.5 text-center font-mono text-xs font-bold text-sky-900 placeholder:font-sans placeholder:font-normal placeholder:text-amber-600/80 focus:border-amber-600 focus:bg-white focus:outline-none"
                              />
                            ) : (
                              rec.waterRemoved.toFixed(1)
                            )}
                          </td>
                          <td className="px-2 py-2 font-mono font-bold text-emerald-700">
                            {rec.dehydrationRate.toFixed(1)}%
                          </td>
                          <td className="px-2 py-2">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                                rec.stabilityLevel === 'stable'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : rec.stabilityLevel === 'mild'
                                    ? 'bg-sky-100 text-sky-800'
                                    : rec.stabilityLevel === 'moderate'
                                      ? 'bg-amber-100 text-amber-800'
                                      : 'bg-red-100 text-red-700'
                              }`}
                            >
                              {rec.stabilityLabel} ({rec.vibrationIndex})
                            </span>
                          </td>
                          <td className="px-2 py-2">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  updateParams(rec.params);
                                  setActiveTab('lab');
                                }}
                                className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-200"
                              >
                                套用
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteRecord(rec.id)}
                                className="rounded-md p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                                title="刪除"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: PRINTABLE A4 WORKSHEET */}
        {activeTab === 'worksheet' && (
          <WorksheetPrintView
            records={records}
            form={worksheetForm}
            onChangeForm={setWorksheetForm}
            onExportCsv={handleExportCsv}
            hideWaterRemoved={hideWaterRemoved}
            onToggleHideWaterRemoved={setHideWaterRemoved}
            onUpdateStudentWaterRemoved={handleUpdateStudentWaterRemoved}
          />
        )}
      </main>

      {/* Teacher Guide & Classroom Missions Modal */}
      <TeacherGuideModal
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        onSelectMission={handleSelectMission}
        onLoadDemoData={handleLoadDemoData}
      />

      {/* Quick Footer (screen only) */}
      <footer className="no-print mt-8 border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500">
        國小六年級自然與科技跨領域教案《電動脫水機》活動三互動模擬器・支援變因控制探究、統計圖表繪製與 A4 學習單列印
      </footer>
    </div>
  );
}

export default App;
