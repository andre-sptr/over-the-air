import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { SceneThemePalette } from '../lib/theme';

interface RadiationFieldProps {
  origin: [number, number, number];
  whipHeight: number;
  palette: SceneThemePalette;
  isTransmitting: boolean;
  isPaused: boolean;
  prefersReducedMotion: boolean;
  pulseTrigger?: number;
}

const LOBE_VERTEX_SHADER = `
  varying vec3 vNormalWorld;
  varying vec3 vViewDir;
  varying float vPolar;
  void main() {
    vec3 dir = normalize(position);
    float sinTheta = clamp(length(dir.xz), 0.0, 1.0);
    float pattern = pow(sinTheta, 1.65);
    vec3 displaced = dir * vec3(2.35 * pattern, 1.35 * pattern, 2.35 * pattern);

    vPolar = sinTheta;
    vec4 worldPos = modelMatrix * vec4(displaced, 1.0);
    vNormalWorld = normalize(mat3(modelMatrix) * dir);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const LOBE_FRAGMENT_SHADER = `
  uniform float uTime;
  uniform float uOpacity;
  uniform float uIsLight;
  uniform vec3 uPrimaryColor;
  uniform vec3 uSecondaryColor;
  varying vec3 vNormalWorld;
  varying vec3 vViewDir;
  varying float vPolar;

  void main() {
    float fresnel = pow(1.0 - abs(dot(normalize(vNormalWorld), normalize(vViewDir))), 2.4);
    float bandWave = 0.5 + 0.45 * sin(vPolar * 14.0 - uTime * 3.0);
    vec3 finalColor = mix(uSecondaryColor, uPrimaryColor, smoothstep(0.15, 0.62, vPolar));
    float baseFloor = mix(0.08, 0.16, uIsLight);
    float fresnelBoost = mix(0.36, 0.56, uIsLight);
    float waveBoost = mix(0.10, 0.18, uIsLight);
    float alpha = (baseFloor + fresnel * fresnelBoost + bandWave * waveBoost)
      * uOpacity
      * smoothstep(0.08, 0.35, vPolar);
    gl_FragColor = vec4(finalColor, clamp(alpha, 0.0, 0.88));
  }
`;

const WHIP_GLOW_VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const WHIP_GLOW_FRAGMENT = `
  uniform float uActive;
  uniform vec3 uPrimaryColor;
  uniform vec3 uSecondaryColor;
  varying vec2 vUv;
  void main() {
    float currentDist = sin((1.0 - vUv.y) * 1.5707963);
    vec3 col = mix(uSecondaryColor, uPrimaryColor, currentDist);
    float alpha = (0.24 + 0.48 * currentDist) * uActive;
    gl_FragColor = vec4(col, alpha);
  }
