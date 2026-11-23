import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { LinkBudgetResult, RfBandConfig } from '../lib/rfPhysics';
import {
  RX_POSITION,
  TX_POSITION,
  getBaseRidgeHeight,
  getDynamicRidgeDelta,
  getSpurMask,
} from './sceneMath';

interface TerrainRepeaterLinkProps {
  band: RfBandConfig;
  linkBudget: LinkBudgetResult;
  distanceKm: number;
  ridgeOffsetMeters: number;
  isTransmitting: boolean;
  isPaused: boolean;
  prefersReducedMotion: boolean;
}

const TERRAIN_VERTEX_SHADER = `
  attribute float aSpurMask;
  uniform float uRidgeLift;
  varying float vElevation;
  varying vec2 vWorldXZ;
  varying float vSpurMask;

  void main() {
    vec3 pos = position;
    pos.y += aSpurMask * uRidgeLift;
    vElevation = pos.y;
    vWorldXZ = pos.xz;
    vSpurMask = aSpurMask;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const TERRAIN_FRAGMENT_SHADER = `
  varying float vElevation;
  varying vec2 vWorldXZ;
  varying float vSpurMask;

  void main() {
    float contourDist = abs(fract(vElevation * 3.1) - 0.5);
    float contourLine = 1.0 - smoothstep(0.0, 0.045, contourDist);

    vec3 valleyCol = vec3(0.068, 0.095, 0.132);
    vec3 ridgeCol = vec3(0.118, 0.162, 0.218);
    float elevFactor = clamp((vElevation + 0.5) / 5.2, 0.0, 1.0);
    vec3 baseCol = mix(valleyCol, ridgeCol, elevFactor);

    vec3 contourCol = mix(vec3(0.17, 0.26, 0.36), vec3(0.24, 0.37, 0.49), vSpurMask);
    vec3 lit = mix(baseCol, contourCol, contourLine * 0.55);

    float radialDist = length(vWorldXZ * vec2(0.068, 0.11));
    float edgeFade = smoothstep(0.68, 1.05, radialDist);
    vec3 bgCol = vec3(0.043, 0.059, 0.078);
    gl_FragColor = vec4(mix(lit, bgCol, edgeFade), 1.0);
  }
`;

const FRESNEL_VERTEX_SHADER = `
  varying vec3 vNormalWorld;
  varying vec3 vViewDir;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const FRESNEL_FRAGMENT_SHADER = `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec3 vNormalWorld;
  varying vec3 vViewDir;
  varying vec2 vUv;

  void main() {
    float rim = pow(1.0 - abs(dot(normalize(vNormalWorld), normalize(vViewDir))), 1.75);
    float lonLines = 1.0 - smoothstep(0.0, 0.035, abs(fract(vUv.x * 12.0) - 0.5));
    float latLines = 1.0 - smoothstep(0.0, 0.04, abs(fract(vUv.y * 8.0) - 0.5));
    float grid = max(lonLines, latLines) * 0.55;
    float alpha = clamp((rim * 0.52 + grid * 0.42 + 0.04) * uOpacity, 0.0, 0.85);
    gl_FragColor = vec4(uColor, alpha);
  }
`;

const PACKET_COUNT = 12;

