export type MaterialId =
  | 'wet_wipe'
  | 'sponge'
  | 'cotton_towel'
  | 'polyester'
  | 'denim';

export type PlacementId =
  | 'crumpled'
  | 'flat_offcenter'
  | 'folded'
  | 'even_wall';

export interface MaterialConfig {
  id: MaterialId;
  name: string;
  shortName: string;
  badge?: string;
  description: string;
  dryWeight: number; // g
  initialWater: number; // g
  permeability: number; // higher = releases water faster
  minMoistureRatio: number; // irreducible water ratio at standard high RPM
  color: string;
  wetColor: string;
  strokeColor: string;
  pattern: 'wipe' | 'sponge' | 'towel' | 'mesh' | 'denim';
}

export interface PlacementConfig {
  id: PlacementId;
  name: string;
  shortName: string;
  badge?: string;
  description: string;
  eccentricity: number; // 0 (balanced) to 1 (severe off-center)
  drainageFactor: number; // water release efficiency multiplier
  rpmEfficiency: number; // speed loss due to heavy wobble/friction
  trappedBonus: number; // extra trapped moisture ratio due to folding/clumping
  stabilityGrade: 'excellent' | 'good' | 'fair' | 'poor';
}

export interface SimulationParams {
  materialId: MaterialId;
  placementId: PlacementId;
  rpm: number; // 300 - 1800
  duration: number; // 5 - 60 seconds
}

export interface SimulationFrame {
  elapsed: number;
  initialWeight: number;
  dryWeight: number;
  initialWater: number;
  currentWeight: number;
  waterRemaining: number;
  waterRemoved: number;
  dehydrationRate: number; // 0 - 100 (%)
  waterFlowRate: number; // g/s instantaneous
  vibrationIndex: number; // 0 - 100
  stabilityLabel: string;
  stabilityLevel: 'stable' | 'mild' | 'moderate' | 'severe';
  centrifugalG: number; // rim acceleration in G
  effectiveRpm: number;
}

export interface ExperimentRecord {
  id: string;
  trialNumber: number;
  timestamp: string;
  params: SimulationParams;
  initialWeight: number;
  finalWeight: number;
  initialWater: number;
  waterRemoved: number;
  dehydrationRate: number;
  vibrationIndex: number;
  stabilityLabel: string;
  stabilityLevel: 'stable' | 'mild' | 'moderate' | 'severe';
  centrifugalG: number;
  selected: boolean;
}

export interface VariableControlAnalysis {
  changedVariables: string[];
  keptVariables: string[];
  isControlled: boolean;
  isIdentical: boolean;
  headline: string;
  detail: string;
}

export interface ClassroomMission {
  id: string;
  title: string;
  targetVariable: string;
  goal: string;
  hint: string;
  suggestedSteps: string[];
  presetStart: SimulationParams;
}

