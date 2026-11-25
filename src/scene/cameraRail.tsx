import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { STORY_CHAPTERS } from '../chapters/storyChapters';
import type { ScrollStoryState } from '../hooks/useScrollStory';

interface CameraRigProps {
  scrollStateRef: MutableRefObject<ScrollStoryState>;
  activeChapterIndex: number;
  inspectMode: boolean;
  isPaused: boolean;
  prefersReducedMotion: boolean;
}

export function CameraRig({
  scrollStateRef,
  activeChapterIndex,
  inspectMode,
  isPaused,
  prefersReducedMotion,
}: CameraRigProps) {
  const { camera } = useThree();
  const pointerRef = useRef({ x: 0, y: 0 });
  const smoothedPointer = useRef({ x: 0, y: 0 });
  const desiredPos = useRef(new THREE.Vector3(...STORY_CHAPTERS[0].cameraPos));
  const desiredTarget = useRef(
    new THREE.Vector3(...STORY_CHAPTERS[0].cameraTarget),
  );
  const currentTarget = useRef(
    new THREE.Vector3(...STORY_CHAPTERS[0].cameraTarget),
  );
  const initialized = useRef(false);
  const elapsedRef = useRef(0);

  const { posCurve, targetCurve } = useMemo(() => {
    const posPoints = STORY_CHAPTERS.map(
      (chapter) => new THREE.Vector3(...chapter.cameraPos),
    );
    const targetPoints = STORY_CHAPTERS.map(
      (chapter) => new THREE.Vector3(...chapter.cameraTarget),
    );
    return {
      posCurve: new THREE.CatmullRomCurve3(posPoints, false, 'centripetal', 0.35),
      targetCurve: new THREE.CatmullRomCurve3(
        targetPoints,
        false,
        'centripetal',
        0.35,
      ),
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || prefersReducedMotion) {
      return;
    }
    const finePointer =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!finePointer) {
      return;
    }

    const onPointerMove = (event: PointerEvent) => {
      const nx = (event.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (event.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      pointerRef.current.x = Math.max(-1, Math.min(1, nx));
      pointerRef.current.y = Math.max(-1, Math.min(1, ny));
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, [prefersReducedMotion]);

  useFrame((_state, delta) => {
    if (inspectMode) {
      return;
    }

    const progress = Math.max(0, Math.min(1, scrollStateRef.current.progress));
    posCurve.getPoint(progress, desiredPos.current);
    targetCurve.getPoint(progress, desiredTarget.current);

    if (!prefersReducedMotion && !isPaused) {
      elapsedRef.current += delta;
      const elapsed = elapsedRef.current;

      desiredPos.current.y += Math.sin(elapsed * 0.4) * 0.015;
      desiredPos.current.x += Math.cos(elapsed * 0.28) * 0.01;

      const pointerAlpha = 1 - Math.exp(-delta * 3.0);
      smoothedPointer.current.x = THREE.MathUtils.lerp(
        smoothedPointer.current.x,
        pointerRef.current.x,
        pointerAlpha,
      );
      smoothedPointer.current.y = THREE.MathUtils.lerp(
        smoothedPointer.current.y,
        pointerRef.current.y,
        pointerAlpha,
      );

      desiredPos.current.x += smoothedPointer.current.x * 0.18;
      desiredPos.current.y -= smoothedPointer.current.y * 0.10;
    }

    if (!initialized.current || prefersReducedMotion) {
      camera.position.copy(desiredPos.current);
      currentTarget.current.copy(desiredTarget.current);
      initialized.current = true;
    } else {
      const posAlpha = 1 - Math.exp(-delta * 3.2);
      const targetAlpha = 1 - Math.exp(-delta * 2.8);
      camera.position.lerp(desiredPos.current, posAlpha);
      currentTarget.current.lerp(desiredTarget.current, targetAlpha);
    }

    camera.lookAt(currentTarget.current);
  });

  if (!inspectMode) {
    return null;
  }

  const chapter =
    STORY_CHAPTERS[activeChapterIndex] ?? STORY_CHAPTERS[0];

  return (
    <OrbitControls
      makeDefault
      enableZoom={false}
      enablePan={false}
      enableDamping
      dampingFactor={0.08}
      minPolarAngle={0.22}
      maxPolarAngle={Math.PI * 0.48}
      target={chapter.cameraTarget}
    />
  );
}