`;

export function RadiationField({
  origin,
  whipHeight,
  palette,
  isTransmitting,
  isPaused,
  prefersReducedMotion,
  pulseTrigger = 0,
}: RadiationFieldProps) {
  const ringsRef = useRef<THREE.Group>(null);
  const lobeMatRef = useRef<THREE.ShaderMaterial>(null);
  const whipMatRef = useRef<THREE.ShaderMaterial>(null);
  const pulseRef = useRef(0);
  const boostTimerRef = useRef(0);
  const lastTriggerRef = useRef(pulseTrigger);

  useEffect(() => {
    if (pulseTrigger !== lastTriggerRef.current) {
      lastTriggerRef.current = pulseTrigger;
      pulseRef.current = 0;
      boostTimerRef.current = 1.4;
    }
  }, [pulseTrigger]);

  const lobeUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uOpacity: { value: 0.72 },
      uIsLight: { value: 0 },
      uPrimaryColor: { value: new THREE.Color('#38BDF8') },
      uSecondaryColor: { value: new THREE.Color('#2DD4BF') },
    }),
    [],
  );

  const whipUniforms = useMemo(
    () => ({
      uActive: { value: 0.85 },
      uPrimaryColor: { value: new THREE.Color('#38BDF8') },
      uSecondaryColor: { value: new THREE.Color('#2DD4BF') },
    }),
    [],
  );

  useEffect(() => {
    const blendingMode = palette.useAdditiveBlending
      ? THREE.AdditiveBlending
      : THREE.NormalBlending;
    const isLightValue = palette.useAdditiveBlending ? 0.0 : 1.0;

    if (lobeMatRef.current) {
      lobeMatRef.current.uniforms.uPrimaryColor.value.set(palette.txAccent);
      lobeMatRef.current.uniforms.uSecondaryColor.value.set(palette.rxAccent);
      lobeMatRef.current.uniforms.uIsLight.value = isLightValue;
      lobeMatRef.current.blending = blendingMode;
      lobeMatRef.current.needsUpdate = true;
    }

    if (whipMatRef.current) {
      whipMatRef.current.uniforms.uPrimaryColor.value.set(palette.txAccent);
      whipMatRef.current.uniforms.uSecondaryColor.value.set(palette.rxAccent);
      whipMatRef.current.blending = blendingMode;
      whipMatRef.current.needsUpdate = true;
    }
  }, [palette.txAccent, palette.rxAccent, palette.useAdditiveBlending]);

  useFrame((_state, delta) => {
    if (boostTimerRef.current > 0) {
      boostTimerRef.current = Math.max(0, boostTimerRef.current - delta);
    }
    const boostFactor = boostTimerRef.current > 0 ? 1.35 : 1.0;

    if (lobeMatRef.current) {
      const targetOpacity = (isTransmitting ? 0.78 : 0.24) * boostFactor;
      lobeMatRef.current.uniforms.uOpacity.value = THREE.MathUtils.lerp(
        lobeMatRef.current.uniforms.uOpacity.value,
        Math.min(0.95, targetOpacity),
        1 - Math.exp(-delta * 3.5),
      );
      if (!isPaused && !prefersReducedMotion) {
        lobeMatRef.current.uniforms.uTime.value +=
          delta * (isTransmitting ? 1.15 : 0.3) * boostFactor;
      }
    }

    if (whipMatRef.current) {
      whipMatRef.current.uniforms.uActive.value = isTransmitting ? 0.85 : 0.2;
    }

    if (!isPaused && !prefersReducedMotion && (isTransmitting || boostTimerRef.current > 0)) {
      pulseRef.current = (pulseRef.current + delta * 0.44 * boostFactor) % 1;
    }

    if (ringsRef.current) {
      const peakOpacity = palette.useAdditiveBlending ? 0.54 : 0.78;
      ringsRef.current.children.forEach((child, idx) => {
        const offset = (pulseRef.current + idx / 3) % 1;
        const scale = 0.4 + offset * 2.6;
        child.scale.set(scale, scale, 1);
        const mesh = child as THREE.Mesh;
        const mat = mesh.material as THREE.MeshBasicMaterial;
        mat.opacity =
          isTransmitting || boostTimerRef.current > 0
            ? (1 - offset * offset) * peakOpacity
            : 0.2;
      });
    }
  });

  const blendingMode = palette.useAdditiveBlending
    ? THREE.AdditiveBlending
    : THREE.NormalBlending;

  return (
    <group>
      {/* Standing-wave current/voltage sheath around the whip */}
      <mesh position={[origin[0], origin[1] - whipHeight / 2, origin[2]]}>
        <cylinderGeometry args={[0.068, 0.088, whipHeight, 16, 1, true]} />
        <shaderMaterial
          ref={whipMatRef}
          vertexShader={WHIP_GLOW_VERTEX}
          fragmentShader={WHIP_GLOW_FRAGMENT}
          uniforms={whipUniforms}
          transparent
          depthWrite={false}
          blending={blendingMode}
        />
      </mesh>

      {/* Equator & dipole torus field centered on antenna midpoint */}
      <group position={[origin[0], origin[1] - whipHeight * 0.35, origin[2]]}>
        <group ref={ringsRef} rotation={[Math.PI / 2, 0, 0]}>
          {[0, 1, 2].map((idx) => (
            <mesh key={idx}>
              <torusGeometry args={[1, 0.022, 10, 56]} />
              <meshBasicMaterial
                color={palette.txAccent}
                transparent
                opacity={0.42}
                depthWrite={false}
              />
            </mesh>
          ))}
        </group>

        <mesh>
          <sphereGeometry args={[1, 48, 32]} />
          <shaderMaterial
            ref={lobeMatRef}
            vertexShader={LOBE_VERTEX_SHADER}
            fragmentShader={LOBE_FRAGMENT_SHADER}
            uniforms={lobeUniforms}
            transparent
            depthWrite={false}
            blending={blendingMode}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>
    </group>
  );
}