export const MATERIALS: MaterialConfig[] = [
  {
    id: 'wet_wipe',
    name: '8×8 cm 濕紙巾（乾重 2g）',
    shortName: '濕紙巾',
    badge: '教案標準',
    description: '薄型不織布纖維，孔隙大、透水性高，為本教案實作標準材料。',
    dryWeight: 2.0,
    initialWater: 8.0,
    permeability: 1.18,
    minMoistureRatio: 0.11,
    color: '#f8fafc',
    wetColor: '#bae6fd',
    strokeColor: '#64748b',
    pattern: 'wipe',
  },
  {
    id: 'sponge',
    name: '微濕海綿塊（乾重 5g）',
    shortName: '微濕海綿',
    badge: '教案備選',
    description: '多孔隙泡棉結構，吸水量非常大，旋轉時能甩出大量水珠。',
    dryWeight: 5.0,
    initialWater: 25.0,
    permeability: 1.04,
    minMoistureRatio: 0.16,
    color: '#fef08a',
    wetColor: '#eab308',
    strokeColor: '#a16207',
    pattern: 'sponge',
  },
  {
    id: 'cotton_towel',
    name: '純棉小毛巾（乾重 15g）',
    shortName: '純棉毛巾',
    description: '天然棉質纖維親水性強，抓水能力高，需要較高轉速或時間才易甩乾。',
    dryWeight: 15.0,
    initialWater: 35.0,
    permeability: 0.74,
    minMoistureRatio: 0.25,
    color: '#fed7aa',
    wetColor: '#fb923c',
    strokeColor: '#c2410c',
    pattern: 'towel',
  },
  {
    id: 'polyester',
    name: '聚酯運動布（乾重 10g）',
    shortName: '運動排汗布',
    description: '疏水性合成纖維不易鎖水，脫水速度快、殘留水分最少。',
    dryWeight: 10.0,
    initialWater: 18.0,
    permeability: 1.38,
    minMoistureRatio: 0.07,
    color: '#e0f2fe',
    wetColor: '#38bdf8',
    strokeColor: '#0369a1',
    pattern: 'mesh',
  },
  {
    id: 'denim',
    name: '厚重牛仔布（乾重 25g）',
    shortName: '厚牛仔布',
    description: '織紋緊密厚重，水分不易穿透布層，是脫水難度最高的材質。',
    dryWeight: 25.0,
    initialWater: 30.0,
    permeability: 0.55,
    minMoistureRatio: 0.31,
    color: '#93c5fd',
    wetColor: '#2563eb',
    strokeColor: '#1e3a8a',
    pattern: 'denim',
  },
];

export const PLACEMENTS: PlacementConfig[] = [
  {
    id: 'crumpled',
    name: '揉成一坨（偏放）',
    shortName: '揉成一坨',
    badge: '重心不穩',
    description: '隨手揉成球狀丟在一側：內部水分悶住難甩出，且重心嚴重偏移、機體劇烈震動！',
    eccentricity: 0.95,
    drainageFactor: 0.62,
    rpmEfficiency: 0.85,
    trappedBonus: 0.14,
    stabilityGrade: 'poor',
  },
  {
    id: 'flat_offcenter',
    name: '平放單側（未對齊）',
    shortName: '平放單側',
    description: '雖有攤開利於水分流出，但重心偏在籃子單邊，高速旋轉時機體明顯晃動。',
    eccentricity: 0.55,
    drainageFactor: 0.86,
    rpmEfficiency: 0.94,
    trappedBonus: 0.05,
    stabilityGrade: 'fair',
  },
  {
    id: 'folded',
    name: '摺好再放（整齊對摺）',
    shortName: '摺好再放',
    description: '對摺整齊放入較不易晃動，但多層布料重疊會讓內層水分較慢透出。',
    eccentricity: 0.25,
    drainageFactor: 0.81,
    rpmEfficiency: 0.98,
    trappedBonus: 0.07,
    stabilityGrade: 'good',
  },
  {
    id: 'even_wall',
    name: '均勻攤平貼壁',
    shortName: '均勻貼壁',
    badge: '教案推薦',
    description: '均勻鋪平貼於籃子內壁：重心平衡幾乎不晃，且旋轉半徑最大、離心力甩水效率最高！',
    eccentricity: 0.06,
    drainageFactor: 1.15,
    rpmEfficiency: 1.0,
    trappedBonus: 0.0,
    stabilityGrade: 'excellent',
  },
];

