import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { RfBandConfig } from '../lib/rfPhysics';
import type { SceneThemePalette } from '../lib/theme';

interface ModulationBenchProps {
  palette: SceneThemePalette;
  band: RfBandConfig;
  isTransmitting: boolean;
  isPaused: boolean;
  prefersReducedMotion: boolean;
}

const SAMPLE_COUNT = 160;
const START_X = -7.8;
const SPAN_X = 3.9;
const RIBBON_HALF_AUDIO = 0.036;
const RIBBON_HALF_CARRIER = 0.042;
const CALIBRATION_TICKS = [0.15, 0.32, 0.5, 0.68, 0.85];

function createRibbonGeometry(): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(SAMPLE_COUNT * 2 * 3);
  const indices: number[] = [];
  for (let i = 0; i < SAMPLE_COUNT - 1; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, c, b, d, c);
  }
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);
  return geo;
}

export function ModulationBench({
  palette,
  band,
  isTransmitting,
  isPaused,
  prefersReducedMotion,
}: ModulationBenchProps) {
  const phaseRef = useRef(0);
  const audioGeo = useMemo(() => createRibbonGeometry(), []);
  const carrierGeo = useMemo(() => createRibbonGeometry(), []);

  useEffect(() => {
    return () => {
      audioGeo.dispose();
      carrierGeo.dispose();
    };
  }, [audioGeo, carrierGeo]);

  useFrame((_state, delta) => {
    const audioAttr = audioGeo.getAttribute('position') as THREE.BufferAttribute;
    const carrierAttr = carrierGeo.getAttribute(
      'position',
    ) as THREE.BufferAttribute;

    if (!isPaused && !prefersReducedMotion) {
      phaseRef.current += delta * (isTransmitting ? 1.8 : 0.4);
    }

    const audioPos = audioAttr.array as Float32Array;
    const carrierPos = carrierAttr.array as Float32Array;
    const phase = phaseRef.current;
    const modDepth = isTransmitting ? 2.6 : 0.55;

    for (let i = 0; i < SAMPLE_COUNT; i++) {
      const u = i / (SAMPLE_COUNT - 1);
      const x = START_X + u * SPAN_X;
      const envelope = Math.sin(u * Math.PI);

      const voiceY =
        3.05 +
        (0.26 * Math.sin(u * Math.PI * 3.5 - phase) +
          0.11 * Math.sin(u * Math.PI * 7.0 - phase * 1.35)) *
          envelope;

      const baseIdx = i * 6;
      audioPos[baseIdx] = x;
      audioPos[baseIdx + 1] = voiceY - RIBBON_HALF_AUDIO;
      audioPos[baseIdx + 2] = 0.22;
      audioPos[baseIdx + 3] = x;
      audioPos[baseIdx + 4] = voiceY + RIBBON_HALF_AUDIO;
      audioPos[baseIdx + 5] = 0.22;

      const carrierPhase =
        u * Math.PI * 2 * band.carrierCycles -
        phase * 2.1 +
        modDepth * Math.cos(u * Math.PI * 3.5 - phase);
      const carrierY = 2.05 + 0.36 * Math.sin(carrierPhase) * envelope;

      carrierPos[baseIdx] = x;
      carrierPos[baseIdx + 1] = carrierY - RIBBON_HALF_CARRIER;
      carrierPos[baseIdx + 2] = 0;
      carrierPos[baseIdx + 3] = x;
      carrierPos[baseIdx + 4] = carrierY + RIBBON_HALF_CARRIER;
      carrierPos[baseIdx + 5] = 0;
    }

    audioAttr.needsUpdate = true;
    carrierAttr.needsUpdate = true;
  });

  return (
    <group>
      {/* Reference datum rails */}
      <mesh position={[START_X + SPAN_X / 2, 3.05, 0.2]}>
        <boxGeometry args={[SPAN_X, 0.014, 0.014]} />
        <meshBasicMaterial color={palette.datumRail} transparent opacity={0.62} />
      </mesh>
      <mesh position={[START_X + SPAN_X / 2, 2.05, -0.02]}>
        <boxGeometry args={[SPAN_X, 0.014, 0.014]} />
        <meshBasicMaterial color={palette.datumRail} transparent opacity={0.62} />
      </mesh>

      {/* End-cap calibration stanchions */}
      {[START_X, START_X + SPAN_X].map((capX) => (
        <mesh key={capX} position={[capX, 2.55, 0.1]}>
          <boxGeometry args={[0.018, 1.18, 0.018]} />
          <meshBasicMaterial color={palette.datumRail} transparent opacity={0.7} />
        </mesh>
      ))}

      {/* Calibration ticks along speech and FM carrier rails */}
      {CALIBRATION_TICKS.map((u) => (
        <group key={u}>
          <mesh position={[START_X + u * SPAN_X, 3.05, 0.2]}>
            <boxGeometry args={[0.012, 0.09, 0.012]} />
            <meshBasicMaterial
              color={palette.datumRail}
              transparent
              opacity={0.68}
            />
          </mesh>
          <mesh position={[START_X + u * SPAN_X, 2.05, -0.02]}>
            <boxGeometry args={[0.012, 0.09, 0.012]} />
            <meshBasicMaterial
              color={palette.datumRail}
              transparent
              opacity={0.68}
            />
          </mesh>
        </group>
      ))}

      {/* Subtle phase tie posts connecting speech track to FM carrier track */}
      {[0.2, 0.38, 0.56, 0.74].map((u) => (
        <mesh key={u} position={[START_X + u * SPAN_X, 2.55, 0.11]}>
          <boxGeometry args={[0.012, 0.98, 0.012]} />
          <meshBasicMaterial
            color={palette.datumRail}
            transparent
            opacity={0.48}
          />
        </mesh>
      ))}

      {/* Precision 3D baseband speech ribbon */}
      <mesh geometry={audioGeo}>
        <meshBasicMaterial
          color={palette.rxAccent}
          side={THREE.DoubleSide}
          transparent
          opacity={isTransmitting ? 0.94 : 0.38}
        />
      </mesh>

      {/* Precision 3D FM carrier ribbon */}
      <mesh geometry={carrierGeo}>
        <meshBasicMaterial
          color={palette.txAccent}
          side={THREE.DoubleSide}
          transparent
          opacity={isTransmitting ? 0.94 : 0.38}
        />
      </mesh>
    </group>
  );
}
