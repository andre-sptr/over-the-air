import {
  Component,
  useEffect,
  useRef,
  useState,
  type MutableRefObject,
  type ReactNode,
} from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import type { StoryChapter } from '../chapters/storyChapters';
import { StaticSignalSchematic } from '../components/StaticSignalSchematic';
import type { ScrollStoryState } from '../hooks/useScrollStory';
import type {
  LinkBudgetResult,
  RfBandConfig,
  TxPowerWatts,
} from '../lib/rfPhysics';
import { SCENE_THEME_PALETTES, type ResolvedTheme } from '../lib/theme';
import { RadioStoryScene } from './RadioStoryScene';
import { isWebGLAvailable } from './webglSupport';

interface RadioStageCanvasProps {
  scrollStateRef: MutableRefObject<ScrollStoryState>;
  activeChapter: StoryChapter;
  activeChapterIndex: number;
  resolvedTheme: ResolvedTheme;
  band: RfBandConfig;
  linkBudget: LinkBudgetResult;
  distanceKm: number;
  ridgeOffsetMeters: number;
  txPowerWatts: TxPowerWatts;
  isTransmitting: boolean;
  isPaused: boolean;
  prefersReducedMotion: boolean;
  inspectMode: boolean;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class CanvasErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

export function RadioStageCanvas({
  scrollStateRef,
  activeChapter,
  activeChapterIndex,
  resolvedTheme,
  band,
  linkBudget,
  distanceKm,
  ridgeOffsetMeters,
  txPowerWatts,
  isTransmitting,
  isPaused,
  prefersReducedMotion,
  inspectMode,
}: RadioStageCanvasProps) {
  const [webglCapable, setWebglCapable] = useState<boolean>(() =>
    isWebGLAvailable(),
  );
  const [contextLost, setContextLost] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [attemptKey, setAttemptKey] = useState(0);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const palette = SCENE_THEME_PALETTES[resolvedTheme];

  useEffect(() => {
    if (rendererRef.current) {
      rendererRef.current.toneMappingExposure = palette.exposure;
    }
  }, [palette.exposure]);

  const handleRetry = () => {
    setWebglCapable(isWebGLAvailable());
    setContextLost(false);
    setSceneReady(false);
    setAttemptKey((prev) => prev + 1);
  };

  const chapterIdx = Number.parseInt(activeChapter.indexLabel, 10) - 1;
  const fallbackNode = (
    <StaticSignalSchematic
      activeChapterIndex={chapterIdx}
      resolvedTheme={resolvedTheme}
      band={band}
      linkBudget={linkBudget}
      distanceKm={distanceKm}
      ridgeOffsetMeters={ridgeOffsetMeters}
      isTransmitting={isTransmitting}
      onRetry={handleRetry}
    />
  );

  if (!webglCapable || contextLost) {
    return (
      <div className="stage-backdrop" aria-hidden="true">
        {fallbackNode}
      </div>
    );
  }

  return (
    <div
      className={
        inspectMode
          ? 'stage-backdrop stage-backdrop--inspect'
          : 'stage-backdrop'
      }
      aria-hidden="true"
    >
      {!sceneReady && (
        <div className="stage-loading-pill">
          Initializing 3D radio stage...
        </div>
      )}
      <CanvasErrorBoundary fallback={fallbackNode}>
        <Canvas
          key={attemptKey}
          dpr={[1, 2]}
          camera={{ position: [-11.8, 2.25, 4.9], fov: 42, near: 0.1, far: 96 }}
          gl={{
            antialias: true,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: palette.exposure,
          }}
          onCreated={({ gl }) => {
            rendererRef.current = gl;
            gl.toneMappingExposure = palette.exposure;
            setSceneReady(true);
            gl.domElement.addEventListener(
              'webglcontextlost',
              (event) => {
                event.preventDefault();
                setContextLost(true);
              },
              { once: true },
            );
          }}
        >
          <RadioStoryScene
            scrollStateRef={scrollStateRef}
            activeChapterIndex={activeChapterIndex}
            resolvedTheme={resolvedTheme}
            band={band}
            linkBudget={linkBudget}
            distanceKm={distanceKm}
            ridgeOffsetMeters={ridgeOffsetMeters}
            txPowerWatts={txPowerWatts}
            isTransmitting={isTransmitting}
            isPaused={isPaused}
            prefersReducedMotion={prefersReducedMotion}
            inspectMode={inspectMode}
          />
        </Canvas>
      </CanvasErrorBoundary>
    </div>
  );
}
