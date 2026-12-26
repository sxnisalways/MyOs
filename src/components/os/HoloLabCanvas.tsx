import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type WheelEvent as ReactWheelEvent } from 'react';
import * as THREE from 'three';
import {
  THREE_DESKTOP_FPS_CAP,
  THREE_DPR_CAP,
  THREE_TOUCH_FPS_CAP,
  type HoloLabModelId,
  type HoloLabShaderMode,
  type ThemeId,
} from '../../constants/osConstants';

export interface HoloLabCanvasProps {
  modelId: HoloLabModelId;
  shaderMode: HoloLabShaderMode;
  theme: ThemeId;
  zoom: number;
  onZoomChange?: (nextZoom: number) => void;
  speed: number;
  energy: number;
  autoOrbit: boolean;
}

interface LabPalette {
  primary: number;
  secondary: number;
  accent: number;
}

const LAB_PALETTES: Record<ThemeId, LabPalette> = {
  'midnight-aurora': {
    primary: 0x22d3ee,
    secondary: 0xd946ef,
    accent: 0x38bdf8,
  },
  'cyber-neon': {
    primary: 0x2dd4bf,
    secondary: 0x22d3ee,
    accent: 0x34d399,
  },
  'deep-ocean': {
    primary: 0x38bdf8,
    secondary: 0x818cf8,
    accent: 0x2dd4bf,
  },
};

