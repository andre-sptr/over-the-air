import { useEffect, useMemo, useRef } from 'react';
import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  formatFrequencyMHz,
  type RfBandConfig,
  type TxPowerWatts,
} from '../lib/rfPhysics';
import type { SceneThemePalette } from '../lib/theme';

interface HandheldTransceiverProps {
  position: [number, number, number];
  role: 'tx' | 'rx';
  palette: SceneThemePalette;
  band: RfBandConfig;
  active: boolean;
  squelchOpen: boolean;
  txPowerWatts: TxPowerWatts;
  sUnits: number;
  sMeterLabel: string;
  isPaused: boolean;
  prefersReducedMotion: boolean;
}

const KNOB_FLUTES = [0, 1, 2, 3, 4, 5, 6, 7];

export function HandheldTransceiver({
  position,
  role,
  palette,
  band,
  active,
  squelchOpen,
  txPowerWatts,
  sUnits,
  sMeterLabel,
  isPaused,
  prefersReducedMotion,
}: HandheldTransceiverProps) {
  const accentColor = role === 'tx' ? palette.txAccent : palette.rxAccent;
  const lcdAccentColor =
    role === 'tx' ? palette.lcdTxAccent : palette.lcdRxAccent;

  const pttMeshRef = useRef<THREE.Mesh>(null);
  const whipMeshRef = useRef<THREE.Mesh>(null);
  const tipMeshRef = useRef<THREE.Mesh>(null);
  const ringsRef = useRef<THREE.Group>(null);
  const lcdMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const lcdCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const lcdTextureRef = useRef<THREE.CanvasTexture | null>(null);

  const currentScaleRef = useRef(band.whipScale);
  const currentPttRef = useRef(role === 'tx' && active ? -0.478 : -0.51);
  const acousticPhaseRef = useRef(0);

  const whipGrooveOffsets = useMemo(() => [0.06, 0.13, 0.2], []);

  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 320;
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

    ctx.fillStyle = palette.lcdBg;
    ctx.fillRect(0, 0, 512, 320);

    const wash = ctx.createLinearGradient(0, 0, 0, 320);
    if (isTxActive) {
      wash.addColorStop(0, 'rgba(96, 165, 250, 0.22)');
      wash.addColorStop(1, 'rgba(96, 165, 250, 0.04)');
    } else if (isReceiving) {
      wash.addColorStop(0, 'rgba(45, 212, 191, 0.22)');
      wash.addColorStop(1, 'rgba(45, 212, 191, 0.04)');
    } else {
      wash.addColorStop(0, 'rgba(100, 116, 139, 0.14)');
      wash.addColorStop(1, 'rgba(15, 23, 42, 0.04)');
    }
    ctx.fillStyle = wash;
    ctx.fillRect(8, 8, 496, 304);

    ctx.strokeStyle =
      isTxActive || isReceiving ? lcdAccentColor : palette.lcdBorderIdle;
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 10, 492, 300);

    // Header divider hairline
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(28, 78);
    ctx.lineTo(484, 78);
    ctx.moveTo(28, 234);
    ctx.lineTo(484, 234);
    ctx.stroke();

    ctx.fillStyle = palette.lcdTextMuted;
    ctx.font = '600 32px monospace';
    ctx.fillText(`FM  ${txPowerWatts}W`, 30, 56);

    ctx.fillStyle = isTxActive
      ? palette.lcdTxAccent
      : isReceiving
        ? palette.lcdRxAccent
        : palette.lcdSegOff;
    ctx.fillRect(356, 24, 126, 42);
    ctx.fillStyle =
      isTxActive || isReceiving ? '#091019' : palette.lcdTextPrimary;
    ctx.font = '700 28px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(statusText, 419, 55);
    ctx.textAlign = 'left';

    const freqText = formatFrequencyMHz(band.frequencyMHz);
    ctx.fillStyle = palette.lcdTextPrimary;
    ctx.font = '700 54px monospace';
    ctx.fillText(freqText, 30, 158);

    ctx.fillStyle = palette.lcdTextMuted;
    ctx.font = '500 26px monospace';
    ctx.fillText(`OFFSET ${band.duplexLabel}  ·  ${band.shortLabel}`, 30, 206);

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
      const segX = 30 + i * 32;
      const segY = 256;
      const isLit = i < activeSegments;
      if (isLit) {
        ctx.fillStyle =
          i >= 8 && role === 'tx' ? palette.lcdTxAccent : lcdAccentColor;
      } else {
        ctx.fillStyle = palette.lcdSegOff;
      }
      ctx.fillRect(segX, segY, 24, 28);
    }

    ctx.fillStyle =
      isReceiving || isTxActive ? palette.lcdTextPrimary : palette.lcdTextMuted;
    ctx.font = '600 28px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(
      role === 'tx'
        ? active
          ? 'RF OUT'
          : 'IDLE'
        : active
          ? sMeterLabel
          : 'IDLE',
      482,
      280,
    );
    ctx.textAlign = 'left';

    texture.needsUpdate = true;
  }, [
    role,
    band.frequencyMHz,
    band.duplexLabel,
    band.shortLabel,
    active,
    squelchOpen,
    txPowerWatts,
    sUnits,
    sMeterLabel,
    lcdAccentColor,
    palette.lcdBg,
    palette.lcdBorderIdle,
    palette.lcdTextPrimary,
    palette.lcdTextMuted,
    palette.lcdSegOff,
    palette.lcdTxAccent,
    palette.lcdRxAccent,
  ]);

  useFrame((_state, delta) => {
    const targetPtt = role === 'tx' && active ? -0.478 : -0.51;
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
      whipMeshRef.current.position.y = 1.64 + whipHeight / 2;
    }
    if (tipMeshRef.current) {
      tipMeshRef.current.position.y = 1.64 + whipHeight;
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
        const ringScale = 0.3 + offset * 1.1;
        mesh.scale.set(ringScale, ringScale, 1);
        mesh.position.z = 0.3 + offset * 0.55;
        mat.opacity = (1 - offset * offset) * 0.48;
      });
    }
  });

  const ledActive = role === 'tx' ? active : active && squelchOpen;
  const initialWhipHeight = 0.85 * band.whipScale + 0.45;

  return (
    <group position={position}>
      {/* Sculpted anodized titanium/polycarbonate chassis */}
      <RoundedBox
        args={[0.98, 1.56, 0.54]}
        radius={0.075}
        smoothness={5}
        position={[0, 0.74, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color={palette.chassisBody}
          roughness={0.34}
          metalness={0.42}
        />
      </RoundedBox>

      {/* Recessed matte instrument front bezel */}
      <RoundedBox
        args={[0.8, 1.34, 0.045]}
        radius={0.036}
        smoothness={4}
        position={[0, 0.74, 0.258]}
      >
        <meshStandardMaterial
          color={palette.chassisBezel}
          roughness={0.5}
          metalness={0.28}
        />
      </RoundedBox>

      {/* Brushed metal side trim rails */}
      <RoundedBox
        args={[0.05, 1.16, 0.42]}
        radius={0.02}
        smoothness={3}
        position={[0.49, 0.72, 0]}
      >
        <meshStandardMaterial
          color={palette.chassisMetal}
          roughness={0.28}
          metalness={0.78}
        />
      </RoundedBox>
      <RoundedBox
        args={[0.045, 0.52, 0.42]}
        radius={0.018}
        smoothness={3}
        position={[-0.485, 0.38, 0]}
      >
        <meshStandardMaterial
          color={palette.chassisMetal}
          roughness={0.28}
          metalness={0.78}
        />
      </RoundedBox>

      {/* Side Push-to-Talk guard collar & switch */}
      <mesh position={[-0.495, 0.9, 0]}>
        <boxGeometry args={[0.04, 0.54, 0.34]} />
        <meshStandardMaterial
          color={palette.chassisTrim}
          roughness={0.48}
          metalness={0.45}
        />
      </mesh>
      <mesh ref={pttMeshRef} position={[-0.478, 0.9, 0]}>
        <boxGeometry args={[0.1, 0.44, 0.26]} />
        <meshStandardMaterial
          color={role === 'tx' && active ? accentColor : palette.chassisTrim}
          emissive={role === 'tx' && active ? accentColor : '#000000'}
          emissiveIntensity={role === 'tx' && active ? 0.65 : 0}
          roughness={0.35}
          metalness={0.25}
        />
      </mesh>

      {/* Live CanvasTexture OLED LCD + protective glass sheen */}
      <mesh position={[0, 1.0, 0.282]}>
        <planeGeometry args={[0.66, 0.41]} />
        <meshStandardMaterial
          ref={lcdMatRef}
          emissive="#ffffff"
          emissiveIntensity={ledActive ? 0.96 : 0.48}
          roughness={0.18}
          metalness={0.06}
        />
      </mesh>
      <mesh position={[0, 1.0, 0.285]}>
        <planeGeometry args={[0.68, 0.43]} />
        <meshStandardMaterial
          color="#ffffff"
          transparent
          opacity={0.08}
          roughness={0.05}
          metalness={0.9}
          depthWrite={false}
        />
      </mesh>

      {/* Recessed speaker grille pocket & crisp horizontal ribs */}
      <mesh position={[0, 0.43, 0.278]}>
        <boxGeometry args={[0.6, 0.42, 0.01]} />
        <meshStandardMaterial
          color={palette.chassisGrip}
          roughness={0.85}
          metalness={0.1}
        />
      </mesh>
      {[-0.14, -0.07, 0, 0.07, 0.14].map((yOffset) => (
        <mesh key={yOffset} position={[0, 0.43 + yOffset, 0.284]}>
          <boxGeometry args={[0.54, 0.022, 0.012]} />
          <meshStandardMaterial
            color={palette.chassisMetal}
            roughness={0.4}
            metalness={0.62}
          />
        </mesh>
      ))}

      {/* RX Acoustic Speaker Wavefront Rings */}
      {role === 'rx' && (
        <group ref={ringsRef} position={[0, 0.43, 0]}>
          {[0, 1, 2].map((idx) => (
            <mesh key={idx} position={[0, 0, 0.32]}>
              <ringGeometry args={[0.38, 0.43, 36]} />
              <meshBasicMaterial
                color={palette.rxAccent}
                transparent
                opacity={0}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
          ))}
        </group>
      )}

      {/* Top shoulder guard lugs & fluted dual rotary knobs */}
      <mesh position={[-0.38, 1.55, 0]}>
        <boxGeometry args={[0.08, 0.14, 0.34]} />
        <meshStandardMaterial
          color={palette.chassisBezel}
          roughness={0.5}
          metalness={0.38}
        />
      </mesh>

      {/* Channel rotary encoder */}
      <group position={[-0.22, 1.58, 0]}>
        <mesh>
          <cylinderGeometry args={[0.095, 0.105, 0.2, 24]} />
          <meshStandardMaterial
            color={palette.chassisTrim}
            roughness={0.32}
            metalness={0.68}
          />
        </mesh>
        {KNOB_FLUTES.map((idx) => {
          const angle = (idx / KNOB_FLUTES.length) * Math.PI * 2;
          return (
            <mesh
              key={idx}
              position={[Math.cos(angle) * 0.098, 0, Math.sin(angle) * 0.098]}
              rotation={[0, -angle, 0]}
            >
              <boxGeometry args={[0.014, 0.18, 0.014]} />
              <meshStandardMaterial
                color={palette.chassisMetal}
                roughness={0.3}
                metalness={0.75}
              />
            </mesh>
          );
        })}
        <mesh position={[0, 0.104, 0.042]}>
          <boxGeometry args={[0.022, 0.012, 0.072]} />
          <meshStandardMaterial color="#F8FAFC" />
        </mesh>
      </group>

      {/* Volume / Squelch rotary encoder */}
      <group position={[0.02, 1.56, 0]}>
        <mesh>
          <cylinderGeometry args={[0.08, 0.088, 0.16, 24]} />
          <meshStandardMaterial
            color={palette.chassisTrim}
            roughness={0.32}
            metalness={0.68}
          />
        </mesh>
        {KNOB_FLUTES.map((idx) => {
          const angle = (idx / KNOB_FLUTES.length) * Math.PI * 2;
          return (
            <mesh
              key={idx}
              position={[Math.cos(angle) * 0.082, 0, Math.sin(angle) * 0.082]}
              rotation={[0, -angle, 0]}
            >
              <boxGeometry args={[0.012, 0.14, 0.012]} />
              <meshStandardMaterial
                color={palette.chassisMetal}
                roughness={0.3}
                metalness={0.75}
              />
            </mesh>
          );
        })}
        <mesh position={[0.026, 0.084, 0.028]}>
          <boxGeometry args={[0.02, 0.012, 0.056]} />
          <meshStandardMaterial color={accentColor} />
        </mesh>
      </group>

      {/* TX / RX status indicator LED */}
      <mesh position={[0.27, 1.4, 0.28]}>
        <sphereGeometry args={[0.044, 16, 16]} />
        <meshStandardMaterial
          color={ledActive ? accentColor : palette.chassisTrim}
          emissive={ledActive ? accentColor : '#000000'}
          emissiveIntensity={ledActive ? 2.1 : 0}
        />
      </mesh>

      {/* Hexagonal SMA bulkhead collar, strain-relief boot & quarter-wave whip */}
      <mesh position={[0.27, 1.54, 0]}>
        <cylinderGeometry args={[0.072, 0.086, 0.12, 6]} />
        <meshStandardMaterial
          color={palette.chassisMetal}
          roughness={0.2}
          metalness={0.88}
        />
      </mesh>
      <mesh position={[0.27, 1.62, 0]}>
        <cylinderGeometry args={[0.045, 0.062, 0.08, 16]} />
        <meshStandardMaterial
          color={palette.chassisGrip}
          roughness={0.62}
          metalness={0.18}
        />
      </mesh>
      {whipGrooveOffsets.map((yOff) => (
        <mesh key={yOff} position={[0.27, 1.61 + yOff, 0]}>
          <cylinderGeometry args={[0.044, 0.044, 0.016, 14]} />
          <meshStandardMaterial
            color={palette.chassisTrim}
            roughness={0.5}
            metalness={0.4}
          />
        </mesh>
      ))}
      <mesh
        ref={whipMeshRef}
        position={[0.27, 1.64 + initialWhipHeight / 2, 0]}
        scale={[1, initialWhipHeight, 1]}
      >
        <cylinderGeometry args={[0.021, 0.04, 1, 16]} />
        <meshStandardMaterial
          color={palette.whipMaterial}
          roughness={0.44}
          metalness={0.42}
        />
      </mesh>
      <mesh ref={tipMeshRef} position={[0.27, 1.64 + initialWhipHeight, 0]}>
        <sphereGeometry args={[0.04, 16, 16]} />
        <meshStandardMaterial
          color={accentColor}
          emissive={accentColor}
          emissiveIntensity={ledActive ? 1.15 : 0.2}
          roughness={0.25}
          metalness={0.3}
        />
      </mesh>
    </group>
  );
}
