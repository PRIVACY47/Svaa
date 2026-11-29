/**
 * The landing page's idea network. One set of points moves through five shapes
 * as the visitor scrolls: scattered, connected, structured along the Thread,
 * highlighted by the copilot, then a workspace. Loaded only when it is shown.
 */
import * as THREE from 'three';

const PHASES = [-6, -2, 2, 6];

const vertexShader = `
  attribute vec3 tint;
  attribute float size;
  uniform vec2 uMouse;
  uniform float uScale;
  varying vec3 vTint;
  void main() {
    vTint = tint;
    vec4 view = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * view;
    // Points near the mouse are pushed aside and swell.
    vec2 away = gl_Position.xy / gl_Position.w - uMouse;
    float near = smoothstep(0.35, 0.0, length(away));
    gl_Position.xy += normalize(away + 0.0001) * near * 0.06 * gl_Position.w;
    gl_PointSize = size * (1.0 + near) * uScale / -view.z;
  }`;
const fragmentShader = `
  uniform float uOpacity;
  varying vec3 vTint;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float core = smoothstep(0.18, 0.1, d);
    float halo = smoothstep(0.5, 0.0, d) * 0.5;
    float alpha = (core + halo) * uOpacity;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(vTint, alpha);
  }`;

function shapes(count: number) {
  let seed = 11;
  const rand = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const spread = (n: number) => (rand() - 0.5) * n;
  const keys = Array.from({ length: 5 }, () => new Float32Array(count * 3));
  const threadY = (x: number) => Math.sin(x * 0.75) * 1.1 - 1.6;

  for (let i = 0; i < count; i++) {
    const phase = i % 4;
    const set = (k: number, x: number, y: number, z: number) => keys[k].set([x, y, z], i * 3);
    // 0: scattered thoughts
    set(0, spread(26), spread(15), spread(10) - 2);
    // 1: a connected cluster
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(2 * rand() - 1);
    const radius = 3 + rand() * 1.8;
    set(1, Math.sin(phi) * Math.cos(theta) * radius * 1.5, Math.cos(phi) * radius, Math.sin(phi) * Math.sin(theta) * radius);
    // 2: grouped into phases along the thread
    const x = PHASES[phase] + spread(2.2);
    set(2, x, threadY(PHASES[phase]) + spread(2), spread(1.5));
    // 3: tighter, gathered on the thread
    const tx = -8 + (i / count) * 16;
    set(3, tx, threadY(tx) + spread(0.7), spread(0.7));
    // 4: the edges of four workspace panels
    const t = rand() * 4;
    const w = 3, h = 4.2;
    const edge = t < 1 ? [t * w, 0] : t < 2 ? [w, (t - 1) * h] : t < 3 ? [(3 - t) * w, h] : [0, (4 - t) * h];
    set(4, -7.2 + phase * 3.8 + edge[0], -2.4 + edge[1], 0);
  }
  return { keys, threadY };
}