function createHoloShader(primaryHex: number, secondaryHex: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uEnergy: { value: 1 },
      uPrimary: { value: new THREE.Color(primaryHex) },
      uSecondary: { value: new THREE.Color(secondaryHex) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying vec3 vWorldPos;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewPos = -mvPos.xyz;
        vWorldPos = position;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uEnergy;
      uniform vec3 uPrimary;
      uniform vec3 uSecondary;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying vec3 vWorldPos;
      void main() {
        vec3 viewDir = normalize(vViewPos);
        float fresnel = pow(1.0 - abs(dot(normalize(vNormal), viewDir)), 2.0);
        float scan = 0.8 + 0.2 * sin(vWorldPos.y * 22.0 - uTime * 5.2);
        vec3 col = mix(uPrimary * 0.48, uSecondary * 1.35, fresnel) * scan * uEnergy;
        float alpha = clamp(0.24 + fresnel * 0.74, 0.22, 0.96);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

function makeSurfaceMaterial(
  shaderMode: HoloLabShaderMode,
  primaryHex: number,
  secondaryHex: number,
  shaderList: THREE.ShaderMaterial[],
  emissiveList: THREE.MeshStandardMaterial[]
): THREE.Material {
  if (shaderMode === 'hologram') {
    const mat = createHoloShader(primaryHex, secondaryHex);
    shaderList.push(mat);
    return mat;
  }
  if (shaderMode === 'wireframe') {
    return new THREE.MeshBasicMaterial({
      color: primaryHex,
      wireframe: true,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
    });
  }
  const mat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    emissive: primaryHex,
    emissiveIntensity: 0.75,
    metalness: 0.88,
    roughness: 0.18,
  });
  emissiveList.push(mat);
  return mat;
}

function makeAccentMaterial(
  shaderMode: HoloLabShaderMode,
  colorHex: number,
  emissiveList: THREE.MeshStandardMaterial[]
): THREE.Material {
  if (shaderMode === 'wireframe') {
    return new THREE.MeshBasicMaterial({
      color: colorHex,
      wireframe: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
    });
  }
  const mat = new THREE.MeshStandardMaterial({
    color: shaderMode === 'plasma' ? 0x1e293b : colorHex,
    emissive: colorHex,
    emissiveIntensity: shaderMode === 'plasma' ? 1.15 : 0.85,
    metalness: shaderMode === 'plasma' ? 0.92 : 0.65,
    roughness: 0.2,
    transparent: shaderMode === 'hologram',
    opacity: shaderMode === 'hologram' ? 0.88 : 1,
  });
  emissiveList.push(mat);
  return mat;
}

interface LabModelRig {
  root: THREE.Group;
  shaders: THREE.ShaderMaterial[];
  emissives: THREE.MeshStandardMaterial[];
  update: (t: number, dt: number, speed: number, energy: number) => void;
}

function buildLabModel(
  modelId: HoloLabModelId,
  shaderMode: HoloLabShaderMode,
  palette: LabPalette
): LabModelRig {
  const root = new THREE.Group();
  const shaders: THREE.ShaderMaterial[] = [];
  const emissives: THREE.MeshStandardMaterial[] = [];

  // Pedestal holo ring underneath every inspected model
  const baseRing = new THREE.Mesh(
    new THREE.RingGeometry(1.58, 1.66, 64),
    new THREE.MeshBasicMaterial({
      color: palette.primary,
      transparent: true,
      opacity: 0.4,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = -1.65;
  root.add(baseRing);

  if (modelId === 'quantum') {
    const core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.84, 3),
      makeSurfaceMaterial(shaderMode, palette.primary, palette.secondary, shaders, emissives)
    );
    root.add(core);

    const cageGeo = new THREE.IcosahedronGeometry(0.98, 1);
    const cage = new THREE.LineSegments(
      new THREE.EdgesGeometry(cageGeo),
      new THREE.LineBasicMaterial({
        color: palette.primary,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
      })
    );
    cageGeo.dispose();
    root.add(cage);

    const r1 = new THREE.Mesh(
      new THREE.TorusGeometry(1.36, 0.048, 14, 72),
      makeAccentMaterial(shaderMode, palette.primary, emissives)
    );
    r1.rotation.set(0.65, 0.2, 0);
    const r2 = new THREE.Mesh(
      new THREE.TorusGeometry(1.68, 0.036, 12, 72),
      makeAccentMaterial(shaderMode, palette.secondary, emissives)
    );
    r2.rotation.set(-0.78, 0.5, 0.4);
    const r3 = new THREE.Mesh(
      new THREE.TorusGeometry(1.98, 0.024, 10, 72),
      makeAccentMaterial(shaderMode, palette.accent, emissives)
    );
    r3.rotation.set(1.2, -0.4, 0.7);
    root.add(r1, r2, r3);

    return {
      root,
      shaders,
      emissives,
      update: (t, dt, speed, energy) => {
        core.rotation.y += dt * 0.55 * speed;
        core.scale.setScalar(0.96 + Math.sin(t * 2.5 * speed) * 0.05 * Math.min(1.6, energy));
        cage.rotation.y -= dt * 0.4 * speed;
        r1.rotation.z += dt * 0.72 * speed;
        r2.rotation.z -= dt * 0.52 * speed;
        r2.rotation.x += dt * 0.28 * speed;
        r3.rotation.y += dt * 0.44 * speed;
      },
    };
  }

  if (modelId === 'neural-globe') {
    const globe = new THREE.Group();
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(1.26, 28, 20),
      makeSurfaceMaterial(shaderMode, palette.primary, palette.secondary, shaders, emissives)
    );
    globe.add(sphere);

    const gridSphere = new THREE.Mesh(
      new THREE.SphereGeometry(1.3, 20, 14),
      new THREE.MeshBasicMaterial({
        color: palette.primary,
        wireframe: true,
        transparent: true,
        opacity: shaderMode === 'wireframe' ? 0.85 : 0.34,
        blending: THREE.AdditiveBlending,
      })
    );
    globe.add(gridSphere);

    // 32 surface beacons
    const beaconGeo = new THREE.SphereGeometry(0.045, 8, 8);
    const beaconMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
    const beacons = new THREE.InstancedMesh(beaconGeo, beaconMat, 32);
    const dummy = new THREE.Object3D();
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < 32; i += 1) {
      const y = 1 - (i / 31) * 2;
      const rad = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = golden * i;
      dummy.position.set(Math.cos(theta) * rad * 1.32, y * 1.32, Math.sin(theta) * rad * 1.32);
      dummy.updateMatrix();
      beacons.setMatrixAt(i, dummy.matrix);
    }
    beacons.instanceMatrix.needsUpdate = true;
    globe.add(beacons);
    root.add(globe);

    const orbits: THREE.Group[] = [];
    [
      { r: 1.72, rx: 0.45, rz: 0.25, col: palette.primary },
      { r: 1.98, rx: -0.7, rz: -0.35, col: palette.secondary },
      { r: 2.18, rx: 1.05, rz: 0.65, col: palette.accent },
    ].forEach((cfg) => {
      const orbit = new THREE.Group();
      orbit.add(
        new THREE.Mesh(
          new THREE.TorusGeometry(cfg.r, 0.012, 8, 72),
          new THREE.MeshBasicMaterial({
            color: cfg.col,
            transparent: true,
            opacity: 0.55,
            blending: THREE.AdditiveBlending,
          })
        )
      );
      const sat = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.11, 0),
        makeAccentMaterial(shaderMode, cfg.col, emissives)
      );
      sat.position.set(cfg.r, 0, 0);
      orbit.add(sat);
      orbit.rotation.set(cfg.rx, 0, cfg.rz);
      root.add(orbit);
      orbits.push(orbit);
    });

    return {
      root,
      shaders,
      emissives,
      update: (_t, dt, speed) => {
        globe.rotation.y += dt * 0.35 * speed;
        orbits[0].rotation.z += dt * 0.85 * speed;
        orbits[1].rotation.z -= dt * 0.62 * speed;
        orbits[2].rotation.z += dt * 0.48 * speed;
      },
    };
  }

  if (modelId === 'recon-drone') {
    const drone = new THREE.Group();

    // Central armored chassis
    const fuselage = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.76, 1),
      makeSurfaceMaterial(shaderMode, palette.primary, palette.secondary, shaders, emissives)
    );
    fuselage.scale.set(1.25, 0.55, 1.38);
    drone.add(fuselage);

    // Outer tactical shield collar
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.045, 10, 48),
      makeAccentMaterial(shaderMode, palette.secondary, emissives)
    );
    collar.rotation.x = Math.PI / 2;
    drone.add(collar);

    // Optical sensor eye lens at front
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 16, 12),
      makeAccentMaterial(shaderMode, 0x38bdf8, emissives)
    );
    eye.position.set(0, 0.02, 0.92);
    drone.add(eye);

    // Dorsal comms fin
    const fin = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 0.62, 4),
      makeAccentMaterial(shaderMode, palette.primary, emissives)
    );
    fin.position.set(0, 0.52, -0.32);
    fin.rotation.x = -0.35;
    drone.add(fin);

    // 4 angled thruster nacelles + spinning rotor rings
    const rotors: THREE.Mesh[] = [];
    const thrusterCoords = [
      [1.18, 0.08, 0.85],
      [-1.18, 0.08, 0.85],
      [1.18, 0.08, -0.85],
      [-1.18, 0.08, -0.85],
    ];
    thrusterCoords.forEach(([x, y, z]) => {
      // Strut arm
      const arm = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.07, 1.25),
        makeAccentMaterial(shaderMode, palette.accent, emissives)
      );
      arm.position.set(x * 0.55, y, z * 0.55);
      arm.lookAt(x, y, z);
      drone.add(arm);

      // Nacelle ring
      const pod = new THREE.Mesh(
        new THREE.TorusGeometry(0.32, 0.04, 10, 32),
        makeAccentMaterial(shaderMode, palette.primary, emissives)
      );
      pod.rotation.x = Math.PI / 2;
      pod.position.set(x, y, z);
      drone.add(pod);

      // Spinning thruster blades
      const rotor = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.24, 0.03, 6),
        new THREE.MeshBasicMaterial({
          color: palette.secondary,
          wireframe: true,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
        })
      );
      rotor.position.set(x, y, z);
      drone.add(rotor);
      rotors.push(rotor);
    });

    // Translucent holographic scanner cone below drone
    const scannerCone = new THREE.Mesh(
      new THREE.ConeGeometry(1.18, 1.55, 28, 1, true),
      new THREE.MeshBasicMaterial({
        color: palette.primary,
        transparent: true,
        opacity: shaderMode === 'wireframe' ? 0.55 : 0.2,
        wireframe: shaderMode === 'wireframe',
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    scannerCone.position.set(0, -1.02, 0);
    drone.add(scannerCone);
    root.add(drone);

    return {
      root,
      shaders,
      emissives,
      update: (t, dt, speed, energy) => {
        drone.position.y = Math.sin(t * 2.1 * speed) * 0.14;
        drone.rotation.z = Math.sin(t * 1.1 * speed) * 0.07;
        rotors.forEach((r, idx) => {
          r.rotation.y += dt * (idx % 2 === 0 ? 7.5 : -7.5) * speed;
        });
        scannerCone.rotation.y += dt * 0.9 * speed;
        scannerCone.scale.setScalar(0.95 + Math.sin(t * 3.2 * speed) * 0.06 * Math.min(1.5, energy));
      },
    };
  }

  // tesseract (Hyper-Tesseract Core)
  const outerBoxGeo = new THREE.BoxGeometry(1.85, 1.85, 1.85);
  const outerCube = new THREE.LineSegments(
    new THREE.EdgesGeometry(outerBoxGeo),
    new THREE.LineBasicMaterial({
      color: palette.primary,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
    })
  );
  outerBoxGeo.dispose();
  root.add(outerCube);

  const innerBoxGeo = new THREE.BoxGeometry(1.06, 1.06, 1.06);
  const innerCube = new THREE.LineSegments(
    new THREE.EdgesGeometry(innerBoxGeo),
    new THREE.LineBasicMaterial({
      color: palette.secondary,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
    })
  );
  innerBoxGeo.dispose();
  root.add(innerCube);

  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.86, 0),
    makeSurfaceMaterial(shaderMode, palette.secondary, palette.primary, shaders, emissives)
  );
  root.add(crystal);

  const plasmaRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.66, 0.032, 12, 84),
    makeAccentMaterial(shaderMode, palette.accent, emissives)
  );
  plasmaRing.rotation.x = Math.PI * 0.4;
  root.add(plasmaRing);

  return {
    root,
    shaders,
    emissives,
    update: (t, dt, speed, energy) => {
      outerCube.rotation.x += dt * 0.34 * speed;
      outerCube.rotation.y += dt * 0.44 * speed;
      innerCube.rotation.x -= dt * 0.58 * speed;
      innerCube.rotation.y -= dt * 0.48 * speed;
      crystal.rotation.y += dt * 0.72 * speed;
      crystal.scale.setScalar(0.95 + Math.sin(t * 2.8 * speed) * 0.07 * Math.min(1.5, energy));
      plasmaRing.rotation.z += dt * 0.5 * speed;
    },
  };
}

