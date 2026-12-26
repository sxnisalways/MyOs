import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  THREE_DESKTOP_FPS_CAP,
  THREE_DPR_CAP,
  THREE_TOUCH_FPS_CAP,
  type ThemeId,
} from '../../constants/osConstants';
import { useOSStore } from '../../store/useOSStore';
import { audioEngine } from '../../utils/audioEngine';

interface ThemePalette {
  primary: number;
  secondary: number;
  accent: number;
  grid: number;
}

const THEME_PALETTES: Record<ThemeId, ThemePalette> = {
  'midnight-aurora': {
    primary: 0x22d3ee,
    secondary: 0xa855f7,
    accent: 0xec4899,
    grid: 0x38bdf8,
  },
  'cyber-neon': {
    primary: 0x2dd4bf,
    secondary: 0x06b6d4,
    accent: 0x34d399,
    grid: 0x10b981,
  },
  'deep-ocean': {
    primary: 0x38bdf8,
    secondary: 0x6366f1,
    accent: 0x2dd4bf,
    grid: 0x0ea5e9,
  },
};

function createFresnelMaterial(
  colorHex: number,
  rimHex: number,
  morphAmp = 0.08
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPulse: { value: 1 },
      uMorphAmp: { value: morphAmp },
      uBaseColor: { value: new THREE.Color(colorHex) },
      uRimColor: { value: new THREE.Color(rimHex) },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uMorphAmp;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying float vNoise;

      void main() {
        float wave = sin(position.x * 3.2 + uTime * 2.1)
                   * cos(position.y * 3.0 - uTime * 1.7)
                   * sin(position.z * 3.4 + uTime * 1.3);
        vNoise = wave;
        vec3 displaced = position + normal * (wave * uMorphAmp);
        vec4 mvPosition = modelViewMatrix * vec4(displaced, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewPos = -mvPosition.xyz;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uBaseColor;
      uniform vec3 uRimColor;
      uniform float uPulse;
      uniform float uTime;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying float vNoise;

      void main() {
        vec3 viewDir = normalize(vViewPos);
        float fresnel = pow(1.0 - abs(dot(normalize(vNormal), viewDir)), 2.2);
        float scan = 0.92 + 0.08 * sin(vViewPos.y * 28.0 - uTime * 5.0);
        vec3 col = mix(uBaseColor * 0.42, uRimColor * 1.45, fresnel);
        col += uBaseColor * max(0.0, vNoise) * 0.35;
        col *= uPulse * scan;
        float alpha = clamp(0.28 + fresnel * 0.72, 0.25, 0.96);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

function buildHexGridFloor(colorHex: number): THREE.LineSegments {
  const vertices: number[] = [];
  const radius = 0.56;
  const cols = 6;
  const rows = 5;
  const dx = radius * 1.732;
  const dz = radius * 1.5;

  for (let r = -rows; r <= rows; r += 1) {
    for (let c = -cols; c <= cols; c += 1) {
      const cx = c * dx + (Math.abs(r) % 2 === 1 ? dx * 0.5 : 0);
      const cz = r * dz;
      const dist = Math.hypot(cx, cz);
      if (dist > 5.2) continue;

      for (let i = 0; i < 6; i += 1) {
        const a1 = (Math.PI / 3) * i + Math.PI / 6;
        const a2 = (Math.PI / 3) * ((i + 1) % 6) + Math.PI / 6;
        vertices.push(
          cx + Math.cos(a1) * radius * 0.94,
          0,
          cz + Math.sin(a1) * radius * 0.94,
          cx + Math.cos(a2) * radius * 0.94,
          0,
          cz + Math.sin(a2) * radius * 0.94
        );
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  const mat = new THREE.LineBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.2,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const grid = new THREE.LineSegments(geo, mat);
  grid.position.y = -2.35;
  return grid;
}

interface CoreRig {
  root: THREE.Group;
  fresnelMaterials: THREE.ShaderMaterial[];
  update: (t: number, dt: number, pulse: number) => void;
}

function buildQuantumCore(palette: ThemePalette): CoreRig {
  const root = new THREE.Group();
  const fresnelMaterials: THREE.ShaderMaterial[] = [];

  // Morphing Fresnel plasma icosahedron core
  const coreGeo = new THREE.IcosahedronGeometry(0.92, 3);
  const coreMat = createFresnelMaterial(palette.primary, palette.secondary, 0.085);
  fresnelMaterials.push(coreMat);
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  root.add(coreMesh);

  // Inner bright geometric lattice
  const cageGeo = new THREE.IcosahedronGeometry(1.06, 1);
  const cageEdges = new THREE.EdgesGeometry(cageGeo);
  cageGeo.dispose();
  const cageMat = new THREE.LineBasicMaterial({
    color: palette.primary,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
  });
  const cage = new THREE.LineSegments(cageEdges, cageMat);
  root.add(cage);

  // 3 counter-rotating Gyroscopic Containment Rings
  const ringSpecs = [
    { r: 1.56, tube: 0.032, color: palette.primary, tiltX: 0.55, tiltZ: 0.25 },
    { r: 1.92, tube: 0.024, color: palette.secondary, tiltX: -0.78, tiltZ: 0.65 },
    { r: 2.28, tube: 0.018, color: palette.accent, tiltX: 1.15, tiltZ: -0.45 },
  ];

  const rings: THREE.Group[] = [];
  ringSpecs.forEach((spec, idx) => {
    const ringGroup = new THREE.Group();
    const torusGeo = new THREE.TorusGeometry(spec.r, spec.tube, 12, 96);
    const torusMat = new THREE.MeshStandardMaterial({
      color: spec.color,
      emissive: spec.color,
      emissiveIntensity: 0.85,
      metalness: 0.85,
      roughness: 0.2,
      transparent: true,
      opacity: 0.88,
    });
    const torus = new THREE.Mesh(torusGeo, torusMat);
    ringGroup.add(torus);

    // Segmented holographic arc ticks on the containment ring
    const tickCount = 12 + idx * 4;
    const tickGeo = new THREE.BoxGeometry(0.08, 0.022, 0.035);
    const tickMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
    });
    const ticks = new THREE.InstancedMesh(tickGeo, tickMat, tickCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < tickCount; i += 1) {
      const angle = (i / tickCount) * Math.PI * 2;
      dummy.position.set(Math.cos(angle) * (spec.r + 0.09), Math.sin(angle) * (spec.r + 0.09), 0);
      dummy.rotation.set(0, 0, angle);
      dummy.updateMatrix();
      ticks.setMatrixAt(i, dummy.matrix);
    }
    ticks.instanceMatrix.needsUpdate = true;
    ringGroup.add(ticks);

    ringGroup.rotation.set(spec.tiltX, 0, spec.tiltZ);
    root.add(ringGroup);
    rings.push(ringGroup);
  });

  // Orbiting energy sparks
  const sparkCount = 140;
  const sparkPositions = new Float32Array(sparkCount * 3);
  for (let i = 0; i < sparkCount; i += 1) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const dist = 1.45 + Math.random() * 1.95;
    sparkPositions[i * 3] = dist * Math.sin(phi) * Math.cos(theta);
    sparkPositions[i * 3 + 1] = dist * Math.cos(phi) * 0.72;
    sparkPositions[i * 3 + 2] = dist * Math.sin(phi) * Math.sin(theta);
  }
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPositions, 3));
  const sparkMat = new THREE.PointsMaterial({
    color: palette.primary,
    size: 0.055,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sparks = new THREE.Points(sparkGeo, sparkMat);
  root.add(sparks);

  // Subtle perspective hex grid floor
  const hexFloor = buildHexGridFloor(palette.grid);
  root.add(hexFloor);

  return {
    root,
    fresnelMaterials,
    update: (t, dt, pulse) => {
      coreMesh.rotation.y += dt * 0.42;
      coreMesh.rotation.x += dt * 0.18;
      cage.rotation.y -= dt * 0.3;
      cage.rotation.z += dt * 0.15;

      rings[0].rotation.z += dt * 0.52;
      rings[0].rotation.y += dt * 0.22;
      rings[1].rotation.z -= dt * 0.38;
      rings[1].rotation.x += dt * 0.26;
      rings[2].rotation.y -= dt * 0.34;
      rings[2].rotation.z += dt * 0.19;

      sparks.rotation.y += dt * 0.14;
      sparks.rotation.x = Math.sin(t * 0.35) * 0.12;
      hexFloor.rotation.y += dt * 0.04;

      const scale = 0.98 + Math.sin(t * 2.2) * 0.025 * pulse;
      coreMesh.scale.setScalar(scale);
    },
  };
}

function buildNeuralGlobeCore(palette: ThemePalette): CoreRig {
  const root = new THREE.Group();
  const fresnelMaterials: THREE.ShaderMaterial[] = [];
  const globeGroup = new THREE.Group();
  root.add(globeGroup);

  // Atmospheric Fresnel cyber-sphere
  const shellGeo = new THREE.SphereGeometry(1.48, 32, 24);
  const shellMat = createFresnelMaterial(palette.primary, palette.secondary, 0.018);
  fresnelMaterials.push(shellMat);
  const shell = new THREE.Mesh(shellGeo, shellMat);
  globeGroup.add(shell);

  // Glowing latitude/longitude wireframe
  const wireGeo = new THREE.SphereGeometry(1.51, 24, 16);
  const wireMat = new THREE.MeshBasicMaterial({
    color: palette.primary,
    wireframe: true,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const wire = new THREE.Mesh(wireGeo, wireMat);
  globeGroup.add(wire);

  // Fibonacci pulsing data nodes on sphere surface
  const nodeCount = 56;
  const nodeGeo = new THREE.SphereGeometry(0.042, 8, 8);
  const nodeMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
  });
  const nodesMesh = new THREE.InstancedMesh(nodeGeo, nodeMat, nodeCount);
  const nodePositions: THREE.Vector3[] = [];
  const dummy = new THREE.Object3D();
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < nodeCount; i += 1) {
    const y = 1 - (i / (nodeCount - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    const pos = new THREE.Vector3(Math.cos(theta) * r * 1.54, y * 1.54, Math.sin(theta) * r * 1.54);
    nodePositions.push(pos);
    dummy.position.copy(pos);
    dummy.updateMatrix();
    nodesMesh.setMatrixAt(i, dummy.matrix);
  }
  nodesMesh.instanceMatrix.needsUpdate = true;
  globeGroup.add(nodesMesh);

  // Arcing orbital laser beams connecting node hubs
  const arcPairs = [
    [4, 18],
    [10, 32],
    [14, 42],
    [22, 48],
    [7, 37],
    [27, 51],
  ];
  arcPairs.forEach(([aIdx, bIdx], idx) => {
    const start = nodePositions[aIdx];
    const end = nodePositions[bIdx];
    const mid = start.clone().add(end).multiplyScalar(0.5).normalize().multiplyScalar(2.12);
    const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
    const points = curve.getPoints(28);
    const arcGeo = new THREE.BufferGeometry().setFromPoints(points);
    const arcMat = new THREE.LineBasicMaterial({
      color: idx % 2 === 0 ? palette.secondary : palette.accent,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
    });
    globeGroup.add(new THREE.Line(arcGeo, arcMat));
  });

  // 3 orbiting micro-satellites on inclined orbital rings
  const satGroups: Array<{ orbit: THREE.Group; speed: number }> = [];
  const satConfigs = [
    { radius: 2.08, tiltX: 0.48, tiltZ: 0.3, speed: 0.68, color: palette.primary },
    { radius: 2.34, tiltX: -0.72, tiltZ: -0.45, speed: -0.52, color: palette.secondary },
    { radius: 2.58, tiltX: 1.05, tiltZ: 0.78, speed: 0.42, color: palette.accent },
  ];
  satConfigs.forEach((cfg) => {
    const orbit = new THREE.Group();
    const ringGeo = new THREE.TorusGeometry(cfg.radius, 0.008, 8, 84);
    const ringMat = new THREE.MeshBasicMaterial({
      color: cfg.color,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
    });
    orbit.add(new THREE.Mesh(ringGeo, ringMat));

    const satBody = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.085, 0),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    const wing = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.025, 0.07),
      new THREE.MeshBasicMaterial({ color: cfg.color, transparent: true, opacity: 0.9 })
    );
    satBody.add(core, wing);
    satBody.position.set(cfg.radius, 0, 0);
    orbit.add(satBody);

    orbit.rotation.set(cfg.tiltX, 0, cfg.tiltZ);
    root.add(orbit);
    satGroups.push({ orbit, speed: cfg.speed });
  });

  const hexFloor = buildHexGridFloor(palette.grid);
  root.add(hexFloor);

  return {
    root,
    fresnelMaterials,
    update: (t, dt, pulse) => {
      globeGroup.rotation.y += dt * 0.24;
      globeGroup.rotation.x = Math.sin(t * 0.4) * 0.14;
      satGroups.forEach((item) => {
        item.orbit.rotation.z += dt * item.speed;
      });
      const nodeScale = 0.85 + 0.3 * Math.sin(t * 3.1) * pulse;
      for (let i = 0; i < nodeCount; i += 1) {
        dummy.position.copy(nodePositions[i]);
        const localScale = nodeScale * (0.75 + 0.35 * Math.sin(t * 2.4 + i * 0.7));
        dummy.scale.setScalar(localScale);
        dummy.updateMatrix();
        nodesMesh.setMatrixAt(i, dummy.matrix);
      }
      nodesMesh.instanceMatrix.needsUpdate = true;
      hexFloor.rotation.y -= dt * 0.035;
    },
  };
}

function buildTesseractCore(palette: ThemePalette): CoreRig {
  const root = new THREE.Group();
  const fresnelMaterials: THREE.ShaderMaterial[] = [];

  // Outer hypercube wireframe
  const outerBoxGeo = new THREE.BoxGeometry(2.15, 2.15, 2.15);
  const outerEdges = new THREE.EdgesGeometry(outerBoxGeo);
  outerBoxGeo.dispose();
  const outerMat = new THREE.LineBasicMaterial({
    color: palette.primary,
    transparent: true,
    opacity: 0.82,
    blending: THREE.AdditiveBlending,
  });
  const outerCube = new THREE.LineSegments(outerEdges, outerMat);
  root.add(outerCube);

  // Inner counter-rotating hypercube wireframe
  const innerBoxGeo = new THREE.BoxGeometry(1.22, 1.22, 1.22);
  const innerEdges = new THREE.EdgesGeometry(innerBoxGeo);
  innerBoxGeo.dispose();
  const innerMat = new THREE.LineBasicMaterial({
    color: palette.secondary,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
  });
  const innerCube = new THREE.LineSegments(innerEdges, innerMat);
  root.add(innerCube);

  // Nested holographic glass octahedron prism with Fresnel shader
  const prismGeo = new THREE.OctahedronGeometry(0.95, 0);
  const prismMat = createFresnelMaterial(palette.secondary, palette.primary, 0.03);
  fresnelMaterials.push(prismMat);
  const prism = new THREE.Mesh(prismGeo, prismMat);
  root.add(prism);

  // Volumetric plasma ring halos
  const halo1 = new THREE.Mesh(
    new THREE.TorusGeometry(1.98, 0.028, 12, 96),
    new THREE.MeshBasicMaterial({
      color: palette.primary,
      transparent: true,
      opacity: 0.6,
      blending: THREE.AdditiveBlending,
    })
  );
  halo1.rotation.x = Math.PI * 0.42;
  root.add(halo1);

  const halo2 = new THREE.Mesh(
    new THREE.TorusGeometry(2.32, 0.02, 10, 96),
    new THREE.MeshBasicMaterial({
      color: palette.accent,
      transparent: true,
      opacity: 0.46,
      blending: THREE.AdditiveBlending,
    })
  );
  halo2.rotation.set(-Math.PI * 0.32, Math.PI * 0.25, 0);
  root.add(halo2);

  // Floating crystalline data shards
  const shardCount = 36;
  const shardGeo = new THREE.TetrahedronGeometry(0.11, 0);
  const shardMat = new THREE.MeshStandardMaterial({
    color: palette.primary,
    emissive: palette.secondary,
    emissiveIntensity: 0.75,
    metalness: 0.7,
    roughness: 0.2,
    transparent: true,
    opacity: 0.85,
  });
  const shards = new THREE.InstancedMesh(shardGeo, shardMat, shardCount);
  const shardOrbitData: Array<{ r: number; y: number; angle: number; speed: number }> = [];
  const dummy = new THREE.Object3D();
  for (let i = 0; i < shardCount; i += 1) {
    const r = 1.85 + (i % 5) * 0.28;
    const y = ((i % 9) - 4) * 0.34;
    const angle = (i / shardCount) * Math.PI * 2;
    const speed = 0.18 + (i % 4) * 0.09;
    shardOrbitData.push({ r, y, angle, speed });
    dummy.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
    dummy.rotation.set(i, i * 0.5, 0);
    dummy.updateMatrix();
    shards.setMatrixAt(i, dummy.matrix);
  }
  shards.instanceMatrix.needsUpdate = true;
  root.add(shards);

  const hexFloor = buildHexGridFloor(palette.grid);
  root.add(hexFloor);

  return {
    root,
    fresnelMaterials,
    update: (t, dt, pulse) => {
      outerCube.rotation.x += dt * 0.22;
      outerCube.rotation.y += dt * 0.32;
      innerCube.rotation.x -= dt * 0.42;
      innerCube.rotation.y -= dt * 0.36;
      innerCube.rotation.z += dt * 0.28;

      prism.rotation.y += dt * 0.55;
      prism.rotation.z -= dt * 0.25;
      prism.scale.setScalar(0.95 + Math.sin(t * 2.4) * 0.06 * pulse);

      halo1.rotation.z += dt * 0.35;
      halo2.rotation.z -= dt * 0.26;
      hexFloor.rotation.y += dt * 0.03;

      for (let i = 0; i < shardCount; i += 1) {
        const d = shardOrbitData[i];
        const a = d.angle + t * d.speed;
        dummy.position.set(
          Math.cos(a) * d.r,
          d.y + Math.sin(t * 1.5 + i) * 0.14,
          Math.sin(a) * d.r
        );
        dummy.rotation.set(t * 0.8 + i, t * 0.6, i * 0.4);
        dummy.updateMatrix();
        shards.setMatrixAt(i, dummy.matrix);
      }
      shards.instanceMatrix.needsUpdate = true;
    },
  };
}

function disposeObject3D(root: THREE.Object3D) {
  root.traverse((obj) => {
    if ('geometry' in obj && obj.geometry instanceof THREE.BufferGeometry) {
      obj.geometry.dispose();
    }
    if ('material' in obj && obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        if (m instanceof THREE.Material) {
          m.dispose();
        }
      });
    }
  });
}

