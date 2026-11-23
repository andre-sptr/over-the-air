import { useEffect, useRef } from 'react';
import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  formatFrequencyMHz,
  type RfBandConfig,
  type TxPowerWatts,
} from '../lib/rfPhysics';

interface HandheldTransceiverProps {
  position: [number, number, number];
  role: 'tx' | 'rx';
  band: RfBandConfig;
  active: boolean;
  squelchOpen: boolean;
  txPowerWatts: TxPowerWatts;
  sUnits: number;
  sMeterLabel: string;
  isPaused: boolean;
  prefersReducedMotion: boolean;
}

export function HandheldTransceiver({
  position,
  role,
  band,
  active,
  squelchOpen,
  txPowerWatts,
  sUnits,
  sMeterLabel,
  isPaused,
  prefersReducedMotion,
}: HandheldTransceiverProps) {
  const accentColor = role === 'tx' ? '#F2A649' : '#67BFE0';
  const pttMeshRef = useRef<THREE.Mesh>(null);
  const whipMeshRef = useRef<THREE.Mesh>(null);
  const tipMeshRef = useRef<THREE.Mesh>(null);
  const ringsRef = useRef<THREE.Group>(null);
  const lcdMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const lcdCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const lcdTextureRef = useRef<THREE.CanvasTexture | null>(null);

  const currentScaleRef = useRef(band.whipScale);
  const currentPttRef = useRef(role === 'tx' && active ? -0.47 : -0.502);
  const acousticPhaseRef = useRef(0);

  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 160;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;

    lcdCanvasRef.current = canvas;
    lcdTextureRef.current = texture;

    const lcdMat = lcdMatRef.current;
    if (lcdMat) {
      lcdMat.map = texture;
      lcdMat.emissiveMap = texture;
      lcdMat.needsUpdate = true;
    }

    return () => {
      if (lcdMat) {
        lcdMat.map = null;
        lcdMat.emissiveMap = null;
      }
      texture.dispose();
      lcdTextureRef.current = null;
      lcdCanvasRef.current = null;
    };
  }, []);

  useEffect(() => {
    const canvas = lcdCanvasRef.current;
    const texture = lcdTextureRef.current;
    if (!canvas || !texture) {
      return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    const isReceiving = role === 'rx' && active && squelchOpen;
    const isTxActive = role === 'tx' && active;
    const statusText =
      role === 'tx'
        ? active
          ? 'TX'
          : 'STBY'
        : active
          ? squelchOpen
            ? 'RX'
            : 'SQL'
          : 'STBY';

    ctx.fillStyle = '#091119';
    ctx.fillRect(0, 0, 256, 160);

    const wash = ctx.createLinearGradient(0, 0, 0, 160);
    if (isTxActive) {
      wash.addColorStop(0, 'rgba(242, 166, 73, 0.22)');
      wash.addColorStop(1, 'rgba(242, 166, 73, 0.06)');
    } else if (isReceiving) {
      wash.addColorStop(0, 'rgba(103, 191, 224, 0.22)');
      wash.addColorStop(1, 'rgba(103, 191, 224, 0.06)');
    } else {
      wash.addColorStop(0, 'rgba(94, 115, 142, 0.14)');
      wash.addColorStop(1, 'rgba(11, 15, 20, 0.04)');
    }
    ctx.fillStyle = wash;
    ctx.fillRect(4, 4, 248, 152);

    ctx.strokeStyle =
      isTxActive || isReceiving ? accentColor : 'rgba(94, 115, 142, 0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(5, 5, 246, 150);

    ctx.fillStyle = '#B0BCCB';
    ctx.font = '600 18px monospace';
    ctx.fillText(`FM  ${txPowerWatts}W`, 16, 30);

    ctx.fillStyle = isTxActive
      ? '#F2A649'
      : isReceiving
        ? '#67BFE0'
        : '#273445';
    ctx.fillRect(178, 13, 62, 24);
    ctx.fillStyle = isTxActive || isReceiving ? '#0B0F14' : '#EEF2F6';
    ctx.font = '700 15px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(statusText, 209, 30);
    ctx.textAlign = 'left';

    const freqText = formatFrequencyMHz(band.frequencyMHz);
    ctx.fillStyle = '#EEF2F6';
    ctx.font = '700 28px monospace';
    ctx.fillText(freqText, 16, 86);

    ctx.fillStyle = '#8FA3B8';
    ctx.font = '500 14px monospace';
    ctx.fillText(`OFFSET ${band.duplexLabel}`, 16, 110);

    const activeSegments =
      role === 'tx'
        ? active
          ? txPowerWatts === 5
            ? 10
            : 5
          : 0
        : active && squelchOpen
          ? Math.max(1, Math.min(10, sUnits + 1))
          : 0;

    for (let i = 0; i < 10; i++) {
      const segX = 16 + i * 16;
      const segY = 128;
      const isLit = i < activeSegments;
      if (isLit) {
        ctx.fillStyle = i >= 8 && role === 'tx' ? '#F2A649' : accentColor;
      } else {
        ctx.fillStyle = '#1D2938';
      }
      ctx.fillRect(segX, segY, 12, 14);
    }

    ctx.fillStyle = isReceiving || isTxActive ? '#EEF2F6' : '#8FA3B8';
    ctx.font = '600 15px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(
      role === 'tx' ? (active ? 'RF OUT' : 'IDLE') : active ? sMeterLabel : 'IDLE',
      240,
      140,
    );
    ctx.textAlign = 'left';

    texture.needsUpdate = true;
  }, [
    role,
    band.frequencyMHz,
    band.duplexLabel,
    active,
    squelchOpen,
    txPowerWatts,
    sUnits,
    sMeterLabel,
    accentColor,
  ]);

  useFrame((_state, delta) => {
    const targetPtt = role === 'tx' && active ? -0.47 : -0.502;
    const damp = prefersReducedMotion ? 1 : 1 - Math.exp(-delta * 14);
    currentPttRef.current = THREE.MathUtils.lerp(
      currentPttRef.current,
      targetPtt,
      damp,
    );
    if (pttMeshRef.current) {
      pttMeshRef.current.position.x = currentPttRef.current;
    }

    currentScaleRef.current = THREE.MathUtils.lerp(
      currentScaleRef.current,
      band.whipScale,
      prefersReducedMotion ? 1 : 1 - Math.exp(-delta * 8),
    );
    const whipHeight = 0.85 * currentScaleRef.current + 0.45;
    if (whipMeshRef.current) {
      whipMeshRef.current.scale.y = whipHeight;
      whipMeshRef.current.position.y = 1.62 + whipHeight / 2;
    }
    if (tipMeshRef.current) {
      tipMeshRef.current.position.y = 1.62 + whipHeight;
    }

    if (role === 'rx' && ringsRef.current) {
      const emittingAudio = active && squelchOpen;
      if (emittingAudio && !isPaused && !prefersReducedMotion) {
        acousticPhaseRef.current = (acousticPhaseRef.current + delta * 0.85) % 1;
      }
      ringsRef.current.children.forEach((child, idx) => {
        const mesh = child as THREE.Mesh;
        const mat = mesh.material as THREE.MeshBasicMaterial;
        if (!emittingAudio) {
          mat.opacity = 0;
          return;
        }
        const offset = (acousticPhaseRef.current + idx / 3) % 1;
        const ringScale = 0.35 + offset * 0.9;
        mesh.scale.set(ringScale, ringScale, 1);
        mesh.position.z = 0.3 + offset * 0.55;
        mat.opacity = (1 - offset) * 0.48;
      });
    }
  });

  const ledActive = role === 'tx' ? active : active && squelchOpen;
  const initialWhipHeight = 0.85 * band.whipScale + 0.45;

  return (
    <group position={position}>
      {/* Beveled ruggedized polycarbonate chassis */}
      <RoundedBox
        args={[0.96, 1.54, 0.54]}
        radius={0.07}
        smoothness={4}
        position={[0, 0.74, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#253142" roughness={0.44} metalness={0.26} />
      </RoundedBox>

      {/* Recessed matte front bezel */}
      <RoundedBox
        args={[0.78, 1.32, 0.04]}
        radius={0.03}
        smoothness={3}
        position={[0, 0.74, 0.258]}
      >
        <meshStandardMaterial color="#18212e" roughness={0.62} metalness={0.18} />
      </RoundedBox>

      {/* Right rubberized grip rail */}
      <RoundedBox
        args={[0.07, 1.14, 0.44]}
        radius={0.025}
        smoothness={2}
        position={[0.475, 0.7, 0]}
      >
        <meshStandardMaterial color="#121821" roughness={0.86} metalness={0.06} />
      </RoundedBox>

      {/* Side Push-to-Talk switch */}
      <mesh ref={pttMeshRef} position={[-0.47, 0.9, 0]}>
        <boxGeometry args={[0.1, 0.46, 0.28]} />
        <meshStandardMaterial
          color={role === 'tx' && active ? '#F2A649' : '#2d3b4e'}
          emissive={role === 'tx' && active ? '#F2A649' : '#000000'}
          emissiveIntensity={role === 'tx' && active ? 0.55 : 0}
          roughness={0.4}
        />
      </mesh>

      {/* Live CanvasTexture Backlit LCD */}
      <mesh position={[0, 0.99, 0.281]}>
        <planeGeometry args={[0.64, 0.4]} />
        <meshStandardMaterial
          ref={lcdMatRef}
          emissive="#ffffff"
          emissiveIntensity={ledActive ? 0.92 : 0.42}
          roughness={0.22}
          metalness={0.05}
        />
      </mesh>

      {/* Speaker grille ribs */}
      {[-0.15, -0.05, 0.05, 0.15].map((yOffset) => (
        <mesh key={yOffset} position={[0, 0.43 + yOffset, 0.281]}>
          <boxGeometry args={[0.56, 0.032, 0.015]} />
          <meshStandardMaterial color="#0b1017" roughness={0.82} />
        </mesh>
      ))}

      {/* RX Acoustic Speaker Wavefront Rings */}
      {role === 'rx' && (
        <group ref={ringsRef} position={[0, 0.43, 0]}>
          {[0, 1, 2].map((idx) => (
            <mesh key={idx} position={[0, 0, 0.32]}>
              <ringGeometry args={[0.38, 0.43, 32]} />
              <meshBasicMaterial
                color="#67BFE0"
                transparent
                opacity={0}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
          ))}
        </group>
      )}

      {/* Top shoulder guard lugs & dual knurled rotary knobs */}
      <mesh position={[-0.38, 1.54, 0]}>
        <boxGeometry args={[0.08, 0.14, 0.34]} />
        <meshStandardMaterial color="#1a2432" roughness={0.6} metalness={0.25} />
      </mesh>
      <group position={[-0.22, 1.57, 0]}>
        <mesh>
          <cylinderGeometry args={[0.1, 0.11, 0.2, 20]} />
          <meshStandardMaterial color="#2f3f54" roughness={0.42} metalness={0.48} />
        </mesh>
        <mesh position={[0, 0.102, 0.045]}>
          <boxGeometry args={[0.022, 0.01, 0.075]} />
          <meshStandardMaterial color="#EEF2F6" />
        </mesh>
      </group>
      <group position={[0.02, 1.55, 0]}>
        <mesh>
          <cylinderGeometry args={[0.082, 0.092, 0.16, 20]} />
          <meshStandardMaterial color="#2f3f54" roughness={0.42} metalness={0.48} />
        </mesh>
        <mesh position={[0.03, 0.082, 0.03]}>
          <boxGeometry args={[0.02, 0.01, 0.06]} />
          <meshStandardMaterial color="#F2A649" />
        </mesh>
      </group>

      {/* TX / RX status indicator LED */}
      <mesh position={[0.27, 1.4, 0.278]}>
        <sphereGeometry args={[0.044, 14, 14]} />
        <meshStandardMaterial
          color={ledActive ? accentColor : '#3a4a5e'}
          emissive={ledActive ? accentColor : '#000000'}
          emissiveIntensity={ledActive ? 1.85 : 0}
        />
      </mesh>

      {/* Metallic SMA RF collar & tapered quarter-wave whip */}
      <mesh position={[0.27, 1.55, 0]}>
        <cylinderGeometry args={[0.068, 0.084, 0.15, 6]} />
        <meshStandardMaterial color="#9aaab9" roughness={0.3} metalness={0.84} />
      </mesh>
      <mesh
        ref={whipMeshRef}
        position={[0.27, 1.62 + initialWhipHeight / 2, 0]}
        scale={[1, initialWhipHeight, 1]}
      >
        <cylinderGeometry args={[0.02, 0.04, 1, 14]} />
        <meshStandardMaterial color="#161d27" roughness={0.55} metalness={0.32} />
      </mesh>
      <mesh ref={tipMeshRef} position={[0.27, 1.62 + initialWhipHeight, 0]}>
        <sphereGeometry args={[0.038, 14, 14]} />
        <meshStandardMaterial
          color={accentColor}
          emissive={accentColor}
          emissiveIntensity={ledActive ? 1.15 : 0.22}
        />
      </mesh>
    </group>
  );
}