function disposeSceneObjects(root: THREE.Object3D) {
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

export function HoloLabCanvas({
  modelId,
  shaderMode,
  theme,
  zoom,
  onZoomChange,
  speed,
  energy,
  autoOrbit,
}: HoloLabCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);

  const orbitRef = useRef({
    yaw: 0.42,
    pitch: 0.22,
    targetYaw: 0.42,
    targetPitch: 0.22,
    zoom,
    speed,
    energy,
    autoOrbit,
  });

  orbitRef.current.zoom = zoom;
  orbitRef.current.speed = speed;
  orbitRef.current.energy = energy;
  orbitRef.current.autoOrbit = autoOrbit;

  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const lastPinchDistRef = useRef<number | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
        stencil: false,
      });
    } catch {
      setWebglError(true);
      return;
    }

    if (!renderer.getContext()) {
      renderer.dispose();
      setWebglError(true);
      return;
    }

    setWebglError(false);
    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, THREE_DPR_CAP));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.dataset.testid = 'hololab-webgl-canvas';
    host.replaceChildren(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 40);

    const palette = LAB_PALETTES[theme];
    const ambient = new THREE.AmbientLight(0xe2e8f0, 0.85);
    const keyLight = new THREE.PointLight(palette.primary, 5.2, 24);
    keyLight.position.set(4, 3.8, 5);
    const fillLight = new THREE.PointLight(palette.secondary, 4.4, 24);
    fillLight.position.set(-4, -2.5, 4);
    const topLight = new THREE.DirectionalLight(0xffffff, 0.9);
    topLight.position.set(0, 5, 3);
    scene.add(ambient, keyLight, fillLight, topLight);

    const rig = buildLabModel(modelId, shaderMode, palette);
    scene.add(rig.root);

    const isTouchDevice =
      (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0) ||
      window.matchMedia('(pointer: coarse)').matches;
    const minFrameMs = 1000 / (isTouchDevice ? THREE_TOUCH_FPS_CAP : THREE_DESKTOP_FPS_CAP);

    let rafId: number | null = null;
    let lastNow = performance.now();
    let elapsed = 0;

    const updateCamera = () => {
      const state = orbitRef.current;
      const dist = 5.4 / Math.max(0.6, Math.min(1.8, state.zoom));
      const cp = Math.cos(state.pitch);
      camera.position.set(
        Math.sin(state.yaw) * cp * dist,
        Math.sin(state.pitch) * dist,
        Math.cos(state.yaw) * cp * dist
      );
      camera.lookAt(0, 0, 0);
    };

    const renderStep = (dt: number) => {
      if (!renderer) return;
      const state = orbitRef.current;
      elapsed += dt;

      if (state.autoOrbit && pointersRef.current.size === 0) {
        state.targetYaw += dt * 0.42 * state.speed;
      }

      const damp = Math.min(1, dt * 8.5);
      state.yaw += (state.targetYaw - state.yaw) * damp;
      state.pitch += (state.targetPitch - state.pitch) * damp;
      updateCamera();

      rig.shaders.forEach((mat) => {
        mat.uniforms.uTime.value = elapsed;
        mat.uniforms.uEnergy.value = state.energy;
      });
      rig.emissives.forEach((mat) => {
        mat.emissiveIntensity = (shaderMode === 'plasma' ? 1.05 : 0.75) * state.energy;
      });
      rig.update(elapsed, dt, state.speed, state.energy);
      renderer.render(scene, camera);
    };

    renderStep(0.016);

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const tick = (now: number) => {
      if (document.hidden) {
        stopLoop();
        return;
      }
      const deltaMs = now - lastNow;
      if (deltaMs >= minFrameMs) {
        const dt = Math.min(0.05, deltaMs / 1000);
        lastNow = now;
        renderStep(dt);
      }
      rafId = window.requestAnimationFrame(tick);
    };

    const syncVisibility = () => {
      stopLoop();
      if (!document.hidden) {
        lastNow = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    syncVisibility();
    document.addEventListener('visibilitychange', syncVisibility);

    const resizeObserver = new ResizeObserver((entries) => {
      if (!renderer) return;
      const rect = entries[0]?.contentRect;
      if (!rect || rect.width < 2 || rect.height < 2) return;
      camera.aspect = rect.width / rect.height;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, THREE_DPR_CAP));
      renderer.setSize(rect.width, rect.height);
      renderer.render(scene, camera);
    });
    resizeObserver.observe(host);

    const onContextLost = (event: Event) => {
      event.preventDefault();
      setWebglError(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

    return () => {
      stopLoop();
      resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', syncVisibility);
      if (renderer) {
        renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      }
      disposeSceneObjects(scene);
      scene.clear();
      if (renderer) {
        renderer.dispose();
        renderer.domElement.remove();
      }
    };
  }, [modelId, shaderMode, theme]);

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      lastPinchDistRef.current = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const prev = pointersRef.current.get(event.pointerId);
    if (!prev) return;

    const dx = event.clientX - prev.x;
    const dy = event.clientY - prev.y;
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (pointersRef.current.size === 1) {
      orbitRef.current.targetYaw -= dx * 0.0085;
      orbitRef.current.targetPitch = Math.max(
        -1.15,
        Math.min(1.15, orbitRef.current.targetPitch + dy * 0.0075)
      );
    } else if (pointersRef.current.size === 2 && onZoomChange) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (lastPinchDistRef.current !== null) {
        const delta = (dist - lastPinchDistRef.current) * 0.004;
        const nextZoom = Math.max(0.7, Math.min(1.5, orbitRef.current.zoom + delta));
        onZoomChange(Number(nextZoom.toFixed(2)));
      }
      lastPinchDistRef.current = dist;
    }
  };

  const handlePointerEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(event.pointerId);
    if (pointersRef.current.size < 2) {
      lastPinchDistRef.current = null;
    }
    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Ignore capture race
    }
  };

  const handleWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
    if (!onZoomChange) return;
    const delta = event.deltaY > 0 ? -0.06 : 0.06;
    const nextZoom = Math.max(0.7, Math.min(1.5, orbitRef.current.zoom + delta));
    onZoomChange(Number(nextZoom.toFixed(2)));
  };

  if (webglError) {
    return (
      <div
        data-testid="hololab-webgl-fallback"
        className="w-full h-full flex flex-col items-center justify-center gap-2 p-6 text-center text-slate-200"
      >
        <p className="text-sm font-semibold text-cyan-200">ไม่สามารถเริ่มตัวเรนเดอร์ WebGL 3 มิติได้</p>
        <p className="text-xs text-slate-300/80">
          เบราว์เซอร์หรือโหมดประหยัดพลังงานจำกัดบริบท WebGL ชั่วคราว
        </p>
      </div>
    );
  }

  return (
    <div
      ref={hostRef}
      data-testid="hololab-canvas-host"
      data-model={modelId}
      data-shader={shaderMode}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onLostPointerCapture={handlePointerEnd}
      onWheel={handleWheel}
      className="w-full h-full cursor-grab active:cursor-grabbing touch-none select-none"
    />
  );
}

export default HoloLabCanvas;
