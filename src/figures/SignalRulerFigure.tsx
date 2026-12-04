import { useEffect, useRef, useState } from 'react';
import { FigureConsole } from '../components/FigureConsole';
import {
  FigureControlTray,
  TrayActionButton,
} from '../components/FigureControlTray';
import { calculateSignalTravelMicroseconds } from '../lib/rfPhysics';
import { SCENE_THEME_PALETTES, type ResolvedTheme } from '../lib/theme';

interface SignalRulerFigureProps {
  distanceKm: number;
  resolvedTheme: ResolvedTheme;
  prefersReducedMotion: boolean;
  onPulseCue?: () => void;
}

const LOGICAL_WIDTH = 760;
const LOGICAL_HEIGHT = 196;

export function SignalRulerFigure({
  distanceKm,
  resolvedTheme,
  prefersReducedMotion,
  onPulseCue,
}: SignalRulerFigureProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const progressRef = useRef(0);
  const runningRef = useRef(false);
  const [pulseState, setPulseState] = useState<'idle' | 'sending' | 'arrived'>(
    'idle',
  );
  const [elapsedUs, setElapsedUs] = useState(0);

  const totalUs = calculateSignalTravelMicroseconds(distanceKm);
  const palette = SCENE_THEME_PALETTES[resolvedTheme];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      return;
    }
    if (!ctx) return;

    let rafId = 0;
    let lastTime = 0;

    const drawFrame = (progress: number) => {
      if (!ctx) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (
        canvas.width !== LOGICAL_WIDTH * dpr ||
        canvas.height !== LOGICAL_HEIGHT * dpr
      ) {
        canvas.width = LOGICAL_WIDTH * dpr;
        canvas.height = LOGICAL_HEIGHT * dpr;
      }
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      const gridPadX = 20;
      const gridPadY = 14;
      const gridW = LOGICAL_WIDTH - gridPadX * 2;
      const gridH = LOGICAL_HEIGHT - gridPadY * 2;

      // Calibrated minor & major graticule grid
      ctx.save();
      ctx.strokeStyle = palette.scopeGridMinor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      const minorCols = 20;
      const minorRows = 8;
      for (let i = 1; i < minorCols; i++) {
        if (i % 5 === 0) continue;
        const x = gridPadX + (gridW * i) / minorCols;
        ctx.moveTo(x, gridPadY);
        ctx.lineTo(x, gridPadY + gridH);
      }
      for (let j = 1; j < minorRows; j++) {
        if (j % 4 === 0) continue;
        const y = gridPadY + (gridH * j) / minorRows;
        ctx.moveTo(gridPadX, y);
        ctx.lineTo(gridPadX + gridW, y);
      }
      ctx.stroke();

      ctx.strokeStyle = palette.scopeGridMajor;
      ctx.beginPath();
      ctx.rect(gridPadX, gridPadY, gridW, gridH);
      for (let i = 5; i < minorCols; i += 5) {
        const x = gridPadX + (gridW * i) / minorCols;
        ctx.moveTo(x, gridPadY);
        ctx.lineTo(x, gridPadY + gridH);
      }
      const midGridY = gridPadY + gridH / 2;
      ctx.moveTo(gridPadX, midGridY);
      ctx.lineTo(gridPadX + gridW, midGridY);
      ctx.stroke();
      ctx.restore();

      const leftX = 88;
      const rightX = LOGICAL_WIDTH - 88;
      const lineY = 98;
      const startX = leftX + 26;
      const endX = rightX - 28;
      const pathSpan = endX - startX;

      const inkMain = resolvedTheme === 'dark' ? '#E5E7EB' : '#1E293B';
      const inkMuted = palette.svgInkMuted;

      // Dashed distance baseline + calibrated distance ticks
      ctx.save();
      ctx.strokeStyle = palette.scopeGridMajor;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(startX, lineY);
      ctx.lineTo(endX, lineY);
      ctx.stroke();
      ctx.setLineDash([]);

      for (let t = 0; t <= 10; t++) {
        const tx = startX + (pathSpan * t) / 10;
        const tickH = t % 5 === 0 ? 5 : 3;
        ctx.beginPath();
        ctx.moveTo(tx, lineY - tickH);
        ctx.lineTo(tx, lineY + tickH);
        ctx.stroke();
      }
      ctx.restore();

      // Distance scale label above midpoint
      ctx.fillStyle = inkMuted;
      ctx.font = '500 11px "IBM Plex Mono", ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        `${distanceKm.toFixed(0)} KM LINE-OF-SIGHT PATH`,
        LOGICAL_WIDTH / 2,
        lineY - 26,
      );

      // Animated pulse wavefront, glow halo, and crisp core trace
      if (progress > 0) {
        const currentX = startX + pathSpan * progress;

        // Glow halo pass
        ctx.save();
        ctx.strokeStyle = palette.scopeGlowTx;
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(startX, lineY);
        ctx.lineTo(currentX, lineY);
        ctx.stroke();

        ctx.fillStyle = palette.scopeGlowTx;
        ctx.beginPath();
        ctx.arc(currentX, lineY, 10.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Crisp core trace
        ctx.strokeStyle = palette.txAccent;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(startX, lineY);
        ctx.lineTo(currentX, lineY);
        ctx.stroke();

        // Concentric wave arcs at leading front
        for (let r = 0; r < 2; r++) {
          ctx.save();
          ctx.strokeStyle = palette.txAccent;
          ctx.globalAlpha = r === 0 ? 0.88 : 0.36;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(currentX, lineY, 8 + r * 7, -0.72, 0.72);
          ctx.stroke();
          ctx.restore();
        }

        ctx.fillStyle = palette.txAccent;
        ctx.beginPath();
        ctx.arc(currentX, lineY, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Left vector graphic: Handheld Transceiver (HT)
      ctx.save();
      // Whip antenna + SMA collar
      ctx.strokeStyle = inkMain;
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(leftX + 6, lineY - 14);
      ctx.lineTo(leftX + 6, lineY - 38);
      ctx.stroke();
      ctx.fillStyle = palette.chassisMetal;
      ctx.fillRect(leftX + 3, lineY - 17, 6, 4);

      // PTT switch
      ctx.fillStyle =
        pulseState === 'sending' ? palette.txAccent : palette.chassisTrim;
      ctx.beginPath();
      ctx.roundRect(leftX - 15, lineY - 5, 4, 14, 1.5);
      ctx.fill();

      // Chassis body
      ctx.fillStyle = palette.chassisBody;
      ctx.strokeStyle = palette.chassisMetal;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(leftX - 12, lineY - 14, 24, 38, 4);
      ctx.fill();
      ctx.stroke();

      // OLED readout window
      ctx.fillStyle = palette.lcdBg;
      ctx.fillRect(leftX - 8, lineY - 9, 16, 11);
      ctx.fillStyle =
        pulseState === 'sending' ? palette.lcdTxAccent : palette.lcdRxAccent;
      ctx.fillRect(leftX - 6, lineY - 7, 12, 3);

      // Speaker grille slits
      ctx.fillStyle = palette.chassisMetal;
      for (let s = 0; s < 3; s++) {
        ctx.fillRect(leftX - 7, lineY + 7 + s * 4, 14, 1.5);
      }
      ctx.restore();

      ctx.fillStyle = inkMuted;
      ctx.font = '500 11px "IBM Plex Mono", ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('HANDHELD HT', leftX, lineY + 46);

      // Right vector graphic: Hilltop Repeater Mast & Shelter
      ctx.save();
      // Equipment shelter
      ctx.fillStyle = palette.repeaterShelter;
      ctx.strokeStyle = palette.svgTerrainStroke;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(rightX - 24, lineY + 6, 16, 16, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = palette.repeaterCavity;
      ctx.fillRect(rightX - 21, lineY + 10, 3, 8);
      ctx.fillRect(rightX - 16, lineY + 10, 3, 8);

      // Lattice mast + radome
      ctx.strokeStyle = inkMain;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(rightX - 7, lineY + 22);
      ctx.lineTo(rightX + 3, lineY - 18);
      ctx.lineTo(rightX + 13, lineY + 22);
      ctx.moveTo(rightX - 4, lineY + 9);
      ctx.lineTo(rightX + 10, lineY + 9);
      ctx.moveTo(rightX - 1, lineY - 3);
      ctx.lineTo(rightX + 7, lineY - 3);
      ctx.moveTo(rightX + 3, lineY - 18);
      ctx.lineTo(rightX + 3, lineY - 36);
      ctx.stroke();

      if (progress >= 0.99) {
        ctx.fillStyle = palette.scopeGlowRx;
        ctx.beginPath();
        ctx.arc(rightX + 3, lineY - 38, 9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle =
        progress >= 0.99 ? palette.rxAccent : palette.txAccent;
      ctx.beginPath();
      ctx.arc(rightX + 3, lineY - 38, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = inkMuted;
      ctx.font = '500 11px "IBM Plex Mono", ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('REPEATER MAST', rightX, lineY + 46);

      // Live microsecond stopwatch readout below midpoint
      const shownUs = progress * totalUs;
      const stateTag =
        progress >= 0.99
          ? 'ARRIVED'
          : progress > 0
            ? 'IN FLIGHT'
            : 'STANDBY';
      ctx.fillStyle = progress >= 0.99 ? palette.rxAccent : inkMain;
      ctx.font = '600 13px "IBM Plex Mono", ui-monospace, monospace';
      ctx.fillText(
        `${shownUs.toFixed(1)} μs / ${totalUs.toFixed(1)} μs  ·  ${stateTag}`,
        LOGICAL_WIDTH / 2,
        lineY + 46,
      );

      ctx.restore();
    };

    const tick = (now: number) => {
      if (!lastTime) lastTime = now;
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (runningRef.current) {
        progressRef.current = Math.min(1, progressRef.current + dt / 1.15);
        setElapsedUs(progressRef.current * totalUs);
        if (progressRef.current >= 1) {
          runningRef.current = false;
          setPulseState('arrived');
        }
      }

      drawFrame(progressRef.current);

      if (runningRef.current) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    drawFrame(progressRef.current);
    if (runningRef.current) {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [distanceKm, palette, pulseState, resolvedTheme, totalUs]);

  const handleSendSignal = () => {
    onPulseCue?.();
    if (prefersReducedMotion) {
      progressRef.current = 1;
      runningRef.current = false;
      setElapsedUs(totalUs);
      setPulseState('arrived');
      return;
    }
    progressRef.current = 0;
    runningRef.current = true;
    setElapsedUs(0);
    setPulseState('sending');
  };

  const handleReset = () => {
    runningRef.current = false;
    progressRef.current = 0;
    setElapsedUs(0);
    setPulseState('idle');
  };

  return (
    <FigureConsole
      figureId="FIG 00"
      title="PROPAGATION VELOCITY"
      badge={`${distanceKm} km · ${totalUs.toFixed(1)} μs`}
      statusTone={pulseState === 'arrived' ? 'emerald' : 'blue'}
      stage={
        <div className="canvas-2d-frame">
          <canvas
            ref={canvasRef}
            width={LOGICAL_WIDTH}
            height={LOGICAL_HEIGHT}
            className="signal-ruler-canvas"
            role="img"
            aria-label={`Speed of light radio travel across ${distanceKm} kilometers (${totalUs.toFixed(1)} microseconds)`}
          />
        </div>
      }
      controls={
        <FigureControlTray
          prompt={
            pulseState === 'arrived'
              ? `Arrived in ${totalUs.toFixed(1)} μs across ${distanceKm} km (time dilated visually so you can watch it).`
              : pulseState === 'sending'
                ? `Signal racing across ${distanceKm} km (${elapsedUs.toFixed(1)} μs)...`
                : `Click Send Signal to time a radio pulse across ${distanceKm} km at the speed of light.`
          }
          actions={
            <>
              <TrayActionButton
                label="Send Signal"
                tone="blue"
                active={pulseState === 'sending'}
                onClick={handleSendSignal}
              />
              <TrayActionButton
                label="Reset"
                tone="ghost"
                disabled={pulseState === 'idle'}
                onClick={handleReset}
              />
            </>
          }
          hint="Radio waves move at c = 299,792,458 m/s (about 3.34 μs per kilometer)."
        />
      }
    />
  );
}
