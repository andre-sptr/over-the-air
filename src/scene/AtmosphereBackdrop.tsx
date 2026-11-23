import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { RX_POSITION, TX_POSITION } from './sceneMath';

const SKY_VERTEX_SHADER = `
  varying vec3 vWorldPos;
  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPosition.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const SKY_FRAGMENT_SHADER = `
  varying vec3 vWorldPos;
  void main() {
    float h = clamp((vWorldPos.y + 4.0) / 34.0, 0.0, 1.0);
    vec3 horizon = vec3(0.066, 0.102, 0.149);
    vec3 zenith = vec3(0.043, 0.059, 0.078);
    vec3 col = mix(horizon, zenith, pow(h, 0.72));
    gl_FragColor = vec4(col, 1.0);
  }
`;

export function AtmosphereBackdrop() {
  const skyMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SKY_VERTEX_SHADER,
        fragmentShader: SKY_FRAGMENT_SHADER,
        side: THREE.BackSide,
        depthWrite: false,
      }),
    [],
  );

  const starGeometry = useMemo(() => {
    const count = 180;
    const positions = new Float32Array(count * 3);
    let seed = 0x19a34c11;
    const nextRand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 0xffffffff;
    };

    for (let i = 0; i < count; i++) {
      const theta = nextRand() * Math.PI * 2;
      const phi = nextRand() * Math.PI * 0.44 + 0.04;
      const radius = 34 + nextRand() * 8;
      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.cos(phi) + 1.5;
      positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta) - 6;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  useEffect(() => {
    return () => {
      skyMaterial.dispose();
      starGeometry.dispose();
    };
  }, [skyMaterial, starGeometry]);

  return (
    <group>
      <mesh material={skyMaterial}>
        <sphereGeometry args={[46, 32, 16]} />
      </mesh>

      <points geometry={starGeometry}>
        <pointsMaterial
          color="#9cb3cc"
          size={0.11}
          sizeAttenuation
          transparent
          opacity={0.48}
          depthWrite={false}
        />
      </points>

      {/* Ground survey anchor rings */}
      <mesh
        position={[TX_POSITION[0], 0.22, TX_POSITION[2]]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <ringGeometry args={[0.92, 1.0, 36]} />
        <meshBasicMaterial color="#F2A649" transparent opacity={0.34} />
      </mesh>

      <mesh
        position={[RX_POSITION[0], 0.22, RX_POSITION[2]]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <ringGeometry args={[0.92, 1.0, 36]} />
        <meshBasicMaterial color="#67BFE0" transparent opacity={0.34} />
      </mesh>
    </group>
  );
}