export const CLASSROOM_MISSIONS: ClassroomMission[] = [
  {
    id: 'mission-rpm',
    title: '任務一：轉速越快，水甩得越多嗎？',
    targetVariable: '轉速 (RPM)',
    goal: '固定「濕紙巾、均勻貼壁、20秒」，只改變轉速（600 → 1200 → 1800 RPM），比較甩出水量與離心力。',
    hint: '觀察 600、1200、1800 RPM 的脫水率差距，是不是等比例增加？',
    suggestedSteps: [
      '第 1 次：設定 600 RPM，開始脫水並記錄',
      '第 2 次：只改為 1200 RPM，開始脫水並記錄',
      '第 3 次：只改為 1800 RPM，開始脫水並記錄',
    ],
    presetStart: {
      materialId: 'wet_wipe',
      placementId: 'even_wall',
      rpm: 600,
      duration: 20,
    },
  },
  {
    id: 'mission-time',
    title: '任務二：脫水時間越久就越划算嗎？',
    targetVariable: '脫水時間 (秒)',
    goal: '固定「濕紙巾、均勻貼壁、1200 RPM」，只改變時間（10 → 20 → 40 → 60秒），繪製折線圖觀察趨勢。',
    hint: '比較 0~20 秒和 40~60 秒多甩出的水量，找出最有效率的時間！',
    suggestedSteps: [
      '第 1 次：10 秒，記錄甩出水量',
      '第 2 次：20 秒，記錄甩出水量',
      '第 3 次：40 秒與 60 秒，觀察折線圖是否趨於平緩',
    ],
    presetStart: {
      materialId: 'wet_wipe',
      placementId: 'even_wall',
      rpm: 1200,
      duration: 10,
    },
  },
  {
    id: 'mission-material',
    title: '任務三：不同材質誰最容易脫乾？',
    targetVariable: '脫水物材質',
    goal: '固定「均勻貼壁、1200 RPM、30秒」，比較不同材質的「脫水率 (%)」差異。',
    hint: '因為各材質原本重量不同，比較時要看「脫水率 (%)」才公平喔！',
    suggestedSteps: [
      '依序測試：濕紙巾、微濕海綿、純棉毛巾、聚酯運動布、厚重牛仔布',
      '切換圖表指標為「脫水率 (%)」比較哪種材質最容易乾',
    ],
    presetStart: {
      materialId: 'wet_wipe',
      placementId: 'even_wall',
      rpm: 1200,
      duration: 30,
    },
  },
  {
    id: 'mission-placement',
    title: '任務四：揉成一坨 vs 摺好 vs 均勻貼壁！',
    targetVariable: '擺放方式',
    goal: '固定「純棉毛巾（或濕紙巾）、1400 RPM、25秒」，比較四種擺放方式的震動程度與脫水率。',
    hint: '觀察機身晃動幅度與脫水率，找出為什麼教案提醒要「均勻鋪平於籃子內壁」！',
    suggestedSteps: [
      '第 1 次：揉成一坨（偏放）',
      '第 2 次：平放單側（未對齊）',
      '第 3 次：摺好再放（整齊對摺）',
      '第 4 次：均勻攤平貼壁',
    ],
    presetStart: {
      materialId: 'cotton_towel',
      placementId: 'crumpled',
      rpm: 1400,
      duration: 25,
    },
  },
];

export function getMaterial(id: MaterialId): MaterialConfig {
  return MATERIALS.find((m) => m.id === id) ?? MATERIALS[0];
}

export function getPlacement(id: PlacementId): PlacementConfig {
  return PLACEMENTS.find((p) => p.id === id) ?? PLACEMENTS[3];
}

export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

/**
 * Scientifically grounded spin-dryer physics model calibrated for
 * elementary STEM inquiry (Grade 6).
 *
 * Key physical principles modeled:
 * 1. Centrifugal acceleration: a_c = ω^2 * r (scales quadratically with RPM).
 * 2. Capillary threshold: low RPM removes little water because surface tension holds droplets.
 * 3. Exponential decay: water leaves rapidly early on, then approaches an irreducible bound moisture floor.
 * 4. Eccentricity & Imbalance: off-center/crumpled loads increase vibration proportional to e * ω^2,
 *    reduce effective spin efficiency, and trap water inside folded/clumped cores.
 */
