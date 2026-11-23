type AudioWindow = Window &
  typeof globalThis & {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };

export interface MonitorAudioState {
  chapterId: string;
  isTransmitting: boolean;
  squelchOpen: boolean;
  fadeMarginDb: number;
  isPaused: boolean;
}

/**
 * Self-contained procedural Web Audio synthesizer for RF radio cues.
 * Strictly opt-in: starts muted and only initializes AudioContext on user gesture.
 */
export class RfAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private monitorCarrierGain: GainNode | null = null;
  private monitorNoiseGain: GainNode | null = null;
  private carrierOsc: OscillatorNode | null = null;
  private modOsc: OscillatorNode | null = null;
  private modDepthGain: GainNode | null = null;
  private noiseLoopSource: AudioBufferSourceNode | null = null;
  private enabled = false;

  private getAudioContextConstructor(): typeof AudioContext | null {
    if (typeof window === 'undefined') {
      return null;
    }
    const win = window as AudioWindow;
    return win.AudioContext ?? win.webkitAudioContext ?? null;
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) {
      return this.ctx;
    }
    const AudioCtx = this.getAudioContextConstructor();
    if (!AudioCtx) {
      return null;
    }

    try {
      const ctx = new AudioCtx();
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.22, ctx.currentTime);
      masterGain.connect(ctx.destination);

      // Deterministic 1-second white noise buffer shared across squelch cues
      const sampleRate = ctx.sampleRate || 44100;
      const buffer = ctx.createBuffer(1, sampleRate, sampleRate);
      const data = buffer.getChannelData(0);
      let seed = 0x51a7f319;
      for (let i = 0; i < data.length; i++) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        data[i] = (seed / 0xffffffff) * 2 - 1;
      }

      this.ctx = ctx;
      this.masterGain = masterGain;
      this.noiseBuffer = buffer;
      return ctx;
    } catch {
      return null;
    }
  }

  private ensureMonitorNodes(): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    const noiseBuffer = this.noiseBuffer;
    if (!ctx || !master || !noiseBuffer || this.monitorCarrierGain) {
      return;
    }

    try {
      const carrierOsc = ctx.createOscillator();
      carrierOsc.type = 'sine';
      carrierOsc.frequency.setValueAtTime(620, ctx.currentTime);

      const modOsc = ctx.createOscillator();
      modOsc.type = 'sine';
      modOsc.frequency.setValueAtTime(4.2, ctx.currentTime);

      const modDepthGain = ctx.createGain();
      modDepthGain.gain.setValueAtTime(18, ctx.currentTime);

      const carrierGain = ctx.createGain();
      carrierGain.gain.setValueAtTime(0, ctx.currentTime);

      modOsc.connect(modDepthGain);
      modDepthGain.connect(carrierOsc.frequency);
      carrierOsc.connect(carrierGain);
      carrierGain.connect(master);

      const noiseSource = ctx.createBufferSource();
      noiseSource.buffer = noiseBuffer;
      noiseSource.loop = true;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.setValueAtTime(1200, ctx.currentTime);
      bandpass.Q.setValueAtTime(1.1, ctx.currentTime);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0, ctx.currentTime);

      noiseSource.connect(bandpass);
      bandpass.connect(noiseGain);
      noiseGain.connect(master);

      carrierOsc.start();
      modOsc.start();
      noiseSource.start();

      this.carrierOsc = carrierOsc;
      this.modOsc = modOsc;
      this.modDepthGain = modDepthGain;
      this.monitorCarrierGain = carrierGain;
      this.noiseLoopSource = noiseSource;
      this.monitorNoiseGain = noiseGain;
    } catch {
      // Ignore partial Web Audio init errors on restricted devices
    }
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (enabled) {
      const ctx = this.ensureContext();
      if (!ctx || !this.masterGain) {
        return;
      }
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }
      const now = ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(0.22, now, 0.015);
      this.playBandDetent();
    } else if (this.ctx) {
      const now = this.ctx.currentTime;
      this.monitorCarrierGain?.gain.setTargetAtTime(0, now, 0.02);
      this.monitorNoiseGain?.gain.setTargetAtTime(0, now, 0.02);
      this.masterGain?.gain.setTargetAtTime(0, now, 0.02);
    }
  }

  playBandDetent(): void {
    if (!this.enabled) {
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) {
      return;
    }
    const now = ctx.currentTime;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1900, now);
      osc.frequency.exponentialRampToValueAtTime(840, now + 0.012);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.014);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.016);
    } catch {
      // Ignore scheduling failures
    }
  }

  playPttToggle(transmitting: boolean): void {
    if (!this.enabled) {
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) {
      return;
    }
    const now = ctx.currentTime;

    try {
      if (transmitting) {
        // Mechanical PTT microswitch click
        const clickNoise = ctx.createBufferSource();
        clickNoise.buffer = this.noiseBuffer;

        const filter = ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.setValueAtTime(2400, now);

        const clickGain = ctx.createGain();
        clickGain.gain.setValueAtTime(0.32, now);
        clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.018);

        clickNoise.connect(filter);
        filter.connect(clickGain);
        clickGain.connect(this.masterGain);
        clickNoise.start(now);
        clickNoise.stop(now + 0.02);

        const thumpOsc = ctx.createOscillator();
        const thumpGain = ctx.createGain();
        thumpOsc.type = 'sine';
        thumpOsc.frequency.setValueAtTime(180, now);
        thumpOsc.frequency.exponentialRampToValueAtTime(72, now + 0.022);
        thumpGain.gain.setValueAtTime(0.24, now);
        thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.024);
        thumpOsc.connect(thumpGain);
        thumpGain.connect(this.masterGain);
        thumpOsc.start(now);
        thumpOsc.stop(now + 0.026);
      } else {
        // VHF squelch tail + polite roger tone
        const tailNoise = ctx.createBufferSource();
        tailNoise.buffer = this.noiseBuffer;

        const bandpass = ctx.createBiquadFilter();
        bandpass.type = 'bandpass';
        bandpass.frequency.setValueAtTime(1500, now);
        bandpass.Q.setValueAtTime(1.4, now);

        const tailGain = ctx.createGain();
        tailGain.gain.setValueAtTime(0.22, now);
        tailGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

        tailNoise.connect(bandpass);
        bandpass.connect(tailGain);
        tailGain.connect(this.masterGain);
        tailNoise.start(now);
        tailNoise.stop(now + 0.12);

        const rogerOsc = ctx.createOscillator();
        const rogerGain = ctx.createGain();
        rogerOsc.type = 'sine';
        rogerOsc.frequency.setValueAtTime(1050, now + 0.045);
        rogerGain.gain.setValueAtTime(0.001, now);
        rogerGain.gain.linearRampToValueAtTime(0.14, now + 0.052);
        rogerGain.gain.exponentialRampToValueAtTime(0.001, now + 0.115);
        rogerOsc.connect(rogerGain);
        rogerGain.connect(this.masterGain);
        rogerOsc.start(now + 0.045);
        rogerOsc.stop(now + 0.125);
      }
    } catch {
      // Ignore scheduling failures
    }
  }

  updateMonitor(state: MonitorAudioState): void {
    if (!this.enabled || !this.ctx) {
      if (this.ctx && this.monitorCarrierGain && this.monitorNoiseGain) {
        const now = this.ctx.currentTime;
        this.monitorCarrierGain.gain.setTargetAtTime(0, now, 0.04);
        this.monitorNoiseGain.gain.setTargetAtTime(0, now, 0.04);
      }
      return;
    }

    this.ensureMonitorNodes();
    if (!this.monitorCarrierGain || !this.monitorNoiseGain) {
      return;
    }

    const now = this.ctx.currentTime;
    const isMonitorChapter =
      state.chapterId === 'modulation' || state.chapterId === 'reception';
    const shouldSound =
      !state.isPaused && state.isTransmitting && isMonitorChapter;

    if (!shouldSound) {
      this.monitorCarrierGain.gain.setTargetAtTime(0, now, 0.04);
      this.monitorNoiseGain.gain.setTargetAtTime(0, now, 0.04);
      return;
    }

    if (state.chapterId === 'modulation') {
      // Modulation bench monitors clean local transmitter FM sidetone
      this.monitorCarrierGain.gain.setTargetAtTime(0.04, now, 0.05);
      this.monitorNoiseGain.gain.setTargetAtTime(0.004, now, 0.05);
      return;
    }

    if (!state.squelchOpen) {
      // Squelch closed: quiet receiver
      this.monitorCarrierGain.gain.setTargetAtTime(0, now, 0.04);
      this.monitorNoiseGain.gain.setTargetAtTime(0, now, 0.04);
      return;
    }

    // Reception chapter: signal clarity inversely tracks fade margin
    const clampedMargin = Math.max(0, Math.min(25, state.fadeMarginDb));
    const noiseLevel = 0.045 - (clampedMargin / 25) * 0.038;
    const toneLevel = 0.02 + (clampedMargin / 25) * 0.025;
    this.monitorCarrierGain.gain.setTargetAtTime(toneLevel, now, 0.05);
    this.monitorNoiseGain.gain.setTargetAtTime(noiseLevel, now, 0.05);
  }

  dispose(): void {
    try {
      this.carrierOsc?.stop();
      this.modOsc?.stop();
      this.noiseLoopSource?.stop();
    } catch {
      // Ignore already-stopped nodes
    }
    this.carrierOsc?.disconnect();
    this.modOsc?.disconnect();
    this.modDepthGain?.disconnect();
    this.monitorCarrierGain?.disconnect();
    this.noiseLoopSource?.disconnect();
    this.monitorNoiseGain?.disconnect();
    this.masterGain?.disconnect();

    if (this.ctx) {
      void this.ctx.close().catch(() => {});
    }

    this.ctx = null;
    this.masterGain = null;
    this.noiseBuffer = null;
    this.carrierOsc = null;
    this.modOsc = null;
    this.modDepthGain = null;
    this.monitorCarrierGain = null;
    this.noiseLoopSource = null;
    this.monitorNoiseGain = null;
    this.enabled = false;
  }
}
