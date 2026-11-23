import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface RadiationFieldProps {
  origin: [number, number, number];
  whipHeight: number;
  isTransmitting: boolean;
  isPaused: boolean;
  prefersReducedMotion: boolean;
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
  uniform vec3 uColor;
  varying vec3 vNormalWorld;
  varying vec3 vViewDir;
  varying float vPolar;

  void main() {
    float fresnel = pow(1.0 - abs(dot(normalize(vNormalWorld), normalize(vViewDir))), 2.1);
    float bandWave = 0.55 + 0.45 * sin(vPolar * 14.0 - uTime * 3.0);
    float alpha = (0.06 + fresnel * 0.34 + bandWave * 0.08) * uOpacity * smoothstep(0.08, 0.35, vPolar);
    gl_FragColor = vec4(uColor, alpha);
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
  varying vec2 vUv;
  void main() {
    float currentDist = sin((1.0 - vUv.y) * 1.5707963);
    vec3 baseAmber = vec3(0.949, 0.651, 0.286);
    vec3 tipSky = vec3(0.404, 0.749, 0.878);
    vec3 col = mix(tipSky, baseAmber, currentDist);
    float alpha = (0.18 + 0.42 * currentDist) * uActive;
    gl_FragColor = vec4(col, alpha);
  }
`;

export function RadiationField({
  origin,
  whipHeight,
  isTransmitting,
  isPaused,
  prefersReducedMotion,
}: RadiationFieldProps) {
  const ringsRef = useRef<THREE.Group>(null);
  const lobeMatRef = useRef<THREE.ShaderMaterial>(null);
  const whipMatRef = useRef<THREE.ShaderMaterial>(null);
  const pulseRef = useRef(0);

  const lobeUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uOpacity: { value: 0.72 },
      uColor: { value: new THREE.Color('#F2A649') },
    }),
    [],
  );

  const whipUniforms = useMemo(
    () => ({
      uActive: { value: 0.85 },
    }),
    [],
  );

  useFrame((_state, delta) => {
    if (lobeMatRef.current) {
      const targetOpacity = isTransmitting ? 0.78 : 0.22;
      lobeMatRef.current.uniforms.uOpacity.value = THREE.MathUtils.lerp(
        lobeMatRef.current.uniforms.uOpacity.value,
        targetOpacity,
        1 - Math.exp(-delta * 6),
      );
      if (!isPaused && !prefersReducedMotion) {
        lobeMatRef.current.uniforms.uTime.value +=
          delta * (isTransmitting ? 1.15 : 0.3);
      }
    }

    if (whipMatRef.current) {
      whipMatRef.current.uniforms.uActive.value = isTransmitting ? 0.85 : 0.18;
    }

    if (!isPaused && !prefersReducedMotion && isTransmitting) {
      pulseRef.current = (pulseRef.current + delta * 0.42) % 1;
    }

    if (ringsRef.current) {
      ringsRef.current.children.forEach((child, idx) => {
        const offset = (pulseRef.current + idx / 3) % 1;
        const scale = 0.55 + offset * 2.2;
        child.scale.set(scale, scale, 1);
        const mesh = child as THREE.Mesh;
        const mat = mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = isTransmitting ? (1 - offset) * 0.52 : 0.14;
      });
    }
  });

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
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Equator & dipole torus field centered on antenna midpoint */}
      <group position={[origin[0], origin[1] - whipHeight * 0.35, origin[2]]}>
        <group ref={ringsRef} rotation={[Math.PI / 2, 0, 0]}>
          {[0, 1, 2].map((idx) => (
            <mesh key={idx}>
              <torusGeometry args={[1, 0.022, 10, 56]} />
              <meshBasicMaterial
                color="#F2A649"
                transparent
                opacity={0.35}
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
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>
    </group>
  );
}