export function computeSimulationFrame(
  params: SimulationParams,
  elapsedSec: number
): SimulationFrame {
  const material = getMaterial(params.materialId);
  const placement = getPlacement(params.placementId);

  const t = Math.max(0, Math.min(elapsedSec, params.duration));
  const initialWeight = material.dryWeight + material.initialWater;
  const effectiveRpm = params.rpm * placement.rpmEfficiency;

  // Toy spin dryer basket radius ~ 4.5 cm (0.045 m)
  const basketRadiusM = 0.045;
  const omega = (effectiveRpm * 2 * Math.PI) / 60;
  const centrifugalG = round1((omega * omega * basketRadiusM) / 9.81);

  // Vibration index (0 - 100) driven by eccentricity * (RPM / 1200)^1.45 * load mass factor
  const massFactor = 0.8 + Math.min(0.45, initialWeight / 110);
  const rpmVibFactor = Math.pow(params.rpm / 1200, 1.35);
  const rawVib = placement.eccentricity * 74 * rpmVibFactor * massFactor;
  const vibrationIndex = Math.round(Math.max(2, Math.min(100, rawVib)));

  let stabilityLevel: 'stable' | 'mild' | 'moderate' | 'severe';
  let stabilityLabel: string;
  if (vibrationIndex < 18) {
    stabilityLevel = 'stable';
    stabilityLabel = '非常平穩';
  } else if (vibrationIndex < 42) {
    stabilityLevel = 'mild';
    stabilityLabel = '輕微震動';
  } else if (vibrationIndex < 68) {
    stabilityLevel = 'moderate';
    stabilityLabel = '明顯晃動';
  } else {
    stabilityLevel = 'severe';
    stabilityLabel = '劇烈震動';
  }

  // Irreducible moisture floor decreases as centrifugal force overcomes capillary tension
  // At 300 RPM, lots of water stays bound; at 1800 RPM, approaches material.minMoistureRatio
  const rpmRetentionPenalty = Math.max(0, (1650 - effectiveRpm) / 1650) * 0.34;
  const minRatio = Math.min(
    0.88,
    material.minMoistureRatio + placement.trappedBonus + rpmRetentionPenalty
  );

  const minWater = material.initialWater * minRatio;
  const extractableWater = Math.max(0, material.initialWater - minWater);

  // Rate constant lambda (1/s): proportional to permeability * drainage * (effectiveRpm/1000)^1.65
  const rpmRateFactor = Math.pow(Math.max(0, effectiveRpm - 180) / 1000, 1.65);
  const lambda = 0.062 * material.permeability * placement.drainageFactor * rpmRateFactor;

  const expTerm = Math.exp(-lambda * t);
  const waterRemainingRaw = minWater + extractableWater * expTerm;
  const waterRemovedRaw = Math.max(0, material.initialWater - waterRemainingRaw);
  const currentWeightRaw = material.dryWeight + waterRemainingRaw;

  const dehydrationRateRaw =
    material.initialWater > 0 ? (waterRemovedRaw / material.initialWater) * 100 : 0;

  // Instantaneous water flow rate (g/s) = d(waterRemoved)/dt = extractableWater * lambda * exp(-lambda * t)
  const waterFlowRate = t < params.duration ? extractableWater * lambda * expTerm : 0;

  return {
    elapsed: t,
    initialWeight: round1(initialWeight),
    dryWeight: round1(material.dryWeight),
    initialWater: round1(material.initialWater),
    currentWeight: round1(currentWeightRaw),
    waterRemaining: round1(waterRemainingRaw),
    waterRemoved: round1(waterRemovedRaw),
    dehydrationRate: round1(dehydrationRateRaw),
    waterFlowRate,
    vibrationIndex,
    stabilityLabel,
    stabilityLevel,
    centrifugalG,
    effectiveRpm: Math.round(effectiveRpm),
  };
}

export function generateTimeSeries(
  params: SimulationParams,
  steps = 24
): Array<{ t: number; waterRemoved: number; dehydrationRate: number }> {
  const points: Array<{ t: number; waterRemoved: number; dehydrationRate: number }> = [];
  for (let i = 0; i <= steps; i++) {
    const t = (params.duration * i) / steps;
    const frame = computeSimulationFrame(params, t);
    points.push({
      t: round1(t),
      waterRemoved: frame.waterRemoved,
      dehydrationRate: frame.dehydrationRate,
    });
  }
  return points;
}

