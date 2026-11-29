import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { SceneThemePalette } from '../lib/theme';

interface RepeaterSummitModelProps {
  position?: [number, number, number];
  palette: SceneThemePalette;
  isTransmitting: boolean;
  isPaused: boolean;
  prefersReducedMotion: boolean;
  highlightCavities?: boolean;
  activeState?: 'idle' | 'uplink' | 'downlink' | 'both';
}

export interface SegmentTransformLocal {
  mid: THREE.Vector3;
  quatY: THREE.Quaternion;
  length: number;
}

function computeStrut(start: THREE.Vector3, end: THREE.Vector3): SegmentTransformLocal {
  const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
  const dir = new THREE.Vector3().subVectors(end, start).normalize();
  const quatY = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    dir,
  );
  return {
    mid,
    quatY,
    length: start.distanceTo(end),
  };
}

const MAST_BAYS: readonly [number, number][] = [
  [0.18, 0.8],
  [0.8, 1.65],
  [1.65, 2.5],
  [2.5, 3.3],
];

const MAST_LEGS: readonly [number, number][] = [
  [-0.19, -0.19],
  [0.19, -0.19],
  [-0.19, 0.19],
  [0.19, 0.19],
];

export function RepeaterSummitModel({
  position = [0, 0, 0],
  palette,
  isTransmitting,
  isPaused,
  prefersReducedMotion,
  highlightCavities = false,
  activeState = 'both',
}: RepeaterSummitModelProps) {
  const beaconMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const mastBracing = useMemo(() => {
    const struts: SegmentTransformLocal[] = [];
    const halfX = 0.19 * 0.65;
    const zFront = 0.19 * 0.65;
    const zBack = -0.19 * 0.65;

    for (const [y0, y1] of MAST_BAYS) {
      struts.push(
        computeStrut(
          new THREE.Vector3(0.3 - halfX, y0, zFront),
          new THREE.Vector3(0.3 + halfX, y1, zFront),
        ),
        computeStrut(
          new THREE.Vector3(0.3 + halfX, y0, zFront),
          new THREE.Vector3(0.3 - halfX, y1, zFront),
        ),
        computeStrut(
          new THREE.Vector3(0.3 - halfX, y0, zBack),
          new THREE.Vector3(0.3 + halfX, y1, zBack),
        ),
        computeStrut(
          new THREE.Vector3(0.3 + halfX, y0, zBack),
          new THREE.Vector3(0.3 - halfX, y1, zBack),
        ),
      );
    }
    return struts;
  }, []);

  useFrame(({ clock }) => {
    if (!beaconMatRef.current) return;
    if (!isTransmitting || activeState === 'idle') {
      beaconMatRef.current.emissiveIntensity = 0.25;
      return;
    }
    if (isPaused || prefersReducedMotion) {
      beaconMatRef.current.emissiveIntensity = 1.25;
      return;
    }
    const wave = 0.5 + 0.5 * Math.sin(clock.getElapsedTime() * Math.PI * 0.75);
    beaconMatRef.current.emissiveIntensity = 0.65 + wave * 1.15;
  });

  const beaconColor =
    activeState === 'downlink' ? palette.rxAccent : palette.txAccent;

  return (
    <group position={position}>
      {/* Foundation concrete pad */}
      <mesh position={[0, 0.08, 0]}>
        <boxGeometry args={[2.35, 0.16, 1.65]} />
        <meshStandardMaterial color={palette.repeaterPad} roughness={0.86} />
      </mesh>

      {/* Weatherproof equipment shelter & roof trim */}
      <mesh position={[-0.55, 0.46, 0]}>
        <boxGeometry args={[0.92, 0.66, 0.78]} />
        <meshStandardMaterial
          color={palette.repeaterShelter}
          roughness={0.52}
          metalness={0.25}
        />
      </mesh>
      <mesh position={[-0.55, 0.81, 0]}>
        <boxGeometry args={[0.98, 0.05, 0.84]} />
        <meshStandardMaterial
          color={palette.repeaterTrim}
          roughness={0.35}
          metalness={0.62}
        />
      </mesh>
      <mesh position={[-0.08, 0.48, 0.14]}>
        <boxGeometry args={[0.04, 0.36, 0.28]} />
        <meshStandardMaterial
          color={palette.rxAccent}
          emissive={palette.rxAccent}
          emissiveIntensity={isTransmitting ? 0.55 : 0.15}
        />
      </mesh>

      {/* 6-Cavity copper duplexer bank (3 RX uplink + 3 TX downlink resonators) */}
      <mesh position={[-0.55, 0.46, 0.44]}>
        <boxGeometry args={[0.74, 0.42, 0.08]} />
        <meshStandardMaterial
          color={palette.repeaterRack}
          roughness={0.62}
          metalness={0.38}
        />
      </mesh>
      {[-0.25, -0.15, -0.05, 0.05, 0.15, 0.25].map((cx, idx) => {
        const isRxCavity = idx < 3;
        const glowColor = isRxCavity ? palette.txAccent : palette.rxAccent;
        const cavityGlow =
          highlightCavities ||
          (activeState === 'uplink' && isRxCavity) ||
          (activeState === 'downlink' && !isRxCavity);
        return (
          <group key={idx} position={[-0.55 + cx, 0.46, 0.5]}>
            <mesh>
              <cylinderGeometry args={[0.036, 0.036, 0.34, 16]} />
              <meshStandardMaterial
                color={palette.repeaterCavity}
                emissive={cavityGlow ? glowColor : '#000000'}
                emissiveIntensity={cavityGlow ? 0.45 : 0}
                roughness={0.26}
                metalness={0.82}
              />
            </mesh>
            {/* Tuning plunger stem on top of each cavity */}
            <mesh position={[0, 0.21, 0]}>
              <cylinderGeometry args={[0.011, 0.011, 0.08, 8]} />
              <meshStandardMaterial
                color={palette.chassisMetal}
                roughness={0.25}
                metalness={0.85}
              />
            </mesh>
          </group>
        );
      })}

      {/* Angled photovoltaic solar panel array */}
      <group position={[-0.55, 0.94, -0.12]} rotation={[0.42, 0, 0]}>
        <mesh>
          <boxGeometry args={[0.84, 0.04, 0.52]} />
          <meshStandardMaterial
            color={palette.repeaterMast}
            roughness={0.32}
            metalness={0.72}
          />
        </mesh>
        <mesh position={[0, 0.025, 0]}>
          <boxGeometry args={[0.78, 0.015, 0.46]} />
          <meshStandardMaterial color="#162844" roughness={0.22} metalness={0.45} />
        </mesh>
      </group>

      {/* Open-frame lattice mast legs */}
      {MAST_LEGS.map(([lx, lz], idx) => (
        <mesh key={idx} position={[0.3 + lx * 0.65, 1.82, lz * 0.65]}>
          <cylinderGeometry args={[0.02, 0.032, 3.45, 8]} />
          <meshStandardMaterial
            color={palette.repeaterMast}
            metalness={0.64}
            roughness={0.32}
          />
        </mesh>
      ))}

      {/* Horizontal mast collars */}
      {[0.8, 1.65, 2.5, 3.3].map((ringY) => (
        <mesh key={ringY} position={[0.3, ringY, 0]}>
          <boxGeometry args={[0.34, 0.035, 0.34]} />
          <meshStandardMaterial
            color={palette.repeaterTrim}
            metalness={0.55}
            roughness={0.38}
          />
        </mesh>
      ))}

      {/* Diagonal lattice X cross-bracing */}
      {mastBracing.map((strut, idx) => (
        <mesh key={idx} position={strut.mid} quaternion={strut.quatY}>
          <cylinderGeometry args={[0.008, 0.008, strut.length, 6]} />
          <meshStandardMaterial
            color={palette.repeaterTrim}
            metalness={0.6}
            roughness={0.36}
          />
        </mesh>
      ))}

      {/* Vertical coaxial feedline */}
      <mesh position={[0.16, 1.98, 0.04]}>
        <cylinderGeometry args={[0.013, 0.013, 2.96, 8]} />
        <meshStandardMaterial
          color={palette.chassisGrip}
          roughness={0.6}
          metalness={0.25}
        />
      </mesh>

      {/* Collinear vertical fiberglass radome & beacon */}
      <mesh position={[0.3, 3.66, 0]}>
        <cylinderGeometry args={[0.028, 0.038, 0.96, 12]} />
        <meshStandardMaterial
          color={palette.repeaterRadome}
          metalness={0.48}
          roughness={0.24}
        />
      </mesh>
      <mesh position={[0.3, 4.18, 0]}>
        <sphereGeometry args={[0.06, 12, 12]} />
        <meshStandardMaterial
          ref={beaconMatRef}
          color={beaconColor}
          emissive={beaconColor}
          emissiveIntensity={1.25}
        />
      </mesh>
    </group>
  );
}