export function createNetwork(host: HTMLElement, options: { animate: boolean; onError: () => void }) {
  const small = innerWidth < 760;
  const count = small ? 80 : 240;
  const renderer = new THREE.WebGLRenderer({ antialias: !small, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(small ? 1 : Math.min(devicePixelRatio, 1.5));
  // Checking every shader blocks the page while the GPU compiles; only needed in development.
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  host.append(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  const world = new THREE.Group();
  scene.add(world);
  const { keys, threadY } = shapes(count);
  const positions = new Float32Array(keys[0]);

  const pointGeometry = new THREE.BufferGeometry();
  pointGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const tints = new Float32Array(count * 3);
  pointGeometry.setAttribute('tint', new THREE.BufferAttribute(tints, 3));
  pointGeometry.setAttribute('size', new THREE.BufferAttribute(Float32Array.from({ length: count }, (_, i) => (i % 17 === 0 ? 0.75 : 0.22 + (i % 5) * 0.04)), 1));
  const pointMaterial = new THREE.ShaderMaterial({
    vertexShader, fragmentShader, transparent: true, depthWrite: false,
    uniforms: { uMouse: { value: new THREE.Vector2(9, 9) }, uScale: { value: 600 }, uOpacity: { value: 1 } },
  });
  world.add(new THREE.Points(pointGeometry, pointMaterial));

  // Each point connects to its two nearest neighbours in the cluster shape.
  const pairs: [number, number][] = [];
  for (let i = 0; i < count; i++) {
    const a = keys[1];
    Array.from({ length: count }, (_, j) => j)
      .filter((j) => j !== i)
      .map((j) => [j, (a[i * 3] - a[j * 3]) ** 2 + (a[i * 3 + 1] - a[j * 3 + 1]) ** 2 + (a[i * 3 + 2] - a[j * 3 + 2]) ** 2])
      .sort((x, y) => x[1] - y[1])
      .slice(0, 2)
      .forEach(([j]) => pairs.push([i, j]));
  }
  const linePositions = new Float32Array(pairs.length * 6);
  const lineColors = new Float32Array(pairs.length * 6);
  const lineGeometry = new THREE.BufferGeometry();
  lineGeometry.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
  lineGeometry.setAttribute('color', new THREE.BufferAttribute(lineColors, 3));
  const lineMaterial = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false });
  world.add(new THREE.LineSegments(lineGeometry, lineMaterial));

  // Idea nodes: wireframe solids riding on some of the points.
  const nodeGeometry = new THREE.IcosahedronGeometry(0.34, 0);
  const edges = new THREE.EdgesGeometry(nodeGeometry);
  const nodes = Array.from({ length: small ? 6 : 12 }, (_, i) => {
    const mesh = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ transparent: true, opacity: 0.9 }));
    mesh.userData.point = i * 7;
    world.add(mesh);
    return mesh;
  });

  // The Thread, drawn progressively as the story advances.
  const curve = new THREE.CatmullRomCurve3(
    Array.from({ length: 33 }, (_, i) => { const x = -9 + i * (18 / 32); return new THREE.Vector3(x, threadY(x), 0); }),
  );
  const tube = new THREE.TubeGeometry(curve, 220, 0.045, 8);
  const halo = new THREE.TubeGeometry(curve, 220, 0.18, 8);
  const tubeColors = (geometry: THREE.TubeGeometry) =>
    geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geometry.attributes.position.count * 3), 3));
  tubeColors(tube);
  tubeColors(halo);
  const threadMaterial = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true });
  const haloMaterial = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.16, depthWrite: false });
  world.add(new THREE.Mesh(tube, threadMaterial));
  if (!small) world.add(new THREE.Mesh(halo, haloMaterial));

  const palette = [new THREE.Color(), new THREE.Color(), new THREE.Color(), new THREE.Color()];
  const blend = (t: number, target: THREE.Color) => {
    const s = Math.min(2.999, Math.max(0, t * 3));
    const i = Math.floor(s);
    return target.copy(palette[i]).lerp(palette[i + 1], s - i);
  };
  const paint = () => {
    const style = getComputedStyle(document.documentElement);
    palette.forEach((c, i) => c.setStyle(style.getPropertyValue(`--a${i + 1}`).trim()));
    const dark = document.documentElement.dataset.theme === 'dark';
    // Glow adds light on dark; on a light page it would wash out.
    for (const m of [pointMaterial, lineMaterial, haloMaterial]) {
      m.blending = dark ? THREE.AdditiveBlending : THREE.NormalBlending;
      m.needsUpdate = true;
    }
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) c.copy(palette[i % 4]).toArray(tints, i * 3);
    pairs.forEach(([a, b], k) => { palette[a % 4].toArray(lineColors, k * 6); palette[b % 4].toArray(lineColors, k * 6 + 3); });
    for (const geometry of [tube, halo]) {
      const position = geometry.attributes.position;
      const color = geometry.attributes.color as THREE.BufferAttribute;
      for (let i = 0; i < position.count; i++) {
        blend((position.getX(i) + 9) / 18, c);
        color.setXYZ(i, c.r, c.g, c.b);
      }
      color.needsUpdate = true;
    }
    nodes.forEach((n, i) => (n.material as THREE.LineBasicMaterial).color.copy(palette[i % 4]));
    pointGeometry.attributes.tint.needsUpdate = true;
    lineGeometry.attributes.color.needsUpdate = true;
  };

  let target = 0, progress = 0, time = 0, frame = 0, last = 0;
  let disposed = false;
  const mouse = new THREE.Vector2(0, 0);
  const smooth = (t: number) => t * t * (3 - 2 * t);

  const render = () => {
    const from = Math.min(3, Math.floor(progress));
    const mix = smooth(Math.min(1, progress - from));
    const a = keys[from], b = keys[from + 1];
    const drift = progress < 1.5 ? 0.18 : 0.05;
    for (let i = 0; i < count * 3; i++) positions[i] = a[i] + (b[i] - a[i]) * mix + Math.sin(time * 0.6 + i) * drift;
    pairs.forEach(([p, q], k) => {
      linePositions.set(positions.subarray(p * 3, p * 3 + 3), k * 6);
      linePositions.set(positions.subarray(q * 3, q * 3 + 3), k * 6 + 3);
    });
    pointGeometry.attributes.position.needsUpdate = true;
    lineGeometry.attributes.position.needsUpdate = true;
    // Connections gather, then give way to structure.
    lineMaterial.opacity = progress < 1 ? 0.12 + progress * 0.4 : Math.max(0.035, 0.52 - (progress - 1) * 0.55);
    const drawn = Math.min(1, Math.max(0.06, (progress - 0.7) / 1.5));
    const fade = progress > 3.3 ? Math.max(0.15, 1 - (progress - 3.3) * 1.4) : 1;
    for (const geometry of [tube, halo]) geometry.setDrawRange(0, Math.floor((geometry.index!.count * drawn) / 6) * 6);
    threadMaterial.opacity = fade * (progress < 0.7 ? 0.35 : 1);
    haloMaterial.opacity = 0.16 * fade;
    pointMaterial.uniforms.uOpacity.value = progress > 3.3 ? 0.6 : 1;
    nodes.forEach((n) => {
      n.position.fromArray(positions, n.userData.point * 3);
      n.rotation.set(time * 0.35 + n.userData.point, time * 0.5, 0);
      // The copilot chapter makes some ideas stand out.
      const noticed = progress > 2.6 && progress < 3.5 && n.userData.point % 21 === 0;
      n.scale.setScalar(noticed ? 2 + Math.sin(time * 4) * 0.3 : 1);
    });
    world.rotation.y += ((progress < 1.5 ? Math.sin(time * 0.12) * 0.35 : 0) + mouse.x * 0.1 - world.rotation.y) * 0.05;
    world.rotation.x += (-mouse.y * 0.06 - world.rotation.x) * 0.05;
    // On wide screens, move the shape clear of the text during the middle chapters.
    const aside = camera.aspect > 1.2 && progress > 0.5 && progress < 3.4 ? 4 : 0;
    world.position.x += (aside - world.position.x) * (options.animate ? 0.05 : 1);
    renderer.render(scene, camera);
  };

  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    if (document.hidden || now - last < (small ? 48 : 15)) return;
    time += Math.min(0.05, (now - last) / 1000);
    last = now;
    progress += (target - progress) * 0.08;
    render();
  };

  const resize = () => {
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    // Stand further back on narrow screens so the whole shape stays in view.
    camera.position.z = Math.max(14, 17 / camera.aspect);
    camera.updateProjectionMatrix();
    pointMaterial.uniforms.uScale.value = innerHeight * renderer.getPixelRatio() * 0.9;
    if (!options.animate) render();
  };
  const move = (e: PointerEvent) => {
    mouse.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
    pointMaterial.uniforms.uMouse.value.copy(mouse);
  };
  const lost = (e: Event) => { e.preventDefault(); options.onError(); };

  paint();
  resize();
  const theme = new MutationObserver(() => { paint(); render(); });
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  addEventListener('resize', resize);
  renderer.domElement.addEventListener('webglcontextlost', lost);
  if (options.animate) {
    addEventListener('pointermove', move, { passive: true });
    // Let the GPU compile in the background before the first frame.
    renderer.compileAsync(scene, camera).then(() => { if (!disposed) frame = requestAnimationFrame(loop); });
  }

  return {
    /** 0 to 4, one unit per chapter. */
    setProgress(value: number) { target = value; },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      theme.disconnect();
      removeEventListener('resize', resize);
      removeEventListener('pointermove', move);
      renderer.domElement.removeEventListener('webglcontextlost', lost);
      for (const g of [pointGeometry, lineGeometry, nodeGeometry, edges, tube, halo]) g.dispose();
      for (const m of [pointMaterial, lineMaterial, threadMaterial, haloMaterial]) m.dispose();
      nodes.forEach((n) => (n.material as THREE.Material).dispose());
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