export function analyzeVariableControl(
  prev: ExperimentRecord,
  curr: ExperimentRecord
): VariableControlAnalysis {
  const changed: string[] = [];
  const kept: string[] = [];

  if (prev.params.rpm !== curr.params.rpm) {
    changed.push(`轉速 (${prev.params.rpm} → ${curr.params.rpm} RPM)`);
  } else {
    kept.push('轉速');
  }

  if (prev.params.duration !== curr.params.duration) {
    changed.push(`時間 (${prev.params.duration} → ${curr.params.duration} 秒)`);
  } else {
    kept.push('時間');
  }

  if (prev.params.materialId !== curr.params.materialId) {
    changed.push(
      `材質 (${getMaterial(prev.params.materialId).shortName} → ${getMaterial(curr.params.materialId).shortName})`
    );
  } else {
    kept.push('材質');
  }

  if (prev.params.placementId !== curr.params.placementId) {
    changed.push(
      `擺放 (${getPlacement(prev.params.placementId).shortName} → ${getPlacement(curr.params.placementId).shortName})`
    );
  } else {
    kept.push('擺放方式');
  }

  if (changed.length === 0) {
    return {
      changedVariables: [],
      keptVariables: kept,
      isControlled: false,
      isIdentical: true,
      headline: '重複驗證實驗（所有變因相同）',
      detail: `實驗 #${prev.trialNumber} 與 #${curr.trialNumber} 的條件完全相同，結果具一致性。接下來試著「只改變一個變因」吧！`,
    };
  }

  if (changed.length === 1) {
    const diffRate = round1(curr.dehydrationRate - prev.dehydrationRate);
    const diffText =
      diffRate > 0
        ? `脫水率提升了 +${diffRate}%`
        : diffRate < 0
          ? `脫水率下降了 ${diffRate}%`
          : '脫水率幾乎沒有變化';
    return {
      changedVariables: changed,
      keptVariables: kept,
      isControlled: true,
      isIdentical: false,
      headline: `太棒了！符合「一次只改變一個變因」原則`,
      detail: `與實驗 #${prev.trialNumber} 相比，這次只改變了【${changed[0]}】，保持「${kept.join('、')}」不變，結果${diffText}！`,
    };
  }

  return {
    changedVariables: changed,
    keptVariables: kept,
    isControlled: false,
    isIdentical: false,
    headline: `注意：同時改變了 ${changed.length} 個變因！`,
    detail: `與實驗 #${prev.trialNumber} 相比，同時改變了【${changed.join('、')}】。科學探究建議「一次只改變一個變因」，才能確定是哪個因素影響脫水結果喔！`,
  };
}

export function createExperimentRecord(
  params: SimulationParams,
  trialNumber: number
): ExperimentRecord {
  const finalFrame = computeSimulationFrame(params, params.duration);
  const now = new Date();
  const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
  return {
    id: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    trialNumber,
    timestamp: timeStr,
    params: { ...params },
    initialWeight: finalFrame.initialWeight,
    finalWeight: finalFrame.currentWeight,
    initialWater: finalFrame.initialWater,
    waterRemoved: finalFrame.waterRemoved,
    dehydrationRate: finalFrame.dehydrationRate,
    vibrationIndex: finalFrame.vibrationIndex,
    stabilityLabel: finalFrame.stabilityLabel,
    stabilityLevel: finalFrame.stabilityLevel,
    centrifugalG: finalFrame.centrifugalG,
    selected: true,
  };
}

export function createTeacherDemoRecords(): ExperimentRecord[] {
  const demoConfigs: SimulationParams[] = [
    { materialId: 'wet_wipe', placementId: 'even_wall', rpm: 600, duration: 20 },
    { materialId: 'wet_wipe', placementId: 'even_wall', rpm: 1200, duration: 20 },
    { materialId: 'wet_wipe', placementId: 'even_wall', rpm: 1800, duration: 20 },
    { materialId: 'wet_wipe', placementId: 'crumpled', rpm: 1200, duration: 20 },
    { materialId: 'wet_wipe', placementId: 'folded', rpm: 1200, duration: 20 },
  ];
  return demoConfigs.map((cfg, idx) => createExperimentRecord(cfg, idx + 1));
}
