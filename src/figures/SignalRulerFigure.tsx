import { useEffect, useRef, useState } from 'react';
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

const LOGICAL_WIDTH = 600;
const LOGICAL_HEIGHT = 180;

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
      if (canvas.width !== LOGICAL_WIDTH * dpr) {
        canvas.width = LOGICAL_WIDTH * dpr;
        canvas.height = LOGICAL_HEIGHT * dpr;
      }
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      const leftX = 76;
      const rightX = 524;
      const lineY = 92;

      const inkMain = resolvedTheme === 'dark' ? '#E5E7EB' : '#1F2937';
      const inkMuted = resolvedTheme === 'dark' ? '#9CA3AF' : '#6B7280';
      const dashCol = resolvedTheme === 'dark' ? '#374151' : '#D1D5DB';

      // Dashed distance baseline
      ctx.save();
      ctx.strokeStyle = dashCol;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(leftX + 22, lineY);
      ctx.lineTo(rightX - 24, lineY);
      ctx.stroke();
      ctx.restore();

      // Distance scale label above midpoint
      ctx.fillStyle = inkMuted;
      ctx.font = '500 11px "IBM Plex Mono", ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${distanceKm.toFixed(0)} km path`, LOGICAL_WIDTH / 2, lineY - 22);

      // Animated pulse wavefront & trail
      if (progress > 0) {
        const startX = leftX + 22;
        const endX = rightX - 24;
        const currentX = startX + (endX - startX) * progress;

        ctx.strokeStyle = palette.txAccent;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(startX, lineY);
        ctx.lineTo(currentX, lineY);
        ctx.stroke();

        // Concentric wave arcs at leading front
        for (let r = 0; r < 2; r++) {
          ctx.save();
          ctx.strokeStyle = palette.txAccent;
          ctx.globalAlpha = r === 0 ? 0.85 : 0.35;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(currentX, lineY, 7 + r * 6, -0.7, 0.7);
          ctx.stroke();
          ctx.restore();
        }

        ctx.fillStyle = palette.txAccent;
        ctx.beginPath();
        ctx.arc(currentX, lineY, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Left icon: Handheld Transceiver (HT)
      ctx.fillStyle = inkMain;
      ctx.beginPath();
      ctx.roundRect(leftX - 11, lineY - 12, 22, 34, 4);
      ctx.fill();
      ctx.fillStyle = palette.txAccent;
      ctx.fillRect(leftX - 7, lineY - 7, 14, 9);
      ctx.strokeStyle = inkMain;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(leftX + 5, lineY - 12);
      ctx.lineTo(leftX + 5, lineY - 31);
      ctx.stroke();

      ctx.fillStyle = inkMuted;
      ctx.font = '500 11px "Hanken Grotesk Variable", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Handheld HT', leftX, lineY + 42);

      // Right icon: Hilltop Repeater Mast
      ctx.strokeStyle = inkMain;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(rightX - 9, lineY + 20);
      ctx.lineTo(rightX, lineY - 18);
      ctx.lineTo(rightX + 9, lineY + 20);
      ctx.moveTo(rightX - 6, lineY + 6);
      ctx.lineTo(rightX + 6, lineY + 6);
      ctx.moveTo(rightX, lineY - 18);
      ctx.lineTo(rightX, lineY - 32);
      ctx.stroke();

      ctx.fillStyle =
        progress >= 0.99 ? palette.rxAccent : palette.txAccent;
      ctx.beginPath();
      ctx.arc(rightX, lineY - 33, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = inkMuted;
      ctx.fillText('Repeater Mast', rightX, lineY + 42);

      // Live microsecond stopwatch readout below midpoint
      const shownUs = progress * totalUs;
      ctx.fillStyle = progress >= 0.99 ? palette.rxAccent : inkMain;
      ctx.font = '600 13px "IBM Plex Mono", ui-monospace, monospace';
      ctx.fillText(
        `${shownUs.toFixed(1)} μs / ${totalUs.toFixed(1)} μs`,
        LOGICAL_WIDTH / 2,
        lineY + 44,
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
  }, [distanceKm, palette.rxAccent, palette.txAccent, pulseState, resolvedTheme, totalUs]);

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
    <div className="figure-block">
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
    </div>
  );
}
