import { useMemo } from 'react';
import * as THREE from 'three';
import type { SceneThemePalette } from '../lib/theme';

interface GroundContactShadowProps {
  position: [number, number, number];
  size?: [number, number];
  palette: SceneThemePalette;
}

function createRadialShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.5, 'rgba(255, 255, 255, 0.35)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function GroundContactShadow({
  position,
  size = [2.0, 1.45],
  palette,
}: GroundContactShadowProps) {
  const texture = useMemo(() => createRadialShadowTexture(), []);

  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={size} />
      <meshBasicMaterial
        map={texture}
        color={palette.groundShadowColor}
        transparent
        opacity={palette.groundShadowOpacity}
        depthWrite={false}
      />
    </mesh>
  );
}
