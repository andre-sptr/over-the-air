import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import type { SceneThemePalette } from '../lib/theme';
import { RX_POSITION, TX_POSITION } from './sceneMath';

interface AtmosphereBackdropProps {
  palette: SceneThemePalette;
}

const SKY_VERTEX_SHADER = `
  varying vec3 vWorldPos;
  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPosition.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const SKY_FRAGMENT_SHADER = `
  uniform vec3 uGroundColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uZenithColor;
  varying vec3 vWorldPos;
  void main() {
    float h = clamp((vWorldPos.y + 4.0) / 34.0, 0.0, 1.0);
    vec3 col = h < 0.22
      ? mix(uGroundColor, uHorizonColor, smoothstep(0.0, 0.22, h))
      : mix(uHorizonColor, uZenithColor, pow((h - 0.22) / 0.78, 0.74));
    gl_FragColor = vec4(col, 1.0);
  }
`;

const STAR_VERTEX_SHADER = `
  attribute float aPhase;
  uniform float uTime;
  varying float vOpacity;

  void main() {
    float flicker = sin(uTime * (1.2 + aPhase * 0.7) + aPhase * 6.2831);
    vOpacity = 0.22 + 0.32 * (0.5 + 0.5 * flicker);

    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = 0.10 * (300.0 / -mvPosition.z);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const STAR_FRAGMENT_SHADER = `
  uniform vec3 uColor;
  varying float vOpacity;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    gl_FragColor = vec4(uColor, vOpacity);
  }
`;

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.55, 'rgba(255, 255, 255, 0.35)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function AtmosphereBackdrop({ palette }: AtmosphereBackdropProps) {
  const starMatRef = useRef<THREE.ShaderMaterial>(null);

  const skyMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SKY_VERTEX_SHADER,
        fragmentShader: SKY_FRAGMENT_SHADER,
        uniforms: {
          uGroundColor: { value: new THREE.Color('#DFE7F2') },
          uHorizonColor: { value: new THREE.Color('#E6EEF8') },
          uZenithColor: { value: new THREE.Color('#F8FAFC') },
        },
        side: THREE.BackSide,
        depthWrite: false,
      }),
    [],
  );

  const contactShadowTex = useMemo(() => createContactShadowTexture(), []);

  useEffect(() => {
    skyMaterial.uniforms.uGroundColor.value.set(palette.skyGround);
    skyMaterial.uniforms.uHorizonColor.value.set(palette.skyHorizon);
    skyMaterial.uniforms.uZenithColor.value.set(palette.skyZenith);
  }, [skyMaterial, palette.skyGround, palette.skyHorizon, palette.skyZenith]);

  const { starGeometry, starMaterial } = useMemo(() => {
    const count = 140;
    const positions = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    let seed = 0x19a34c11;
    const nextRand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 0xffffffff;
    };

    for (let i = 0; i < count; i++) {
      const theta = nextRand() * Math.PI * 2;
      const phi = nextRand() * Math.PI * 0.42 + 0.05;
      const radius = 34 + nextRand() * 8;
      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.cos(phi) + 1.5;
      positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta) - 6;
      phases[i] = nextRand();
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    const mat = new THREE.ShaderMaterial({
      vertexShader: STAR_VERTEX_SHADER,
      fragmentShader: STAR_FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color('#94A3B8') },
      },
      transparent: true,
      depthWrite: false,
    });

    return { starGeometry: geo, starMaterial: mat };
  }, []);

  useFrame((_state, delta) => {
    if (starMatRef.current && palette.showHorizonParticles) {
      starMatRef.current.uniforms.uTime.value += delta;
    }
  });

  useEffect(() => {
    return () => {
      skyMaterial.dispose();
      starGeometry.dispose();
      starMaterial.dispose();
      contactShadowTex.dispose();
    };
  }, [skyMaterial, starGeometry, starMaterial, contactShadowTex]);

  return (
    <group>
      <mesh material={skyMaterial}>
        <sphereGeometry args={[46, 32, 16]} />
      </mesh>

      <points
        geometry={starGeometry}
        material={starMaterial}
        visible={palette.showHorizonParticles}
      >
        <primitive object={starMaterial} ref={starMatRef} attach="material" />
      </points>

      {/* Soft contact shadows grounding both handheld units */}
      <mesh
        position={[TX_POSITION[0], 0.215, TX_POSITION[2]]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[2.1, 1.5]} />
        <meshBasicMaterial
          map={contactShadowTex}
          color={palette.groundShadowColor}
          transparent
          opacity={palette.groundShadowOpacity}
          depthWrite={false}
        />
      </mesh>

      <mesh
        position={[RX_POSITION[0], 0.215, RX_POSITION[2]]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[2.1, 1.5]} />
        <meshBasicMaterial
          map={contactShadowTex}
          color={palette.groundShadowColor}
          transparent
          opacity={palette.groundShadowOpacity}
          depthWrite={false}
        />
      </mesh>

      {/* Dual-concentric precision survey calibration rings */}
      <group
        position={[TX_POSITION[0], 0.225, TX_POSITION[2]]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <mesh>
          <ringGeometry args={[0.92, 0.96, 48]} />
          <meshBasicMaterial
            color={palette.txAccent}
            transparent
            opacity={0.44}
            depthWrite={false}
          />
        </mesh>
        <mesh>
          <ringGeometry args={[0.72, 0.745, 48]} />
          <meshBasicMaterial
            color={palette.txAccent}
            transparent
            opacity={0.24}
            depthWrite={false}
          />
        </mesh>
      </group>

      <group
        position={[RX_POSITION[0], 0.225, RX_POSITION[2]]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <mesh>
          <ringGeometry args={[0.92, 0.96, 48]} />
          <meshBasicMaterial
            color={palette.rxAccent}
            transparent
            opacity={0.44}
            depthWrite={false}
          />
        </mesh>
        <mesh>
          <ringGeometry args={[0.72, 0.745, 48]} />
          <meshBasicMaterial
            color={palette.rxAccent}
            transparent
            opacity={0.24}
            depthWrite={false}
          />
        </mesh>
      </group>
    </group>
  );
}
