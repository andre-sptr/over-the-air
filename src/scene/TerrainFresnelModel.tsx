import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { LinkBudgetResult, RfBandConfig } from '../lib/rfPhysics';
import type { SceneThemePalette } from '../lib/theme';
import { RepeaterSummitModel } from './RepeaterSummitModel';
import {
  REPEATER_FEED_OFFSET,
  RX_POSITION,
  TX_POSITION,
  getBaseRidgeHeight,
  getDynamicRidgeDelta,
  getSpurMask,
} from './sceneMath';

interface TerrainFresnelModelProps {
  palette: SceneThemePalette;
  band: RfBandConfig;
  linkBudget: LinkBudgetResult;
  distanceKm: number;
  ridgeOffsetMeters: number;
  isTransmitting: boolean;
  isPaused: boolean;
  prefersReducedMotion: boolean;
  showFresnelEllipsoid?: boolean;
  linkMode?: 'repeater' | 'simplex';
  showRadios?: boolean;
}

const TERRAIN_VERTEX_SHADER = `
  attribute float aSpurMask;
  uniform float uRidgeLift;
  varying float vElevation;
  varying vec2 vWorldXZ;
  varying float vSpurMask;
  varying vec3 vNormalSmooth;

  float evalTerrainHeight(vec2 xz, float ridgeLift) {
    float summit = 2.7 * exp(-(xz.x * xz.x) / 10.5) * (0.88 + 0.12 * cos(xz.y * 0.35));
    float spurMask = exp(-((xz.x + 4.35) * (xz.x + 4.35)) / 3.6) * (0.86 + 0.14 * cos(xz.y * 0.45));
    float ripple = 0.16 * sin(xz.x * 0.42) * cos(xz.y * 0.44);
    return summit + (3.55 + ridgeLift) * spurMask + ripple - 0.35;
  }

  void main() {
    vec3 pos = position;
    pos.y += aSpurMask * uRidgeLift;
    vElevation = pos.y;
    vWorldXZ = pos.xz;
    vSpurMask = aSpurMask;

    float hC = evalTerrainHeight(pos.xz, uRidgeLift);
    float hX = evalTerrainHeight(pos.xz + vec2(0.12, 0.0), uRidgeLift);
    float hZ = evalTerrainHeight(pos.xz + vec2(0.0, 0.12), uRidgeLift);
    vec3 localNormal = normalize(vec3(hC - hX, 0.12, hC - hZ));
    vNormalSmooth = normalize(mat3(modelMatrix) * localNormal);

    vec4 worldPos = modelMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const TERRAIN_FRAGMENT_SHADER = `
  uniform vec3 uValleyColor;
  uniform vec3 uRidgeColor;
  uniform vec3 uSlopeColor;
  uniform vec3 uContourColor;
  uniform vec3 uSpurContourColor;
  uniform float uContourStrength;
  uniform float uHillshadeStrength;

  varying float vElevation;
  varying vec2 vWorldXZ;
  varying float vSpurMask;
  varying vec3 vNormalSmooth;

  void main() {
    vec3 fNormal = normalize(vNormalSmooth);
    vec3 sunDir = normalize(vec3(0.55, 0.78, 0.35));
    float hillshade = clamp(dot(fNormal, sunDir), 0.18, 1.0);

    float contourDist = abs(fract(vElevation * 3.1) - 0.5);
    float contourLine = 1.0 - smoothstep(0.0, 0.055, contourDist);

    float elevFactor = clamp((vElevation + 0.5) / 5.2, 0.0, 1.0);
    vec3 baseCol = mix(uValleyColor, uRidgeColor, elevFactor);
    baseCol = mix(baseCol, uSlopeColor, elevFactor * 0.28);
    baseCol *= mix(
      1.0 - uHillshadeStrength,
      1.0 + uHillshadeStrength * 0.42,
      hillshade
    );

    vec3 contourCol = mix(uContourColor, uSpurContourColor, vSpurMask);
    vec3 lit = mix(baseCol, contourCol, contourLine * uContourStrength);

    // Smooth radial island fade to transparent alpha for frameless editorial paper
    float radialDist = length(vWorldXZ * vec2(0.056, 0.118));
    float edgeFade = smoothstep(0.32, 0.84, radialDist);
    float alpha = 1.0 - edgeFade;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(lit, alpha);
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
  uniform float uIsLight;
  varying vec3 vNormalWorld;
  varying vec3 vViewDir;
  varying vec2 vUv;

  void main() {
    float rim = pow(1.0 - abs(dot(normalize(vNormalWorld), normalize(vViewDir))), 2.0);
    float lonLines = 1.0 - smoothstep(0.0, 0.035, abs(fract(vUv.x * 10.0) - 0.5));
    float latLines = 1.0 - smoothstep(0.0, 0.04, abs(fract(vUv.y * 7.0) - 0.5));
    float grid = max(lonLines, latLines) * mix(0.55, 0.72, uIsLight);
    float floorFill = mix(0.05, 0.09, uIsLight);
    float alpha = clamp((rim * 0.52 + grid * 0.46 + floorFill) * uOpacity, 0.0, 0.85);
    gl_FragColor = vec4(uColor, alpha);
  }
`;

const PACKET_COUNT = 16;

interface SegmentTransform {
  mid: THREE.Vector3;
  quatY: THREE.Quaternion;
  quatX: THREE.Quaternion;
  length: number;
}

function computeSegmentTransform(
  start: THREE.Vector3,
  end: THREE.Vector3,
): SegmentTransform {
  const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
  const dir = new THREE.Vector3().subVectors(end, start).normalize();
  const quatY = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    dir,
  );
  const quatX = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(1, 0, 0),
    dir,
  );
  return {
    mid,
    quatY,
    quatX,
    length: start.distanceTo(end),
  };
}

export function TerrainFresnelModel({
  palette,
  band,
  linkBudget,
  distanceKm,
  ridgeOffsetMeters,
  isTransmitting,
  isPaused,
  prefersReducedMotion,
  showFresnelEllipsoid = true,
  linkMode = 'repeater',
  showRadios = false,
}: TerrainFresnelModelProps) {
  const terrainMatRef = useRef<THREE.ShaderMaterial>(null);
  const fresnelMatRef = useRef<THREE.ShaderMaterial>(null);
  const uplinkPacketsRef = useRef<THREE.InstancedMesh>(null);
  const downlinkPacketsRef = useRef<THREE.InstancedMesh>(null);
  const packetPhaseRef = useRef(0);
  const liftRef = useRef(getDynamicRidgeDelta(ridgeOffsetMeters));
  const dummyObj = useRef(new THREE.Object3D());
  const tmpPos = useRef(new THREE.Vector3());

  const terrainGeometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(52, 34, 140, 86);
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
      uValleyColor: { value: new THREE.Color('#E8ECEF') },
      uRidgeColor: { value: new THREE.Color('#CBD5E1') },
      uSlopeColor: { value: new THREE.Color('#DBEAFE') },
      uContourColor: { value: new THREE.Color('#64748B') },
      uSpurContourColor: { value: new THREE.Color('#1D4ED8') },
      uContourStrength: { value: 0.48 },
      uHillshadeStrength: { value: 0.25 },
    }),
    [],
  );

  const fresnelUniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color('#047857') },
      uOpacity: { value: 0.8 },
      uIsLight: { value: 1 },
    }),
    [],
  );

  useEffect(() => {
    if (!terrainMatRef.current) return;
    const u = terrainMatRef.current.uniforms;
    u.uValleyColor.value.set(palette.terrainValley);
    u.uRidgeColor.value.set(palette.terrainRidge);
    u.uSlopeColor.value.set(palette.terrainSlope);
    u.uContourColor.value.set(palette.terrainContour);
    u.uSpurContourColor.value.set(palette.terrainSpurContour);
    u.uContourStrength.value = palette.terrainContourStrength;
    u.uHillshadeStrength.value = palette.terrainHillshadeStrength;
  }, [
    palette.terrainValley,
    palette.terrainRidge,
    palette.terrainSlope,
    palette.terrainContour,
    palette.terrainSpurContour,
    palette.terrainContourStrength,
    palette.terrainHillshadeStrength,
  ]);

  const summitY = useMemo(() => getBaseRidgeHeight(0, 0), []);
  const whipHeight = 0.85 * band.whipScale + 0.45;

  const txTip = useMemo(
    () =>
      new THREE.Vector3(
        TX_POSITION[0] + 0.27,
        TX_POSITION[1] + 1.64 + whipHeight,
        0,
      ),
    [whipHeight],
  );
  const repeaterFeed = useMemo(
    () =>
      new THREE.Vector3(
        REPEATER_FEED_OFFSET[0],
        summitY + REPEATER_FEED_OFFSET[1],
        REPEATER_FEED_OFFSET[2],
      ),
    [summitY],
  );
  const rxTip = useMemo(
    () =>
      new THREE.Vector3(
        RX_POSITION[0] + 0.27,
        RX_POSITION[1] + 1.64 + whipHeight,
        0,
      ),
    [whipHeight],
  );

  const mountainHitPoint = useMemo(() => new THREE.Vector3(-4.2, 2.35, 0), []);

  const uplinkSeg = useMemo(
    () => computeSegmentTransform(txTip, repeaterFeed),
    [txTip, repeaterFeed],
  );
  const downlinkSeg = useMemo(
    () => computeSegmentTransform(repeaterFeed, rxTip),
    [repeaterFeed, rxTip],
  );
  const simplexBlockedSeg = useMemo(
    () => computeSegmentTransform(txTip, mountainHitPoint),
    [txTip, mountainHitPoint],
  );

  const directBlockedLine = useMemo(() => {
    const directGeo = new THREE.BufferGeometry().setFromPoints([txTip, rxTip]);
    const directMat = new THREE.LineDashedMaterial({
      color: palette.directBlockedLine,
      dashSize: 0.35,
      gapSize: 0.25,
      transparent: true,
      opacity: linkMode === 'simplex' ? 0.85 : 0.35,
    });
    const directLine = new THREE.Line(directGeo, directMat);
    directLine.computeLineDistances();
    return directLine;
  }, [txTip, rxTip, palette.directBlockedLine, linkMode]);

  useEffect(() => {
    return () => {
      terrainGeometry.dispose();
    };
  }, [terrainGeometry]);

  useEffect(() => {
    return () => {
      directBlockedLine.geometry.dispose();
      (directBlockedLine.material as THREE.Material).dispose();
    };
  }, [directBlockedLine]);

  useEffect(() => {
    if (!fresnelMatRef.current) return;
    const colorHex =
      linkBudget.clearanceStatus === 'clear'
        ? palette.rxAccent
        : linkBudget.clearanceStatus === 'marginal'
          ? palette.marginalAccent
          : palette.obstructedAccent;
    fresnelMatRef.current.uniforms.uColor.value.set(colorHex);
    fresnelMatRef.current.uniforms.uIsLight.value = palette.useAdditiveBlending
      ? 0.0
      : 1.0;
  }, [
    linkBudget.clearanceStatus,
    palette.rxAccent,
    palette.marginalAccent,
    palette.obstructedAccent,
    palette.useAdditiveBlending,
  ]);

  useFrame((_state, delta) => {
    const targetLift = getDynamicRidgeDelta(ridgeOffsetMeters);
    liftRef.current = THREE.MathUtils.lerp(
      liftRef.current,
      targetLift,
      prefersReducedMotion ? 1 : 1 - Math.exp(-delta * 5),
    );
    if (terrainMatRef.current) {
      terrainMatRef.current.uniforms.uRidgeLift.value = liftRef.current;
    }

    if (fresnelMatRef.current) {
      fresnelMatRef.current.uniforms.uOpacity.value = isTransmitting ? 0.86 : 0.4;
    }

    if (!isPaused && !prefersReducedMotion && isTransmitting) {
      packetPhaseRef.current = (packetPhaseRef.current + delta * 0.32) % 1;
    }

    const obj = dummyObj.current;
    const pos = tmpPos.current;
    const isObstructed = linkBudget.clearanceStatus === 'obstructed';

    if (uplinkPacketsRef.current) {
      const showUplink = isTransmitting && linkMode === 'repeater';
      obj.quaternion.copy(uplinkSeg.quatY);
      for (let i = 0; i < PACKET_COUNT; i++) {
        const t = (packetPhaseRef.current + i / PACKET_COUNT) % 1;
        pos.lerpVectors(txTip, repeaterFeed, t);
        obj.position.copy(pos);
        const atten = isObstructed && t > 0.48 ? 0.45 : 1.0;
        const scale = showUplink ? 0.068 * atten : 0.001;
        obj.scale.setScalar(scale);
        obj.updateMatrix();
        uplinkPacketsRef.current.setMatrixAt(i, obj.matrix);
      }
      uplinkPacketsRef.current.instanceMatrix.needsUpdate = true;
    }

    if (downlinkPacketsRef.current) {
      const rxActive =
        isTransmitting && linkMode === 'repeater' && linkBudget.squelchOpen;
      obj.quaternion.copy(downlinkSeg.quatY);
      for (let i = 0; i < PACKET_COUNT; i++) {
        const t = (packetPhaseRef.current + i / PACKET_COUNT) % 1;
        pos.lerpVectors(repeaterFeed, rxTip, t);
        obj.position.copy(pos);
        const scale = rxActive ? 0.068 : 0.001;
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
      {/* GPU-Deformed Hillshaded Topographic Island fading cleanly into page */}
      <mesh geometry={terrainGeometry}>
        <shaderMaterial
          ref={terrainMatRef}
          vertexShader={TERRAIN_VERTEX_SHADER}
          fragmentShader={TERRAIN_FRAGMENT_SHADER}
          uniforms={terrainUniforms}
          transparent
        />
      </mesh>

      {/* Direct blocked ray line across valley */}
      <primitive object={directBlockedLine} />

      {/* Hilltop Repeater Station */}
      <RepeaterSummitModel
        position={[0, summitY, 0]}
        palette={palette}
        isTransmitting={isTransmitting && linkMode === 'repeater'}
        isPaused={isPaused}
        prefersReducedMotion={prefersReducedMotion}
        activeState={
          linkMode === 'repeater' && isTransmitting ? 'both' : 'idle'
        }
      />

      {/* Optional compact TX/RX markers when HandheldTransceivers are not mounted */}
      {!showRadios && (
        <>
          <mesh position={[TX_POSITION[0] + 0.27, TX_POSITION[1] + 1.0, 0]}>
            <cylinderGeometry args={[0.04, 0.06, 2.0, 12]} />
            <meshStandardMaterial color={palette.chassisBody} />
          </mesh>
          <mesh position={txTip}>
            <sphereGeometry args={[0.11, 14, 14]} />
            <meshStandardMaterial
              color={palette.txAccent}
              emissive={palette.txAccent}
              emissiveIntensity={0.8}
            />
          </mesh>
        </>
      )}

      {/* Repeater Uplink & Downlink Beams */}
      {linkMode === 'repeater' && (
        <>
          <group position={uplinkSeg.mid} quaternion={uplinkSeg.quatY}>
            <mesh>
              <cylinderGeometry
                args={[0.024, 0.024, uplinkSeg.length, 10, 1]}
              />
              <meshBasicMaterial
                color={palette.txAccent}
                transparent
                opacity={isTransmitting ? 0.9 : 0.28}
              />
            </mesh>
            <mesh>
              <cylinderGeometry
                args={[0.058, 0.058, uplinkSeg.length, 10, 1]}
              />
              <meshBasicMaterial
                color={palette.txAccent}
                transparent
                opacity={isTransmitting ? 0.22 : 0.05}
                depthWrite={false}
              />
            </mesh>
          </group>

          <group position={downlinkSeg.mid} quaternion={downlinkSeg.quatY}>
            <mesh>
              <cylinderGeometry
                args={[0.024, 0.024, downlinkSeg.length, 10, 1]}
              />
              <meshBasicMaterial
                color={palette.rxAccent}
                transparent
                opacity={
                  isTransmitting && linkBudget.squelchOpen ? 0.9 : 0.25
                }
              />
            </mesh>
            <mesh>
              <cylinderGeometry
                args={[0.058, 0.058, downlinkSeg.length, 10, 1]}
              />
              <meshBasicMaterial
                color={palette.rxAccent}
                transparent
                opacity={
                  isTransmitting && linkBudget.squelchOpen ? 0.22 : 0.05
                }
                depthWrite={false}
              />
            </mesh>
          </group>
        </>
      )}

      {/* Blocked Direct Simplex Ray crashing into mountain spur */}
      {linkMode === 'simplex' && (
        <group>
          <group
            position={simplexBlockedSeg.mid}
            quaternion={simplexBlockedSeg.quatY}
          >
            <mesh>
              <cylinderGeometry
                args={[0.032, 0.032, simplexBlockedSeg.length, 10, 1]}
              />
              <meshBasicMaterial
                color={palette.obstructedAccent}
                transparent
                opacity={isTransmitting ? 0.92 : 0.35}
              />
            </mesh>
          </group>
          <mesh position={mountainHitPoint}>
            <sphereGeometry args={[0.24, 16, 16]} />
            <meshBasicMaterial
              color={palette.obstructedAccent}
              transparent
              opacity={isTransmitting ? 0.85 : 0.35}
            />
          </mesh>
        </group>
      )}

      {/* Instanced Pulse Capsules */}
      <instancedMesh
        ref={uplinkPacketsRef}
        args={[undefined, undefined, PACKET_COUNT]}
      >
        <capsuleGeometry args={[0.42, 1.4, 4, 10]} />
        <meshBasicMaterial color={palette.txAccent} />
      </instancedMesh>

      <instancedMesh
        ref={downlinkPacketsRef}
        args={[undefined, undefined, PACKET_COUNT]}
      >
        <capsuleGeometry args={[0.42, 1.4, 4, 10]} />
        <meshBasicMaterial color={palette.rxAccent} />
      </instancedMesh>

      {/* 1st Fresnel Zone Clearance Ellipsoid */}
      {showFresnelEllipsoid && (
        <mesh
          position={uplinkSeg.mid}
          quaternion={uplinkSeg.quatX}
          scale={[uplinkSeg.length * 0.49, fresnelRadius, fresnelRadius]}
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
      )}
    </group>
  );
}
