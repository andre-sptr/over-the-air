import { useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  FigureControlTray,
  TrayActionButton,
} from '../components/FigureControlTray';
import { BAND_LIST, type BandId, type RfBandConfig } from '../lib/rfPhysics';
import { SCENE_THEME_PALETTES, type ResolvedTheme } from '../lib/theme';

interface ModulationScopeFigureProps {
  activeBand: RfBandConfig;
  isTransmitting: boolean;
  isPaused: boolean;
  resolvedTheme: ResolvedTheme;
  prefersReducedMotion: boolean;
  onToggleTransmit: () => void;
  onSelectBand: (bandId: BandId) => void;
}

const LOGICAL_WIDTH = 600;
const LOGICAL_HEIGHT = 216;
const DEFAULT_VOICE_HZ = 900;

export function ModulationScopeFigure({
  activeBand,
  isTransmitting,
  isPaused,
  resolvedTheme,
  prefersReducedMotion,
  onToggleTransmit,
  onSelectBand,
}: ModulationScopeFigureProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const phaseRef = useRef(0);
  const [voiceHz, setVoiceHz] = useState(DEFAULT_VOICE_HZ);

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

    const drawFrame = () => {
      if (!ctx) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (canvas.width !== LOGICAL_WIDTH * dpr) {
        canvas.width = LOGICAL_WIDTH * dpr;
        canvas.height = LOGICAL_HEIGHT * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      const padX = 24;
      const traceW = LOGICAL_WIDTH - padX * 2;
      const voiceCenterY = 58;
      const carrierCenterY = 152;
      const inkMuted = resolvedTheme === 'dark' ? '#9CA3AF' : '#6B7280';
      const gridColor = resolvedTheme === 'dark' ? '#262E3D' : '#E5E7EB';

      // Centerline & subtle vertical phase alignment guides
      ctx.strokeStyle = gridColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padX, voiceCenterY);
      ctx.lineTo(padX + traceW, voiceCenterY);
      ctx.moveTo(padX, carrierCenterY);
      ctx.lineTo(padX + traceW, carrierCenterY);
      for (const u of [0.2, 0.4, 0.6, 0.8]) {
        const gx = padX + u * traceW;
        ctx.moveTo(gx, 24);
        ctx.lineTo(gx, LOGICAL_HEIGHT - 18);
      }
      ctx.stroke();

      // Track labels
      ctx.fillStyle = inkMuted;
      ctx.font = '500 10.5px "IBM Plex Mono", ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`VOICE BASEBAND (${voiceHz} Hz)`, padX, 18);
      ctx.fillText(
        `FM CARRIER (${activeBand.shortLabel} · +/-${activeBand.modulationDevKhz} kHz)`,
        padX,
        112,
      );

      const steps = 220;
      const voiceCycles = 1.6 + (voiceHz / 2400) * 3.4;
      const carrierCycles = activeBand.id === 'vhf' ? 14 : activeBand.id === 'uhf' ? 22 : 30;
      const modDepth = isTransmitting ? 3.2 : 0.35;
      const phase = phaseRef.current;

      // Baseband voice trace
      ctx.save();
      ctx.strokeStyle = palette.rxAccent;
      ctx.lineWidth = 2.4;
      ctx.globalAlpha = isTransmitting ? 0.96 : 0.42;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = padX + u * traceW;
        const env = Math.sin(u * Math.PI);
        const y =
          voiceCenterY -
          Math.sin(u * Math.PI * 2 * voiceCycles - phase) * 26 * env;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();

      // FM modulated carrier trace (constant amplitude, frequency shifts with voice)
      ctx.save();
      ctx.strokeStyle = palette.txAccent;
      ctx.lineWidth = 2.0;
      ctx.globalAlpha = isTransmitting ? 0.96 : 0.42;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = padX + u * traceW;
        const env = Math.sin(u * Math.PI);
        const carrierPhase =
          u * Math.PI * 2 * carrierCycles -
          phase * 1.8 +
          modDepth * Math.cos(u * Math.PI * 2 * voiceCycles - phase);
        const amp = isTransmitting ? 28 * env : 9 * env;
        const y = carrierCenterY - Math.sin(carrierPhase) * amp;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();

      ctx.restore();
    };

    const shouldAnimate = !isPaused && !prefersReducedMotion;
    const loop = (now: number) => {
      if (!lastTime) lastTime = now;
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (shouldAnimate) {
        phaseRef.current += dt * (isTransmitting ? 2.1 : 0.55);
      }
      drawFrame();
      if (shouldAnimate) {
        rafId = window.requestAnimationFrame(loop);
      }
    };

    drawFrame();
    if (shouldAnimate) {
      rafId = window.requestAnimationFrame(loop);
    }

    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
    };
  }, [
    activeBand.id,
    activeBand.modulationDevKhz,
    activeBand.shortLabel,
    isPaused,
    isTransmitting,
    palette.rxAccent,
    palette.txAccent,
    prefersReducedMotion,
    resolvedTheme,
    voiceHz,
  ]);

  const isDefault = voiceHz === DEFAULT_VOICE_HZ && activeBand.id === 'vhf' && isTransmitting;

  return (
    <div className="figure-block">
      <div className="canvas-2d-frame">
        <canvas
          ref={canvasRef}
          width={LOGICAL_WIDTH}
          height={LOGICAL_HEIGHT}
          className="modulation-scope-canvas"
          role="img"
          aria-label={`Live FM oscilloscope modulating ${voiceHz} Hz voice onto ${activeBand.shortLabel} carrier`}
        />
      </div>

      <FigureControlTray
        prompt={
          isTransmitting
            ? 'Voice peaks squeeze the carrier cycles tighter; voice troughs stretch them apart while height stays constant.'
            : 'Transmitter is on standby. Key up the PTT to see active frequency modulation.'
        }
        actions={
          <>
            <TrayActionButton
              label={isTransmitting ? 'Mute Carrier' : 'Key Up Carrier'}
              tone={isTransmitting ? 'blue' : 'amber'}
              active={isTransmitting}
              onClick={onToggleTransmit}
            />
            {BAND_LIST.map((band) => (
              <TrayActionButton
                key={band.id}
                label={`${band.shortLabel} (+/-${band.modulationDevKhz} kHz)`}
                tone="emerald"
                active={band.id === activeBand.id}
                onClick={() => onSelectBand(band.id)}
              />
            ))}
            <TrayActionButton
              label="Reset"
              tone="ghost"
              disabled={isDefault}
              onClick={() => {
                setVoiceHz(DEFAULT_VOICE_HZ);
                onSelectBand('vhf');
                if (!isTransmitting) onToggleTransmit();
              }}
            />
          </>
        }
        hint="Drag Voice Pitch below to watch instantaneous carrier density shift in real time."
      >
        <div className="tray-slider-row">
          <div className="slider-label-row">
            <label htmlFor="voice-pitch-slider">Voice Pitch (Baseband)</label>
            <span className="mono-num slider-value">{voiceHz} Hz</span>
          </div>
          <input
            id="voice-pitch-slider"
            type="range"
            min={300}
            max={2400}
            step={50}
            value={voiceHz}
            aria-valuetext={`${voiceHz} Hertz`}
            style={
              {
                '--attr-min': 300,
                '--attr-max': 2400,
                '--control-value': voiceHz,
              } as CSSProperties
            }
            onChange={(event) =>
              setVoiceHz(Number.parseInt(event.target.value, 10))
            }
          />
        </div>
      </FigureControlTray>
    </div>
  );
}