export function ThreeSpatialBackdrop() {
  const {
    theme,
    active3DCore,
    hasMaximizedWindow,
    activeMobileAppId,
    isMobile,
    setBackdrop3DStatus,
  } = useOSStore();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const pausedStateRef = useRef({
    hasMaximizedWindow,
    activeMobileAppId,
    isMobile,
  });

  pausedStateRef.current = {
    hasMaximizedWindow,
    activeMobileAppId,
    isMobile,
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
        stencil: false,
      });
    } catch {
      setWebglFailed(true);
      setBackdrop3DStatus('fallback-webgl');
      return;
    }

    const gl = renderer.getContext();
    if (!gl) {
      renderer.dispose();
      setWebglFailed(true);
      setBackdrop3DStatus('fallback-webgl');
      return;
    }

    setWebglFailed(false);
    const dpr = Math.min(window.devicePixelRatio || 1, THREE_DPR_CAP);
    renderer.setPixelRatio(dpr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.dataset.testid = 'three-backdrop-canvas';

    container.replaceChildren(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      46,
      Math.max(1, window.innerWidth) / Math.max(1, window.innerHeight),
      0.1,
      50
    );
    camera.position.set(0, 0.25, isMobile ? 7.4 : 6.1);

    const palette = THEME_PALETTES[theme];
    const ambient = new THREE.AmbientLight(0xdbeafe, 0.75);
    const keyLight = new THREE.PointLight(palette.primary, 4.2, 22);
    keyLight.position.set(3.4, 3.2, 4.5);
    const rimLight = new THREE.PointLight(palette.secondary, 3.6, 22);
    rimLight.position.set(-3.8, -2.2, 3.2);
    scene.add(ambient, keyLight, rimLight);

    const rig: CoreRig =
      active3DCore === 'quantum'
        ? buildQuantumCore(palette)
        : active3DCore === 'neural-globe'
          ? buildNeuralGlobeCore(palette)
          : buildTesseractCore(palette);

    // Subtle elevation so 3D centerpiece frames cleanly above the Dock
    rig.root.position.set(0, isMobile ? 0.2 : 0.08, 0);
    scene.add(rig.root);

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const isTouchDevice =
      (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0) ||
      window.matchMedia('(pointer: coarse)').matches;
    const minFrameMs = 1000 / (isTouchDevice ? THREE_TOUCH_FPS_CAP : THREE_DESKTOP_FPS_CAP);

    const targetParallax = { x: 0, y: 0 };
    const currentParallax = { x: 0, y: 0 };

    const onPointerMove = (event: PointerEvent) => {
      const nx = (event.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      const ny = (event.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
      targetParallax.x = Math.max(-1, Math.min(1, nx));
      targetParallax.y = Math.max(-1, Math.min(1, ny));
    };

    const onResize = () => {
      if (!renderer) return;
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      camera.aspect = w / h;
      camera.position.z = w < 768 ? 7.4 : 6.1;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, THREE_DPR_CAP));
      renderer.setSize(w, h);
      renderer.render(scene, camera);
    };

    const onContextLost = (event: Event) => {
      event.preventDefault();
      setWebglFailed(true);
      setBackdrop3DStatus('fallback-webgl');
    };

    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('resize', onResize);

    let rafId: number | null = null;
    let lastNow = performance.now();
    let elapsed = 0;

    const shouldPauseLoop = (): 'active' | 'paused-hidden' | 'paused-maximized' | 'paused-mobile-sheet' => {
      if (document.hidden) return 'paused-hidden';
      const p = pausedStateRef.current;
      if (p.isMobile && p.activeMobileAppId !== null) return 'paused-mobile-sheet';
      if (!p.isMobile && p.hasMaximizedWindow) return 'paused-maximized';
      return 'active';
    };

    const renderFrame = (dt: number) => {
      if (!renderer) return;
      elapsed += dt;

      const audioPlaying = audioEngine.getSnapshot().isPlaying;
      const pulse = audioPlaying ? 1.18 + Math.sin(elapsed * 6.5) * 0.14 : 1.0 + Math.sin(elapsed * 1.8) * 0.05;

      // Smooth lerp camera parallax
      currentParallax.x += (targetParallax.x - currentParallax.x) * Math.min(1, dt * 4.5);
      currentParallax.y += (targetParallax.y - currentParallax.y) * Math.min(1, dt * 4.5);
      camera.position.x = currentParallax.x * 0.58;
      camera.position.y = 0.25 - currentParallax.y * 0.36;
      camera.lookAt(0, 0.05, 0);

      rig.fresnelMaterials.forEach((mat) => {
        mat.uniforms.uTime.value = elapsed;
        mat.uniforms.uPulse.value = pulse;
      });
      rig.update(elapsed, dt, pulse);
      renderer.render(scene, camera);
    };

    // Draw initial crisp frame immediately
    renderFrame(0.016);

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const tick = (now: number) => {
      const state = shouldPauseLoop();
      if (state !== 'active') {
        setBackdrop3DStatus(state);
        stopLoop();
        return;
      }

      const deltaMs = now - lastNow;
      if (deltaMs >= minFrameMs) {
        const dt = Math.min(0.05, deltaMs / 1000);
        lastNow = now;
        renderFrame(dt);
      }
      rafId = window.requestAnimationFrame(tick);
    };

    const syncLoop = () => {
      const state = shouldPauseLoop();
      setBackdrop3DStatus(state);
      stopLoop();
      if (state === 'active' && !motionQuery.matches) {
        lastNow = performance.now();
        rafId = window.requestAnimationFrame(tick);
      } else {
        renderFrame(0);
      }
    };

    syncLoop();
    document.addEventListener('visibilitychange', syncLoop);
    motionQuery.addEventListener('change', syncLoop);

    return () => {
      stopLoop();
      document.removeEventListener('visibilitychange', syncLoop);
      motionQuery.removeEventListener('change', syncLoop);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      if (renderer) {
        renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      }
      disposeObject3D(scene);
      scene.clear();
      if (renderer) {
        renderer.dispose();
        renderer.domElement.remove();
      }
    };
  }, [theme, active3DCore, isMobile, hasMaximizedWindow, activeMobileAppId, setBackdrop3DStatus]);

  if (webglFailed) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      data-testid="three-spatial-backdrop"
      data-active-core={active3DCore}
      aria-hidden="true"
      className="fixed inset-0 z-[2] pointer-events-none select-none overflow-hidden"
    />
  );
}

export default ThreeSpatialBackdrop;
