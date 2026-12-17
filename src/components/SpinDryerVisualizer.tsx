import React, { useEffect, useRef } from 'react';
import {
  getMaterial,
  getPlacement,
  type SimulationFrame,
  type SimulationParams,
} from '../data/physics';

interface Droplet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  splashed: boolean;
  life: number;
}

interface SideDroplet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
}

interface SpinDryerVisualizerProps {
  params: SimulationParams;
  frame: SimulationFrame;
  isRunning: boolean;
  showAnnotations: boolean;
  playbackSpeed: number;
  hideWaterRemoved?: boolean;
}

function drawMaterialTopDown(
  ctx: CanvasRenderingContext2D,
  materialId: SimulationParams['materialId'],
  placementId: SimulationParams['placementId'],
  basketR: number,
  wetnessRatio: number // 1 = soaked, 0 = dry
) {
  const mat = getMaterial(materialId);

  // Blend fill color between wetColor and dry color based on wetnessRatio
  ctx.save();
  ctx.lineWidth = 2;
  ctx.strokeStyle = mat.strokeColor;

  if (placementId === 'even_wall') {
    // Even ring hugging inner basket wall
    const outerR = basketR - 5;
    const thickness = materialId === 'wet_wipe' ? 10 : materialId === 'denim' ? 16 : 14;
    const innerR = outerR - thickness;

    ctx.beginPath();
    ctx.arc(0, 0, outerR, 0, Math.PI * 2);
    ctx.arc(0, 0, innerR, 0, Math.PI * 2, true);
    ctx.fillStyle = wetnessRatio > 0.45 ? mat.wetColor : mat.color;
    ctx.fill();
    ctx.stroke();

    // Subtle fabric texture ticks around ring
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.18)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (innerR + 2), Math.sin(a) * (innerR + 2));
      ctx.lineTo(Math.cos(a) * (outerR - 2), Math.sin(a) * (outerR - 2));
      ctx.stroke();
    }
  } else if (placementId === 'folded') {
    // Two neatly folded rectangular pads balanced symmetrically around shaft
    const w = basketR * 0.88;
    const h = basketR * 0.36;

    // Top folded pad
    ctx.fillStyle = wetnessRatio > 0.45 ? mat.wetColor : mat.color;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -basketR * 0.72, w, h, 6);
    ctx.fill();
    ctx.stroke();

    // Fold crease lines
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 5, -basketR * 0.72 + h * 0.35);
    ctx.lineTo(w / 2 - 5, -basketR * 0.72 + h * 0.35);
    ctx.moveTo(-w / 2 + 5, -basketR * 0.72 + h * 0.68);
    ctx.lineTo(w / 2 - 5, -basketR * 0.72 + h * 0.68);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.stroke();

    // Second counterweight fold on opposite side (slightly offset for mild eccentricity)
    ctx.fillStyle = wetnessRatio > 0.45 ? mat.wetColor : mat.color;
    ctx.strokeStyle = mat.strokeColor;
    ctx.beginPath();
    ctx.roundRect(-w * 0.42, basketR * 0.34, w * 0.84, h * 0.86, 6);
    ctx.fill();
    ctx.stroke();
  } else if (placementId === 'flat_offcenter') {
    // Flat cloth draped only on one half of the basket
    ctx.fillStyle = wetnessRatio > 0.45 ? mat.wetColor : mat.color;
    ctx.beginPath();
    ctx.arc(0, 0, basketR - 6, -Math.PI * 0.44, Math.PI * 0.44);
    ctx.quadraticCurveTo(8, 0, Math.cos(-Math.PI * 0.44) * (basketR - 6), Math.sin(-Math.PI * 0.44) * (basketR - 6));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gentle fabric grid lines
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.16)';
    ctx.lineWidth = 1;
    for (let y = -basketR * 0.55; y <= basketR * 0.55; y += 10) {
      ctx.beginPath();
      ctx.moveTo(14, y);
      ctx.lineTo(basketR - 14, y);
      ctx.stroke();
    }
  } else {
    // Crumpled lump shoved onto one side!
    const cx = basketR * 0.46;
    const cy = 4;
    const r = basketR * 0.38;
    ctx.fillStyle = wetnessRatio > 0.45 ? mat.wetColor : mat.color;
    ctx.beginPath();
    const lobes = 9;
    for (let i = 0; i <= lobes * 4; i++) {
      const a = (i / (lobes * 4)) * Math.PI * 2;
      const wobble = 1 + 0.16 * Math.sin(a * 5) + 0.1 * Math.cos(a * 3);
      const px = cx + Math.cos(a) * r * wobble;
      const py = cy + Math.sin(a) * r * wobble;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crumple crease scribbles
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.32)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.45, cy - r * 0.25);
    ctx.quadraticCurveTo(cx, cy + r * 0.2, cx + r * 0.4, cy - r * 0.15);
    ctx.moveTo(cx - r * 0.3, cy + r * 0.35);
    ctx.quadraticCurveTo(cx + r * 0.1, cy - r * 0.1, cx + r * 0.35, cy + r * 0.3);
    ctx.stroke();
  }

  // Wet glistening droplets on material surface when still damp
  if (wetnessRatio > 0.2) {
    ctx.fillStyle = `rgba(14, 165, 233, ${Math.min(0.7, wetnessRatio * 0.65)})`;
    const dotPositions =
      placementId === 'even_wall'
        ? [
            [basketR - 12, 0],
            [-(basketR - 12), 0],
            [0, basketR - 12],
            [0, -(basketR - 12)],
          ]
        : placementId === 'crumpled'
          ? [
              [basketR * 0.44, -4],
              [basketR * 0.54, 10],
              [basketR * 0.34, 8],
            ]
          : placementId === 'flat_offcenter'
            ? [
                [basketR * 0.55, -18],
                [basketR * 0.62, 4],
                [basketR * 0.48, 22],
              ]
            : [
                [-14, -basketR * 0.52],
                [14, -basketR * 0.52],
                [0, basketR * 0.48],
              ];

    for (const [dx, dy] of dotPositions) {
      ctx.beginPath();
      ctx.arc(dx, dy, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

export const SpinDryerVisualizer: React.FC<SpinDryerVisualizerProps> = ({
  params,
  frame,
  isRunning,
  showAnnotations,
  playbackSpeed,
  hideWaterRemoved = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({
    angle: 0,
    time: 0,
    droplets: [] as Droplet[],
    sideDroplets: [] as SideDroplet[],
    wallMist: [] as Array<{ angle: number; alpha: number }>,
  });

  // Keep latest props in ref for smooth 60fps animation loop without restarting RAF
  const propsRef = useRef({
    params,
    frame,
    isRunning,
    showAnnotations,
    playbackSpeed,
    hideWaterRemoved,
  });
  propsRef.current = {
    params,
    frame,
    isRunning,
    showAnnotations,
    playbackSpeed,
    hideWaterRemoved,
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      const {
        params: p,
        frame: f,
        isRunning: running,
        showAnnotations: annotate,
        hideWaterRemoved: maskWater,
      } = propsRef.current;

      const st = stateRef.current;
      st.time += dt;

      // Visual angular speed (scaled so kids can perceive speed differences clearly!)
      const visualOmega = running ? 2.2 + (f.effectiveRpm / 1800) * 18 : 0;
      st.angle += visualOmega * dt;

      // Setup DPR crisp canvas
      const width = 760;
      const height = 350;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Clear background with soft lab grid
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, width, height);

      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      for (let x = 20; x < width; x += 24) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 20; y < height; y += 24) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Divider between Top-Down (left) and Side Cutaway (right)
      ctx.strokeStyle = '#cbd5e1';
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(355, 16);
      ctx.lineTo(355, height - 16);
      ctx.stroke();
      ctx.setLineDash([]);

      // Section titles
      ctx.fillStyle = '#334155';
      ctx.font = '700 13px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('俯視透視圖（觀察擺放方式與離心甩水）', 18, 26);
      ctx.fillText('正面剖面圖（觀察內外桶、水位與能量轉換）', 374, 26);

      // Vibration jitter calculation
      const vibAmp = running ? Math.pow(f.vibrationIndex / 100, 1.55) * 9.5 : 0;
      const shakeX = running ? Math.sin(st.time * 48) * vibAmp : 0;
      const shakeY = running ? Math.cos(st.time * 54) * vibAmp * 0.7 : 0;

      const wetnessRatio = f.initialWater > 0 ? f.waterRemaining / f.initialWater : 0;
      const placement = getPlacement(p.placementId);

      // =====================================================
      // LEFT PANEL: TOP-DOWN VIEW
      // =====================================================
      const topCx = 180 + shakeX;
      const topCy = 188 + shakeY;
      const outerR = 114;
      const basketR = 78;

      // Vibration shockwave arcs around outer shell when wobbling
      if (running && f.vibrationIndex >= 38) {
        const pulse = (Math.sin(st.time * 22) + 1) * 0.5;
        ctx.save();
        ctx.strokeStyle =
          f.vibrationIndex >= 68
            ? `rgba(239, 68, 68, ${0.45 + pulse * 0.45})`
            : `rgba(245, 158, 11, ${0.35 + pulse * 0.35})`;
        ctx.lineWidth = 2.6;
        for (const side of [-1, 1]) {
          for (let ring = 0; ring < 2; ring++) {
            const rr = outerR + 10 + ring * 9 + pulse * 3;
            ctx.beginPath();
            if (side === 1) {
              ctx.arc(topCx, topCy, rr, -0.45, 0.45);
            } else {
              ctx.arc(topCx, topCy, rr, Math.PI - 0.45, Math.PI + 0.45);
            }
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      // Outer Transparent Shell (透明外殼)
      ctx.save();
      ctx.beginPath();
      ctx.arc(topCx, topCy, outerR, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(224, 242, 254, 0.38)';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#94a3b8';
      ctx.stroke();

      // Inner shell glass rim highlight
      ctx.beginPath();
      ctx.arc(topCx, topCy, outerR - 4, 0, Math.PI * 2);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.stroke();

      // Spawn flying water droplets when running and water is flowing out
      if (running && f.waterFlowRate > 0.015) {
        const spawnChance = Math.min(0.95, 0.18 + f.waterFlowRate * 0.55);
        const count = f.waterFlowRate > 0.7 ? 3 : f.waterFlowRate > 0.25 ? 2 : 1;
        for (let k = 0; k < count; k++) {
          if (Math.random() < spawnChance) {
            const holeAngle = st.angle + Math.random() * Math.PI * 2;
            const speed = 75 + (f.effectiveRpm / 1800) * 145;
            // Tangential + radial outward velocity (shows true inertia / centrifugal fling!)
            const radialX = Math.cos(holeAngle);
            const radialY = Math.sin(holeAngle);
            const tangentX = -Math.sin(holeAngle);
            const tangentY = Math.cos(holeAngle);
            st.droplets.push({
              x: radialX * (basketR + 2),
              y: radialY * (basketR + 2),
              vx: (radialX * 0.65 + tangentX * 0.75) * speed,
              vy: (radialY * 0.65 + tangentY * 0.75) * speed,
              r: 2.2 + Math.random() * 2.2,
              alpha: 0.92,
              splashed: false,
              life: 0,
            });
          }
        }
      }

      // Update & draw top-down droplets inside outer shell
      const nextDroplets: Droplet[] = [];
      for (const d of st.droplets) {
        d.life += dt;
        if (!d.splashed) {
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          const dist = Math.hypot(d.x, d.y);
          if (dist >= outerR - 5) {
            const scale = (outerR - 5) / dist;
            d.x *= scale;
            d.y *= scale;
            d.splashed = true;
            d.vx = 0;
            d.vy = 0;
            d.r += 1.4;
          }
        } else {
          d.alpha -= dt * 1.4;
        }

        if (d.alpha > 0.04 && d.life < 1.2) {
          ctx.beginPath();
          ctx.arc(topCx + d.x, topCy + d.y, d.r, 0, Math.PI * 2);
          ctx.fillStyle = d.splashed
            ? `rgba(14, 165, 233, ${d.alpha * 0.65})`
            : `rgba(2, 132, 199, ${d.alpha})`;
          ctx.fill();
          nextDroplets.push(d);
        }
      }
      st.droplets = nextDroplets.slice(-110);

      // Rotating Blue Perforated Basket (藍色開孔內桶)
      ctx.save();
      ctx.translate(topCx, topCy);
      ctx.rotate(st.angle);

      // Basket floor
      ctx.beginPath();
      ctx.arc(0, 0, basketR, 0, Math.PI * 2);
      ctx.fillStyle = '#dbeafe';
      ctx.fill();

      // Basket perforated rim wall
      ctx.lineWidth = 8;
      ctx.strokeStyle = '#2563eb';
      ctx.stroke();

      // Perforation holes around basket rim
      const numHoles = 16;
      for (let i = 0; i < numHoles; i++) {
        const a = (i / numHoles) * Math.PI * 2;
        const hx = Math.cos(a) * basketR;
        const hy = Math.sin(a) * basketR;
        ctx.beginPath();
        ctx.arc(hx, hy, 2.3, 0, Math.PI * 2);
        ctx.fillStyle = '#f8fafc';
        ctx.fill();
      }

      // Inner material rendered with chosen placement
      drawMaterialTopDown(ctx, p.materialId, p.placementId, basketR - 4, wetnessRatio);

      // Central motor shaft cap
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fillStyle = '#1d4ed8';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      // Shaft rotation indicator bar
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.lineTo(6, 0);
      ctx.strokeStyle = '#bfdbfe';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Center of gravity (重心) marker!
      const cgOffset = placement.eccentricity * (basketR * 0.56);
      const cgX = placement.id === 'folded' ? 0 : cgOffset;
      const cgY = placement.id === 'folded' ? -cgOffset * 0.7 : 0;

      if (annotate || placement.eccentricity >= 0.4) {
        // Dashed offset line from shaft to CG
        if (cgOffset > 6) {
          ctx.beginPath();
          ctx.setLineDash([3, 3]);
          ctx.moveTo(0, 0);
          ctx.lineTo(cgX, cgY);
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 1.8;
          ctx.stroke();
          ctx.setLineDash([]);
        }
        // CG crosshair dot
        ctx.beginPath();
        ctx.arc(cgX, cgY, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = placement.eccentricity < 0.2 ? '#10b981' : '#ef4444';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      ctx.restore(); // end rotating basket

      // Centrifugal force arrows overlay when annotating or running
      if (annotate) {
        ctx.save();
        ctx.translate(topCx, topCy);
        const arrowAngles = [-Math.PI / 4, Math.PI / 4, (3 * Math.PI) / 4, (-3 * Math.PI) / 4];
        for (const a of arrowAngles) {
          const sx = Math.cos(a) * (basketR + 6);
          const sy = Math.sin(a) * (basketR + 6);
          const ex = Math.cos(a) * (outerR - 7);
          const ey = Math.sin(a) * (outerR - 7);
          ctx.strokeStyle = '#0284c7';
          ctx.fillStyle = '#0284c7';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(ex, ey);
          ctx.stroke();

          // Arrowhead
          const headLen = 7;
          ctx.beginPath();
          ctx.moveTo(ex, ey);
          ctx.lineTo(
            ex - headLen * Math.cos(a - 0.45),
            ey - headLen * Math.sin(a - 0.45)
          );
          ctx.lineTo(
            ex - headLen * Math.cos(a + 0.45),
            ey - headLen * Math.sin(a + 0.45)
          );
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        // Top-down labels
        ctx.fillStyle = '#0369a1';
        ctx.font = '600 11px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('離心甩水方向 ↗', topCx + 85, topCy - 95);
        ctx.fillStyle = '#475569';
        ctx.fillText('透明外殼（擋水）', topCx - 76, topCy - 102);
        ctx.fillStyle = '#1d4ed8';
        ctx.fillText('藍色開孔籃子', topCx, topCy + outerR + 20);
      }

      // Legend badge at bottom of left panel
      ctx.fillStyle = placement.eccentricity < 0.2 ? '#059669' : placement.eccentricity < 0.4 ? '#d97706' : '#dc2626';
      ctx.font = '600 11.5px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      const cgText =
        placement.eccentricity < 0.2
          ? '● 重心與軸心重合（旋轉最穩）'
          : '● 紅點為偏移重心（越偏越晃）';
      ctx.fillText(cgText, 180, height - 14);
      ctx.restore();

      // =====================================================
      // RIGHT PANEL: SIDE CUTAWAY VIEW (DIY KIT STRUCTURE)
      // =====================================================
      const sideCx = 535 + shakeX * 0.85;
      const baseTopY = 256;

      ctx.save();

      // Wooden Puzzle-Board Base (拼圖板塊底座)
      ctx.fillStyle = '#e7c697';
      ctx.strokeStyle = '#a16207';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(sideCx - 106, baseTopY, 212, 20, 4);
      ctx.fill();
      ctx.stroke();

      // Side puzzle support legs
      ctx.beginPath();
      ctx.roundRect(sideCx - 94, baseTopY + 20, 22, 34, 3);
      ctx.roundRect(sideCx + 72, baseTopY + 20, 22, 34, 3);
      ctx.fill();
      ctx.stroke();

      // 3M Adhesive pads under legs
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(sideCx - 92, baseTopY + 54, 18, 4);
      ctx.fillRect(sideCx + 74, baseTopY + 54, 18, 4);

      // Battery Box (電池盒 - 兩顆 AA 電池反向串聯 3V) on right side of base
      const batX = sideCx + 112;
      const batY = baseTopY - 22;
      const batW = 64;
      const batH = 44;
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(batX, batY, batW, batH, 5);
      ctx.fill();
      ctx.stroke();

      // Right-side metal series bridge connecting top (-) to bottom (+)
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(batX + batW - 6, batY + 8, 3, 28);

      // Top AA battery: (+) nub on LEFT (connected to red + wire), (-) on RIGHT
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(batX + 4, batY + 9, 3, 7); // (+) metal nub on left
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(batX + 7, batY + 6, 13, 13); // (+) gold cap band on left
      ctx.fillStyle = '#334155';
      ctx.fillRect(batX + 20, batY + 6, 36, 13); // battery body to right (-)

      // Bottom AA battery: (-) on LEFT (connected to black - wire), (+) nub on RIGHT
      ctx.fillStyle = '#334155';
      ctx.fillRect(batX + 7, batY + 25, 36, 13); // battery body from left (-)
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(batX + 43, batY + 25, 13, 13); // (+) gold cap band on right
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(batX + 56, batY + 28, 3, 7); // (+) metal nub on right

      // Polarity & voltage markings (+ 1.5V - / - 1.5V +)
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 8.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('+  1.5V  −', batX + 32, batY + 15.5);
      ctx.fillText('−  1.5V  +', batX + 32, batY + 34.5);

      // Electric Motor (電機) mounted under base center
      ctx.fillStyle = '#cbd5e1';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(sideCx - 22, baseTopY + 18, 44, 36, 6);
      ctx.fill();
      ctx.stroke();

      // Motor label
      ctx.fillStyle = '#334155';
      ctx.font = '700 10px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('馬達', sideCx, baseTopY + 40);

      // Red & Black wires connecting battery box to motor
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(batX, batY + 14);
      ctx.quadraticCurveTo(batX - 24, baseTopY + 32, sideCx + 22, baseTopY + 32);
      ctx.stroke();

      ctx.strokeStyle = '#0f172a';
      ctx.beginPath();
      ctx.moveTo(batX, batY + 30);
      ctx.quadraticCurveTo(batX - 20, baseTopY + 46, sideCx + 22, baseTopY + 44);
      ctx.stroke();

      // Animated electric current sparks along red wire when running!
      if (running) {
        for (let i = 0; i < 3; i++) {
          const prog = (st.time * 1.8 + i / 3) % 1;
          const tInv = 1 - prog;
          const x0 = batX;
          const y0 = batY + 14;
          const cx0 = batX - 24;
          const cy0 = baseTopY + 32;
          const x1 = sideCx + 22;
          const y1 = baseTopY + 32;
          const px = tInv * tInv * x0 + 2 * tInv * prog * cx0 + prog * prog * x1;
          const py = tInv * tInv * y0 + 2 * tInv * prog * cy0 + prog * prog * y1;
          ctx.beginPath();
          ctx.arc(px, py, 3.2, 0, Math.PI * 2);
          ctx.fillStyle = '#facc15';
          ctx.fill();
        }
      }

      // Metal Motor Shaft (電機鐵軸) going up into basket
      ctx.fillStyle = '#64748b';
      ctx.fillRect(sideCx - 4, 186, 8, baseTopY - 168);

      // Transparent Outer Shell (透明外殼)
      const shellW = 176;
      const shellH = 162;
      const shellX = sideCx - shellW / 2;
      const shellY = baseTopY - shellH;

      ctx.fillStyle = 'rgba(224, 242, 254, 0.34)';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(shellX, shellY, shellW, shellH, [6, 6, 12, 12]);
      ctx.fill();
      ctx.stroke();

      // Collected water pool at bottom of outer shell!
      // Scale water pool height relative to waterRemoved (max visual 38px)
      const waterLevelRatio = Math.min(1, f.waterRemoved / Math.max(12, f.initialWater * 1.05));
      const poolH = Math.max(0, waterLevelRatio * 36);
      if (poolH > 1) {
        const poolY = baseTopY - poolH - 2;
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(shellX + 2, poolY, shellW - 4, poolH, [0, 0, 10, 10]);
        ctx.fillStyle = 'rgba(14, 165, 233, 0.52)';
        ctx.fill();

        // Rippling surface wave
        ctx.beginPath();
        ctx.moveTo(shellX + 3, poolY);
        for (let wx = 0; wx <= shellW - 6; wx += 12) {
          const wy = poolY + Math.sin(st.time * 10 + wx * 0.15) * (running ? 2.2 : 0.6);
          ctx.lineTo(shellX + 3 + wx, wy);
        }
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
      }

      // Spawn side droplets flinging from basket walls to outer shell walls
      const bW = 112;
      const bH = 98;
      const bX = sideCx - bW / 2;
      const bY = baseTopY - 46 - bH;

      if (running && f.waterFlowRate > 0.015) {
        if (Math.random() < Math.min(0.9, 0.25 + f.waterFlowRate * 0.5)) {
          const dir = Math.random() > 0.5 ? 1 : -1;
          st.sideDroplets.push({
            x: dir === 1 ? bW / 2 + 2 : -bW / 2 - 2,
            y: bY + 16 + Math.random() * (bH - 28),
            vx: dir * (70 + (f.effectiveRpm / 1800) * 110),
            vy: -12 + Math.random() * 24,
            r: 2.3 + Math.random() * 1.5,
            alpha: 0.9,
          });
        }
      }

      const nextSideDroplets: SideDroplet[] = [];
      for (const sd of st.sideDroplets) {
        sd.x += sd.vx * dt;
        sd.vy += 190 * dt; // gravity after hitting air/wall
        sd.y += sd.vy * dt;

        // Hit outer transparent shell wall and slide down!
        if (Math.abs(sd.x) >= shellW / 2 - 5) {
          sd.x = Math.sign(sd.x) * (shellW / 2 - 5);
          sd.vx = 0;
          sd.vy = Math.max(sd.vy, 65);
        }

        if (sd.y < baseTopY - poolH - 2) {
          ctx.beginPath();
          ctx.arc(sideCx + sd.x, sd.y, sd.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(2, 132, 199, ${sd.alpha})`;
          ctx.fill();
          nextSideDroplets.push(sd);
        }
      }
      st.sideDroplets = nextSideDroplets.slice(-80);

      // Blue Perforated Basket (Side Cutaway)
      ctx.fillStyle = 'rgba(59, 130, 246, 0.22)';
      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(bX, bY, bW, bH, [4, 4, 10, 10]);
      ctx.fill();
      ctx.stroke();

      // Scrolling perforation holes on side cutaway basket
      const holeOffset = ((st.angle * 18) % 18 + 18) % 18;
      ctx.fillStyle = '#eff6ff';
      for (let row = 0; row < 4; row++) {
        const hy = bY + 16 + row * 21;
        for (let col = -1; col < 6; col++) {
          const hx = bX + 10 + col * 18 + holeOffset;
          if (hx > bX + 7 && hx < bX + bW - 7) {
            ctx.beginPath();
            ctx.arc(hx, hy, 2.6, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Draw material inside side cutaway basket
      const mat = getMaterial(p.materialId);
      ctx.fillStyle = wetnessRatio > 0.45 ? mat.wetColor : mat.color;
      ctx.strokeStyle = mat.strokeColor;
      ctx.lineWidth = 1.8;

      if (p.placementId === 'even_wall') {
        // Lining both inner walls cleanly
        ctx.fillRect(bX + 4, bY + 14, 14, bH - 22);
        ctx.strokeRect(bX + 4, bY + 14, 14, bH - 22);
        ctx.fillRect(bX + bW - 18, bY + 14, 14, bH - 22);
        ctx.strokeRect(bX + bW - 18, bY + 14, 14, bH - 22);
      } else if (p.placementId === 'folded') {
        // Neat stacked folds at bottom center
        ctx.beginPath();
        ctx.roundRect(bX + 20, bY + bH - 40, bW - 40, 34, 4);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(bX + 24, bY + bH - 28);
        ctx.lineTo(bX + bW - 24, bY + bH - 28);
        ctx.moveTo(bX + 24, bY + bH - 17);
        ctx.lineTo(bX + bW - 24, bY + bH - 17);
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
        ctx.stroke();
      } else if (p.placementId === 'flat_offcenter') {
        // Flat layer leaning to right side
        ctx.beginPath();
        ctx.roundRect(sideCx - 4, bY + bH - 32, bW / 2 - 2, 26, 4);
        ctx.fill();
        ctx.stroke();
      } else {
        // Crumpled ball wedged against right corner
        const gx = bX + bW - 26;
        const gy = bY + bH - 26;
        ctx.beginPath();
        ctx.arc(gx, gy, 21, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Transparent Lid (透明蓋) on top of outer shell
      ctx.fillStyle = 'rgba(203, 213, 225, 0.55)';
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(shellX - 6, shellY - 12, shellW + 12, 12, [6, 6, 2, 2]);
      ctx.fill();
      ctx.stroke();

      // Lid handle knob
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.roundRect(sideCx - 16, shellY - 20, 32, 8, 4);
      ctx.fill();

      // Side Annotations
      if (annotate) {
        ctx.fillStyle = '#334155';
        ctx.font = '600 11px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('透明蓋（安全防護）', sideCx + 24, shellY - 16);
        ctx.fillStyle = '#0284c7';
        ctx.fillText(
          maskWater ? '甩出積水：？ g' : `甩出積水：${f.waterRemoved.toFixed(1)} g`,
          shellX - 68,
          baseTopY - 14
        );
        ctx.fillStyle = '#0f172a';
        ctx.textAlign = 'center';
        ctx.fillText('電池盒（串聯）', batX + 32, batY - 8);
      }

      // Energy conversion indicator badge at bottom right
      ctx.fillStyle = running ? '#047857' : '#64748b';
      ctx.font = '600 11.5px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        running
          ? '⚡ 能量轉換中：化學能（電池）→ 電能 → 動能（高速旋轉）'
          : '準備就緒：按下「開始脫水」觀察離心甩水與重量變化',
        555,
        height - 14
      );

      ctx.restore();

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="relative w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 shadow-inner">
      <canvas
        ref={canvasRef}
        className="block h-auto w-full"
        style={{ aspectRatio: '760 / 350' }}
      />
      {/* Top-right live status overlay pill */}
      <div className="pointer-events-none absolute top-2.5 right-3 flex items-center gap-2">
        {isRunning && frame.vibrationIndex >= 68 && (
          <span className="animate-pulse rounded-full bg-red-600 px-2.5 py-1 text-xs font-bold text-white shadow">
            ⚠️ 重心偏置！機體劇烈震動碰撞
          </span>
        )}
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-bold shadow-sm ${
            isRunning
              ? 'bg-emerald-600 text-white'
              : 'bg-white/90 text-slate-600 ring-1 ring-slate-200'
          }`}
        >
          {isRunning
            ? `運轉中 ${frame.effectiveRpm} RPM・${frame.centrifugalG} G`
            : '待機中・透明蓋已蓋妥'}
        </span>
      </div>
    </div>
  );
};
