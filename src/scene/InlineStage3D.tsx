import {
  Component,
  useEffect,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
} from 'react';
import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SCENE_THEME_PALETTES, type ResolvedTheme } from '../lib/theme';
import { isWebGLAvailable } from './webglSupport';

interface InlineStage3DProps {
  cameraPosition: [number, number, number];
  cameraTarget?: [number, number, number];
  cameraPresetKey?: number;
  fov?: number;
  heightClass?: string;
  caption?: string;
  ariaLabel: string;
  resolvedTheme: ResolvedTheme;
  prefersReducedMotion?: boolean;
  orbitMinPolar?: number;
  orbitMaxPolar?: number;
  fallbackSvg: ReactNode;
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class StageErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode; onCatch?: () => void },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onCatch?.();
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

interface CameraPresetAnimatorProps {
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
  presetKey: number;
  prefersReducedMotion: boolean;
  orbitMinPolar: number;
  orbitMaxPolar: number;
}

function CameraPresetAnimator({
  cameraPosition,
  cameraTarget,
  presetKey,
  prefersReducedMotion,
  orbitMinPolar,
  orbitMaxPolar,
}: CameraPresetAnimatorProps) {
  const { camera } = useThree();
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);
  const goalPos = useRef(new THREE.Vector3(...cameraPosition));
  const goalTarget = useRef(new THREE.Vector3(...cameraTarget));
  const animatingRef = useRef(false);
  const lastKeyRef = useRef(presetKey);

  useEffect(() => {
    if (presetKey !== lastKeyRef.current) {
      lastKeyRef.current = presetKey;
      goalPos.current.set(...cameraPosition);
      goalTarget.current.set(...cameraTarget);
      if (prefersReducedMotion) {
        camera.position.copy(goalPos.current);
        if (controlsRef.current) {
          controlsRef.current.target.copy(goalTarget.current);
          controlsRef.current.update();
        }
        animatingRef.current = false;
      } else {
        animatingRef.current = true;
      }
    }
  }, [camera, cameraPosition, cameraTarget, presetKey, prefersReducedMotion]);

  useFrame((_state, delta) => {
    if (!animatingRef.current) return;
    const alpha = 1 - Math.exp(-delta * 6.5);
    camera.position.lerp(goalPos.current, alpha);
    const controls = controlsRef.current;
    if (controls) {
      controls.target.lerp(goalTarget.current, alpha);
      controls.update();
    }
    const dist =
      camera.position.distanceTo(goalPos.current) +
      (controls ? controls.target.distanceTo(goalTarget.current) : 0);
    if (dist < 0.015) {
      camera.position.copy(goalPos.current);
      if (controls) {
        controls.target.copy(goalTarget.current);
        controls.update();
      }
      animatingRef.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableZoom={false}
      enablePan={false}
      enableDamping
      dampingFactor={0.08}
      minPolarAngle={orbitMinPolar}
      maxPolarAngle={orbitMaxPolar}
      target={cameraTarget}
      onStart={() => {
        animatingRef.current = false;
      }}
    />
  );
}

export function InlineStage3D({
  cameraPosition,
  cameraTarget = [0, 0.8, 0],
  cameraPresetKey = 0,
  fov = 40,
  heightClass = 'stage-h-md',
  caption = 'Not to scale. Drag to rotate.',
  ariaLabel,
  resolvedTheme,
  prefersReducedMotion = false,
  orbitMinPolar = 0.2,
  orbitMaxPolar = Math.PI * 0.48,
  fallbackSvg,
  children,
}: InlineStage3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const intentionalDisposeRef = useRef(false);
  const contextLostListenerRef = useRef<((e: Event) => void) | null>(null);
  const [webglAvailable, setWebglAvailable] = useState(() => isWebGLAvailable());
  const [isNearViewport, setIsNearViewport] = useState(
    () => typeof IntersectionObserver === 'undefined',
  );
  const [contextLost, setContextLost] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);

  const palette = SCENE_THEME_PALETTES[resolvedTheme];

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          intentionalDisposeRef.current = false;
          setContextLost(false);
          setIsNearViewport(true);
        } else {
          setIsNearViewport(false);
          setSceneReady(false);
        }
      },
      { rootMargin: '360px 0px', threshold: 0 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (rendererRef.current) {
      rendererRef.current.toneMappingExposure = palette.exposure;
    }
  }, [palette.exposure]);

  useEffect(() => {
    if (isNearViewport) return;
    const gl = rendererRef.current;
    if (gl) {
      intentionalDisposeRef.current = true;
      if (contextLostListenerRef.current) {
        gl.domElement.removeEventListener(
          'webglcontextlost',
          contextLostListenerRef.current,
        );
        contextLostListenerRef.current = null;
      }
      rendererRef.current = null;
      try {
        gl.dispose();
      } catch {
        // Ignore cleanup errors on already-disposed contexts
      }
    }
  }, [isNearViewport]);

  useEffect(() => {
    return () => {
      const gl = rendererRef.current;
      if (gl) {
        intentionalDisposeRef.current = true;
        if (contextLostListenerRef.current) {
          gl.domElement.removeEventListener(
            'webglcontextlost',
            contextLostListenerRef.current,
          );
          contextLostListenerRef.current = null;
        }
        rendererRef.current = null;
        try {
          gl.dispose();
        } catch {
          // Ignore disposal errors
        }
      }
    };
  }, []);

  const shouldRenderCanvas = webglAvailable && isNearViewport && !contextLost;

  return (
    <figure className="inline-stage-figure" aria-label={ariaLabel}>
      <div
        ref={containerRef}
        className={`stage-3d-box ${heightClass}`}
        data-interactive={shouldRenderCanvas ? 'true' : 'false'}
      >
        {(!shouldRenderCanvas || !sceneReady) && (
          <div className="stage-fallback-layer" aria-hidden={shouldRenderCanvas}>
            {fallbackSvg}
          </div>
        )}

        {shouldRenderCanvas && (
          <StageErrorBoundary
            fallback={<div className="stage-fallback-layer">{fallbackSvg}</div>}
            onCatch={() => setWebglAvailable(false)}
          >
            <Canvas
              dpr={[1, 2]}
              camera={{
                position: cameraPosition,
                fov,
                near: 0.1,
                far: 120,
              }}
              gl={{
                alpha: true,
                antialias: true,
                powerPreference: 'high-performance',
                toneMapping: THREE.ACESFilmicToneMapping,
                toneMappingExposure: palette.exposure,
              }}
              onCreated={({ gl }) => {
                intentionalDisposeRef.current = false;
                rendererRef.current = gl;
                gl.setClearColor(0x000000, 0);
                gl.toneMappingExposure = palette.exposure;
                setSceneReady(true);
                const onLost = (event: Event) => {
                  event.preventDefault();
                  if (!intentionalDisposeRef.current) {
                    setContextLost(true);
                  }
                };
                contextLostListenerRef.current = onLost;
                gl.domElement.addEventListener('webglcontextlost', onLost, {
                  once: true,
                });
              }}
            >
              <Environment
                key={resolvedTheme}
                resolution={128}
                frames={1}
                environmentIntensity={palette.envIntensity}
              >
                <Lightformer
                  form="rect"
                  intensity={resolvedTheme === 'light' ? 2.1 : 1.45}
                  color="#ffffff"
                  position={[0, 10, 4]}
                  rotation={[Math.PI / 2, 0, 0]}
                  scale={[16, 6, 1]}
                />
                <Lightformer
                  form="rect"
                  intensity={resolvedTheme === 'light' ? 1.45 : 1.15}
                  color="#e0f2fe"
                  position={[-10, 5, 6]}
                  rotation={[0, Math.PI / 3, 0]}
                  scale={[8, 5, 1]}
                />
                <Lightformer
                  form="rect"
                  intensity={resolvedTheme === 'light' ? 1.2 : 1.0}
                  color="#ccfbf1"
                  position={[10, 4, -5]}
                  rotation={[0, -Math.PI * 0.7, 0]}
                  scale={[8, 4, 1]}
                />
              </Environment>

              <hemisphereLight
                args={[
                  palette.hemiSky,
                  palette.hemiGround,
                  palette.hemiIntensity,
                ]}
              />
              <directionalLight
                position={[10, 14, 10]}
                intensity={palette.keyLightIntensity}
                color={palette.keyLightColor}
              />
              <directionalLight
                position={[-9, 7, 8]}
                intensity={palette.fillLightIntensity}
                color={palette.fillLightColor}
              />
              <directionalLight
                position={[-8, 6, -8]}
                intensity={palette.rimLightIntensity}
                color={palette.rimLightColor}
              />

              <CameraPresetAnimator
                cameraPosition={cameraPosition}
                cameraTarget={cameraTarget}
                presetKey={cameraPresetKey}
                prefersReducedMotion={prefersReducedMotion}
                orbitMinPolar={orbitMinPolar}
                orbitMaxPolar={orbitMaxPolar}
              />

              {children}
            </Canvas>
          </StageErrorBoundary>
        )}
      </div>

      {caption && <figcaption className="figure-caption">{caption}</figcaption>}
    </figure>
  );
}
