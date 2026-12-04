import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { FigureConsole } from '../components/FigureConsole';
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

const LOGICAL_WIDTH = 760;
const LOGICAL_HEIGHT = 232;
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

      const padX = 24;
      const padTop = 26;
      const padBottom = 14;
      const traceW = LOGICAL_WIDTH - padX * 2;
      const traceH = LOGICAL_HEIGHT - padTop - padBottom;
      const voiceCenterY = 66;
      const carrierCenterY = 166;
      const inkMuted = palette.svgInkMuted;

      // Oscilloscope graticule: minor divisions
      ctx.save();
      ctx.strokeStyle = palette.scopeGridMinor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      const minorCols = 40;
      const minorRows = 16;
      for (let i = 1; i < minorCols; i++) {
        if (i % 4 === 0) continue;
        const gx = padX + (i / minorCols) * traceW;
        ctx.moveTo(gx, padTop);
        ctx.lineTo(gx, padTop + traceH);
      }
      for (let j = 1; j < minorRows; j++) {
        if (j % 4 === 0) continue;
        const gy = padTop + (j / minorRows) * traceH;
        ctx.moveTo(padX, gy);
        ctx.lineTo(padX + traceW, gy);
      }
      ctx.stroke();

      // Major divisions + outer frame
      ctx.strokeStyle = palette.scopeGridMajor;
      ctx.beginPath();
      ctx.rect(padX, padTop, traceW, traceH);
      for (let i = 4; i < minorCols; i += 4) {
        const gx = padX + (i / minorCols) * traceW;
        ctx.moveTo(gx, padTop);
        ctx.lineTo(gx, padTop + traceH);
      }
      for (let j = 4; j < minorRows; j += 4) {
        const gy = padTop + (j / minorRows) * traceH;
        ctx.moveTo(padX, gy);
        ctx.lineTo(padX + traceW, gy);
      }
      // Channel reference centerlines
      ctx.moveTo(padX, voiceCenterY);
      ctx.lineTo(padX + traceW, voiceCenterY);
      ctx.moveTo(padX, carrierCenterY);
      ctx.lineTo(padX + traceW, carrierCenterY);

      // Axis calibration ticks along horizontal centerlines and vertical center reticle
      for (let i = 1; i < minorCols; i++) {
        const tx = padX + (i / minorCols) * traceW;
        const tick = i % 4 === 0 ? 4.5 : 2.5;
        ctx.moveTo(tx, voiceCenterY - tick);
        ctx.lineTo(tx, voiceCenterY + tick);
        ctx.moveTo(tx, carrierCenterY - tick);
        ctx.lineTo(tx, carrierCenterY + tick);
      }
      const centerX = padX + traceW / 2;
      for (let j = 1; j < minorRows; j++) {
        const ty = padTop + (j / minorRows) * traceH;
        ctx.moveTo(centerX - 3, ty);
        ctx.lineTo(centerX + 3, ty);
      }
      ctx.stroke();
      ctx.restore();

      // Channel labels & trigger indicator
      ctx.fillStyle = palette.rxAccent;
      ctx.beginPath();
      ctx.arc(padX + 5, 14, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = inkMuted;
      ctx.font = '600 10.5px "IBM Plex Mono", ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`CH1 · VOICE BASEBAND (${voiceHz} Hz)`, padX + 13, 18);

      ctx.textAlign = 'right';
      ctx.fillStyle = isTransmitting ? palette.txAccent : palette.marginalAccent;
      ctx.fillText(
        isTransmitting ? 'MOD: ACTIVE' : 'MOD: STANDBY',
        padX + traceW,
        18,
      );

      ctx.fillStyle = palette.txAccent;
      ctx.beginPath();
      ctx.arc(padX + 5, 117, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = inkMuted;
      ctx.textAlign = 'left';
      ctx.fillText(
        `CH2 · FM CARRIER (${activeBand.shortLabel} · +/-${activeBand.modulationDevKhz} kHz)`,
        padX + 13,
        121,
      );

      const steps = 320;
      const voiceCycles = 1.6 + (voiceHz / 2400) * 3.4;
      const carrierCycles =
        activeBand.id === 'vhf' ? 14 : activeBand.id === 'uhf' ? 22 : 30;
      const modDepth = isTransmitting ? 3.2 : 0.35;
      const phase = phaseRef.current;

      const traceVoicePath = () => {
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
      };

      const traceCarrierPath = () => {
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const x = padX + u * traceW;
          const env = Math.sin(u * Math.PI);
          const carrierPhase =
            u * Math.PI * 2 * carrierCycles -
            phase * 1.8 +
            modDepth * Math.cos(u * Math.PI * 2 * voiceCycles - phase);
          const amp = isTransmitting ? 29 * env : 9 * env;
          const y = carrierCenterY - Math.sin(carrierPhase) * amp;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
      };

      // Dual-pass voice waveform (glow halo + crisp core)
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      traceVoicePath();
      ctx.strokeStyle = palette.scopeGlowRx;
      ctx.lineWidth = 6.5;
      ctx.globalAlpha = isTransmitting ? 0.95 : 0.35;
      ctx.stroke();

      ctx.strokeStyle = palette.rxAccent;
      ctx.lineWidth = 2.2;
      ctx.globalAlpha = isTransmitting ? 0.98 : 0.45;
      ctx.stroke();
      ctx.restore();

      // Dual-pass FM carrier waveform (glow halo + crisp core)
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      traceCarrierPath();
      ctx.strokeStyle = palette.scopeGlowTx;
      ctx.lineWidth = 5.5;
      ctx.globalAlpha = isTransmitting ? 0.95 : 0.35;
      ctx.stroke();

      ctx.strokeStyle = palette.txAccent;
      ctx.lineWidth = 1.9;
      ctx.globalAlpha = isTransmitting ? 0.98 : 0.45;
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
    palette,
    prefersReducedMotion,
    voiceHz,
  ]);

  const isDefault =
    voiceHz === DEFAULT_VOICE_HZ && activeBand.id === 'vhf' && isTransmitting;

  return (
    <FigureConsole
      figureId="FIG 02"
      title="DUAL-CHANNEL FM OSCILLOSCOPE"
      badge={`${activeBand.shortLabel} · +/-${activeBand.modulationDevKhz} kHz`}
      statusTone={isTransmitting ? 'blue' : 'amber'}
      stage={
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
      }
      controls={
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
      }
    />
  );
}
