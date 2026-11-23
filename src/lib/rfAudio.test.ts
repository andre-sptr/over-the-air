import { afterEach, describe, expect, it, vi } from 'vitest';
import { RfAudioEngine } from './rfAudio';

describe('RfAudioEngine', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('acts as a graceful no-op when AudioContext is unavailable', () => {
    const engine = new RfAudioEngine();
    expect(() => {
      engine.setEnabled(true);
      engine.playPttToggle(true);
      engine.playPttToggle(false);
      engine.playBandDetent();
      engine.updateMonitor({
        chapterId: 'reception',
        isTransmitting: true,
        squelchOpen: true,
        fadeMarginDb: 18,
        isPaused: false,
      });
      engine.setEnabled(false);
      engine.dispose();
    }).not.toThrow();
  });

  it('initializes AudioContext only when enabled and closes cleanly on dispose', () => {
    const closeSpy = vi.fn().mockResolvedValue(undefined);
    const resumeSpy = vi.fn().mockResolvedValue(undefined);

    const makeParam = () => ({
      setValueAtTime: vi.fn(),
      setTargetAtTime: vi.fn(),
      linearRampToValueAtTime: vi.fn(),
      exponentialRampToValueAtTime: vi.fn(),
    });

    class MockAudioContext {
      currentTime = 0;
      sampleRate = 44100;
      state = 'suspended';
      destination = {};
      close = closeSpy;
      resume = resumeSpy;
      createGain = () => ({ gain: makeParam(), connect: vi.fn(), disconnect: vi.fn() });
      createBuffer = (_c: number, len: number) => ({
        getChannelData: () => new Float32Array(len),
      });
      createOscillator = () => ({
        type: 'sine',
        frequency: makeParam(),
        connect: vi.fn(),
        disconnect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      });
      createBufferSource = () => ({
        buffer: null,
        loop: false,
        connect: vi.fn(),
        disconnect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      });
      createBiquadFilter = () => ({
        type: 'bandpass',
        frequency: makeParam(),
        Q: makeParam(),
        connect: vi.fn(),
        disconnect: vi.fn(),
      });
    }

    vi.stubGlobal('AudioContext', MockAudioContext);

    const engine = new RfAudioEngine();
    // Muted by default: calling cues before enable does not instantiate context
    engine.playPttToggle(true);
    expect(resumeSpy).not.toHaveBeenCalled();

    engine.setEnabled(true);
    expect(resumeSpy).toHaveBeenCalledTimes(1);

    engine.playPttToggle(true);
    engine.playPttToggle(false);
    engine.updateMonitor({
      chapterId: 'modulation',
      isTransmitting: true,
      squelchOpen: true,
      fadeMarginDb: 30,
      isPaused: false,
    });
    engine.dispose();
    expect(closeSpy).toHaveBeenCalledTimes(1);
  });
});