export function TerrainRepeaterLink({
  band,
  linkBudget,
  distanceKm,
  ridgeOffsetMeters,
  isTransmitting,
  isPaused,
  prefersReducedMotion,
}: TerrainRepeaterLinkProps) {
  const beaconMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const terrainMatRef = useRef<THREE.ShaderMaterial>(null);
  const fresnelMatRef = useRef<THREE.ShaderMaterial>(null);
  const uplinkPacketsRef = useRef<THREE.InstancedMesh>(null);
  const downlinkPacketsRef = useRef<THREE.InstancedMesh>(null);
  const packetPhaseRef = useRef(0);
  const liftRef = useRef(getDynamicRidgeDelta(ridgeOffsetMeters));
  const dummyObj = useRef(new THREE.Object3D());
  const tmpPos = useRef(new THREE.Vector3());

  const terrainGeometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(30, 18, 120, 68);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const spurMask = new Float32Array(pos.count);

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, getBaseRidgeHeight(x, z));
      spurMask[i] = getSpurMask(x, z);
    }

    geo.setAttribute('aSpurMask', new THREE.BufferAttribute(spurMask, 1));
    geo.computeVertexNormals();
    return geo;
  }, []);

  const terrainUniforms = useMemo(
    () => ({
      uRidgeLift: { value: getDynamicRidgeDelta(-45) },
    }),
    [],
  );

  const fresnelUniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color('#67BFE0') },
      uOpacity: { value: 0.72 },
    }),
    [],
  );

  const summitY = useMemo(() => getBaseRidgeHeight(0, 0), []);
  const txTip = useMemo(
    () =>
      new THREE.Vector3(
        TX_POSITION[0] + 0.27,
        TX_POSITION[1] + 1.62 + 0.85 * band.whipScale + 0.45,
        0,
      ),
    [band.whipScale],
  );
  const repeaterFeed = useMemo(
    () => new THREE.Vector3(0.3, summitY + 3.55, 0),
    [summitY],
  );
  const rxTip = useMemo(
    () =>
      new THREE.Vector3(
        RX_POSITION[0] + 0.27,
        RX_POSITION[1] + 1.62 + 0.85 * band.whipScale + 0.45,
        0,
      ),
    [band.whipScale],
  );

  const {
    uplinkLine,
    downlinkLine,
    directBlockedLine,
    uplinkMid,
    uplinkQuat,
    uplinkLength,
  } = useMemo(() => {
    const upGeo = new THREE.BufferGeometry().setFromPoints([txTip, repeaterFeed]);
    const upMat = new THREE.LineBasicMaterial({
      color: '#F2A649',
      transparent: true,
      opacity: 0.88,
    });

    const downGeo = new THREE.BufferGeometry().setFromPoints([
      repeaterFeed,
      rxTip,
    ]);
    const downMat = new THREE.LineBasicMaterial({
      color: '#67BFE0',
      transparent: true,
      opacity: 0.88,
    });

    const directGeo = new THREE.BufferGeometry().setFromPoints([txTip, rxTip]);
    const directMat = new THREE.LineDashedMaterial({
      color: '#5E738E',
      dashSize: 0.35,
      gapSize: 0.25,
      transparent: true,
      opacity: 0.42,
    });
    const directLine = new THREE.Line(directGeo, directMat);
    directLine.computeLineDistances();

    const mid = new THREE.Vector3()
      .addVectors(txTip, repeaterFeed)
      .multiplyScalar(0.5);
    const dir = new THREE.Vector3()
      .subVectors(repeaterFeed, txTip)
      .normalize();
    const quat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(1, 0, 0),
      dir,
    );
    const length = txTip.distanceTo(repeaterFeed);

    return {
      uplinkLine: new THREE.Line(upGeo, upMat),
      downlinkLine: new THREE.Line(downGeo, downMat),
      directBlockedLine: directLine,
      uplinkMid: mid,
      uplinkQuat: quat,
      uplinkLength: length,
    };
  }, [txTip, repeaterFeed, rxTip]);

  useEffect(() => {
    return () => {
      terrainGeometry.dispose();
    };
  }, [terrainGeometry]);

  useEffect(() => {
    return () => {
      uplinkLine.geometry.dispose();
      (uplinkLine.material as THREE.Material).dispose();
      downlinkLine.geometry.dispose();
      (downlinkLine.material as THREE.Material).dispose();
      directBlockedLine.geometry.dispose();
      (directBlockedLine.material as THREE.Material).dispose();
    };
  }, [uplinkLine, downlinkLine, directBlockedLine]);

  useEffect(() => {
    if (!fresnelMatRef.current) {
      return;
    }
    const colorHex =
      linkBudget.clearanceStatus === 'clear'
        ? '#67BFE0'
        : linkBudget.clearanceStatus === 'marginal'
          ? '#F2A649'
          : '#F07167';
    fresnelMatRef.current.uniforms.uColor.value.set(colorHex);
  }, [linkBudget.clearanceStatus]);

  useFrame(({ clock }, delta) => {
    const targetLift = getDynamicRidgeDelta(ridgeOffsetMeters);
    liftRef.current = THREE.MathUtils.lerp(
      liftRef.current,
      targetLift,
      prefersReducedMotion ? 1 : 1 - Math.exp(-delta * 9),
    );
    if (terrainMatRef.current) {
      terrainMatRef.current.uniforms.uRidgeLift.value = liftRef.current;
    }

    if (fresnelMatRef.current) {
      fresnelMatRef.current.uniforms.uOpacity.value = isTransmitting
        ? 0.78
        : 0.32;
    }

    if (beaconMatRef.current) {
      if (isPaused || prefersReducedMotion) {
        beaconMatRef.current.emissiveIntensity = 1.25;
      } else {
        const wave = 0.5 + 0.5 * Math.sin(clock.getElapsedTime() * Math.PI * 0.7);
        beaconMatRef.current.emissiveIntensity = 0.65 + wave * 1.15;
      }
    }

    if (!isPaused && !prefersReducedMotion && isTransmitting) {
      packetPhaseRef.current = (packetPhaseRef.current + delta * 0.34) % 1;
    }

    const obj = dummyObj.current;
    const pos = tmpPos.current;
    const isObstructed = linkBudget.clearanceStatus === 'obstructed';

    if (uplinkPacketsRef.current) {
      for (let i = 0; i < PACKET_COUNT; i++) {
        const t = (packetPhaseRef.current + i / PACKET_COUNT) % 1;
        pos.lerpVectors(txTip, repeaterFeed, t);
        obj.position.copy(pos);
        const atten = isObstructed && t > 0.48 ? 0.42 : 1.0;
        const scale = isTransmitting ? 0.065 * atten : 0.001;
        obj.scale.setScalar(scale);
        obj.updateMatrix();
        uplinkPacketsRef.current.setMatrixAt(i, obj.matrix);
      }
      uplinkPacketsRef.current.instanceMatrix.needsUpdate = true;
    }

    if (downlinkPacketsRef.current) {
      const rxActive = isTransmitting && linkBudget.squelchOpen;
      for (let i = 0; i < PACKET_COUNT; i++) {
        const t = (packetPhaseRef.current + i / PACKET_COUNT) % 1;
        pos.lerpVectors(repeaterFeed, rxTip, t);
        obj.position.copy(pos);
        const scale = rxActive ? 0.065 : 0.001;
        obj.scale.setScalar(scale);
        obj.updateMatrix();
        downlinkPacketsRef.current.setMatrixAt(i, obj.matrix);
      }
      downlinkPacketsRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  const fresnelRadius =
    0.72 * band.fresnelScale * Math.sqrt(Math.max(2, distanceKm) / 10);

  return (
    <group>
      {/* GPU-Deformed Topographic Contour Terrain */}
      <mesh geometry={terrainGeometry}>
        <shaderMaterial
          ref={terrainMatRef}
          vertexShader={TERRAIN_VERTEX_SHADER}
          fragmentShader={TERRAIN_FRAGMENT_SHADER}
          uniforms={terrainUniforms}
        />
      </mesh>

      {/* Direct blocked LOS chord passing through mountain mass */}
      <primitive object={directBlockedLine} />

      {/* Hilltop Repeater Station */}
      <group position={[0, summitY, 0]}>
        <mesh position={[0, 0.08, 0]}>
          <boxGeometry args={[2.35, 0.16, 1.65]} />
          <meshStandardMaterial color="#253140" roughness={0.86} />
        </mesh>

        <mesh position={[-0.55, 0.46, 0]}>
          <boxGeometry args={[0.92, 0.66, 0.78]} />
          <meshStandardMaterial color="#1d2734" roughness={0.58} metalness={0.28} />
        </mesh>
        <mesh position={[-0.08, 0.48, 0.14]}>
          <boxGeometry args={[0.04, 0.36, 0.28]} />
          <meshStandardMaterial
            color="#67BFE0"
            emissive="#67BFE0"
            emissiveIntensity={isTransmitting ? 0.55 : 0.15}
          />
        </mesh>

        {/* Exterior cavity duplexer rack (6 tuned copper/brass cans) */}
        <mesh position={[-0.55, 0.46, 0.44]}>
          <boxGeometry args={[0.74, 0.42, 0.08]} />
          <meshStandardMaterial color="#141c27" roughness={0.7} metalness={0.35} />
        </mesh>
        {[-0.25, -0.15, -0.05, 0.05, 0.15, 0.25].map((cx, idx) => (
          <mesh key={idx} position={[-0.55 + cx, 0.46, 0.5]}>
            <cylinderGeometry args={[0.036, 0.036, 0.34, 14]} />
            <meshStandardMaterial
              color="#c28b4c"
              roughness={0.26}
              metalness={0.82}
            />
          </mesh>
        ))}

        {/* Angled photovoltaic solar panel array */}
        <group position={[-0.55, 0.92, -0.12]} rotation={[0.42, 0, 0]}>
          <mesh>
            <boxGeometry args={[0.84, 0.04, 0.52]} />
            <meshStandardMaterial color="#8fa3b8" roughness={0.35} metalness={0.7} />
          </mesh>
          <mesh position={[0, 0.025, 0]}>
            <boxGeometry args={[0.78, 0.015, 0.46]} />
            <meshStandardMaterial color="#142338" roughness={0.22} metalness={0.45} />
          </mesh>
        </group>

        {/* Open-frame lattice mast legs */}
        {[
          [-0.19, -0.19],
          [0.19, -0.19],
          [-0.19, 0.19],
          [0.19, 0.19],
        ].map(([lx, lz], idx) => (
          <mesh key={idx} position={[0.3 + lx * 0.65, 1.82, lz * 0.65]}>
            <cylinderGeometry args={[0.02, 0.032, 3.45, 8]} />
            <meshStandardMaterial color="#8395ab" metalness={0.62} roughness={0.34} />
          </mesh>
        ))}

        {/* Horizontal mast collars */}
        {[0.8, 1.65, 2.5, 3.3].map((ringY) => (
          <mesh key={ringY} position={[0.3, ringY, 0]}>
            <boxGeometry args={[0.34, 0.035, 0.34]} />
            <meshStandardMaterial color="#5c6e84" metalness={0.5} roughness={0.4} />
          </mesh>
        ))}

        {/* Collinear vertical radome & aviation beacon */}
        <mesh position={[0.3, 3.66, 0]}>
          <cylinderGeometry args={[0.028, 0.038, 0.96, 12]} />
          <meshStandardMaterial color="#d3dde8" metalness={0.68} roughness={0.24} />
        </mesh>
        <mesh position={[0.3, 4.18, 0]}>
          <sphereGeometry args={[0.06, 12, 12]} />
          <meshStandardMaterial
            ref={beaconMatRef}
            color="#F2A649"
            emissive="#F2A649"
            emissiveIntensity={1.25}
          />
        </mesh>
      </group>

      {/* Uplink & Downlink RF Rays + Animated Instanced Wave Packets */}
      <primitive object={uplinkLine} />
      <primitive object={downlinkLine} />

      <instancedMesh
        ref={uplinkPacketsRef}
        args={[undefined, undefined, PACKET_COUNT]}
      >
        <sphereGeometry args={[1, 10, 10]} />
        <meshBasicMaterial color="#F2A649" />
      </instancedMesh>

      <instancedMesh
        ref={downlinkPacketsRef}
        args={[undefined, undefined, PACKET_COUNT]}
      >
        <sphereGeometry args={[1, 10, 10]} />
        <meshBasicMaterial color="#67BFE0" />
      </instancedMesh>

      {/* 1st Fresnel Zone Clearance Ellipsoid (Custom GLSL Shader) */}
      <mesh
        position={uplinkMid}
        quaternion={uplinkQuat}
        scale={[uplinkLength * 0.49, fresnelRadius, fresnelRadius]}
      >
        <sphereGeometry args={[1, 36, 20]} />
        <shaderMaterial
          ref={fresnelMatRef}
          vertexShader={FRESNEL_VERTEX_SHADER}
          fragmentShader={FRESNEL_FRAGMENT_SHADER}
          uniforms={fresnelUniforms}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}
