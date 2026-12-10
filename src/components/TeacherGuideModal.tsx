import React from 'react';
import { BookOpen, Compass, Lightbulb, Sparkles, X, Zap } from 'lucide-react';
import {
  CLASSROOM_MISSIONS,
  type ClassroomMission,
} from '../data/physics';

interface TeacherGuideModalProps {
  open: boolean;
  onClose: () => void;
  onSelectMission: (mission: ClassroomMission) => void;
  onLoadDemoData: () => void;
}

export const TeacherGuideModal: React.FC<TeacherGuideModalProps> = ({
  open,
  onClose,
  onSelectMission,
  onLoadDemoData,
}) => {
  if (!open) return null;

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-200 pb-4">
          <div>
            <span className="inline-block rounded-md bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
              國小科技資訊教育教案（第三組）・活動三（40分鐘）
            </span>
            <h2 className="mt-1.5 flex items-center gap-2 text-xl font-black text-slate-900">
              <BookOpen className="h-5 w-5 text-emerald-600" />
              脫水機模擬器與變因控制探究・教學導覽
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="關閉導覽"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scientific Principles */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-3.5">
            <h3 className="flex items-center gap-1.5 text-sm font-bold text-sky-900">
              <Zap className="h-4 w-4 text-sky-600" />
              科學原理：離心力與能量轉換
            </h3>
            <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-700">
              <li>
                • <strong>能量轉換：</strong>電池（化學能）→ 導線電流（電能）→ 馬達帶動籃子旋轉（動能）。
              </li>
              <li>
                • <strong>離心甩水：</strong>高速圓周運動時，水珠因慣性有向外飛出的趨勢，穿過藍色內桶孔洞並被透明外殼擋住收集。
              </li>
              <li>
                • <strong>重心平衡：</strong>若衣物揉成一坨偏在單側，高速旋轉會產生劇烈晃動，反而降低脫水效率！
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5">
            <h3 className="flex items-center gap-1.5 text-sm font-bold text-emerald-900">
              <Lightbulb className="h-4 w-4 text-emerald-600" />
              變因控制黃金原則
            </h3>
            <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-700">
              <li>
                • <strong>操縱變因：</strong>每次實驗「只改變 1 個」你想測試的條件（例如只改轉速）。
              </li>
              <li>
                • <strong>控制變因：</strong>其餘 3 個條件必須保持完全不變，結果比較才公平！
              </li>
              <li>
                • <strong>應變變因：</strong>觀察記錄「甩出水量 (g)」、「脫水率 (%)」與「機身穩定度」。
              </li>
            </ul>
          </div>
        </div>

        {/* 4 Classroom Missions */}
        <div className="mt-5">
          <div className="mb-2.5 flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-sm font-black text-slate-800">
              <Compass className="h-4 w-4 text-emerald-600" />
              推薦課堂探究任務（點擊可直接套用起始設定）
            </h3>
            <button
              type="button"
              onClick={() => {
                onLoadDemoData();
                onClose();
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100"
            >
              <Sparkles className="h-3.5 w-3.5" />
              載入 5 筆教師示範數據
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {CLASSROOM_MISSIONS.map((m) => (
              <div
                key={m.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/60 p-3 transition hover:border-emerald-300 hover:bg-emerald-50/30"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-slate-800">
                      {m.title}
                    </span>
                    <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                      變因：{m.targetVariable}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11.5px] leading-relaxed text-slate-600">
                    {m.goal}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onSelectMission(m);
                    onClose();
                  }}
                  className="mt-2.5 w-full rounded-lg bg-emerald-600 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-700"
                >
                  套用此任務起始參數
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-5 flex justify-end border-t border-slate-200 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-800 px-5 py-2 text-sm font-bold text-white hover:bg-slate-900"
          >
            開始操作模擬器
          </button>
        </div>
      </div>
    </div>
  );
};
