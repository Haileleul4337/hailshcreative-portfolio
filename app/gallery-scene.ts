import * as THREE from "three";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { imageUrl, photos, wrapIndex, type SourceRect } from "./gallery-photos";

gsap.registerPlugin(ScrollTrigger);

const vertexShader = `
  varying vec2 texCoord;
  uniform float hover;
  uniform float time;
  void main() {
    texCoord = uv;
    vec3 p = position;
    float envelope = sin(uv.x * 3.14159) * sin(uv.y * 3.14159);
    // Keep the entire print in front of its mount as the paper ripples.
    p.z += hover * envelope * (1.0 + sin(uv.y * 7.0 + time * 1.7)) * 0.019;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }`;
const fragmentShader = `
  varying vec2 texCoord;
  uniform sampler2D photograph;
  uniform float hover;
  uniform vec2 cursor;
  void main() {
    vec2 uv = texCoord;
    vec2 offset = (uv - cursor) * (0.0024 * hover);
    vec4 color = texture2D(photograph, uv);
    color.r = texture2D(photograph, clamp(uv + offset, 0.0, 1.0)).r;
    color.b = texture2D(photograph, clamp(uv - offset, 0.0, 1.0)).b;
    gl_FragColor = color;
    #include <colorspace_fragment>
  }`;

export type GalleryScene = {
  step: (direction: number) => void;
  pause: (paused: boolean) => void;
  cover: (covered: boolean) => void;
  bounds: () => SourceRect | undefined;
  dispose: () => void;
};
type Options = {
  active: number;
  ready: () => void;
  fail: () => void;
  select: (index: number) => void;
  open: (index: number, source?: SourceRect) => void;
};

export function createGallery(canvas: HTMLCanvasElement, tour: HTMLElement, options: Options): GalleryScene {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 38);
  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const drift = new THREE.Vector2();
  const localAim = new THREE.Vector2(.5, .5);
  const projection = new THREE.Vector3();
  const radius = 6.2;
  const count = photos.length * 2;
  const stride = 2 * Math.PI / count;
  const photograph = new THREE.PlaneGeometry(2, 3, 20, 28);
  const board = new THREE.BoxGeometry(2.17, 3.18, .075);
  const rim = new THREE.MeshStandardMaterial({ color: 0x715544, roughness: .65 });
  const mat = new THREE.MeshBasicMaterial({ color: 0xf4ede1 });
  const matPlane = new THREE.PlaneGeometry(2.11, 3.12);
  scene.add(new THREE.HemisphereLight(0xfff4dc, 0x997665, 2.3));
  const key = new THREE.DirectionalLight(0xfff7e7, 2.4);
  key.position.set(-4, 8, 6);
  scene.add(key);

  const frames = Array.from({ length: count }, (_, slot) => {
    const group = new THREE.Group();
    const angle = slot * stride;
    const index = slot % photos.length;
    group.position.set(Math.sin(angle) * radius, 0, -Math.cos(angle) * radius);
    group.rotation.y = -angle;
    const backing = new THREE.Mesh(board, rim);
    backing.position.z = -.055;
    group.add(backing, new THREE.Mesh(matPlane, mat));
    const material = new THREE.ShaderMaterial({
      vertexShader, fragmentShader,
      uniforms: { photograph: { value: null }, hover: { value: 0 }, time: { value: 0 }, cursor: { value: new THREE.Vector2(.5,.5) } },
    });
    const mesh = new THREE.Mesh(photograph, material);
    mesh.position.z = .015;
    mesh.userData.slot = slot;
    group.add(mesh);
    scene.add(group);
    return { group, mesh, material, angle, index };
  });
  const printMeshes = frames.map(f => f.mesh);
  const textures: THREE.Texture[] = [];
  let target = options.active, position = target, selected = options.active;
  let hoverSlot = -1, pointerInside = false, paused = false, covered = false;
  let visible = true, loaded = false, dead = false, frameId = 0, lastTime = 0, time = 0;
  let scrollTween: gsap.core.Tween | undefined;
  const worldTarget = new THREE.Vector3();

  function rectFor(slot: number): SourceRect {
    const mesh = frames[slot].mesh;
    const box = canvas.getBoundingClientRect();
    const corners = [[-1,-1.5],[1,-1.5],[1,1.5],[-1,1.5]].map(([x,y]) => {
      projection.set(x,y,0).applyMatrix4(mesh.matrixWorld).project(camera);
      return [box.left + (projection.x + 1) * box.width / 2, box.top + (1 - projection.y) * box.height / 2];
    });
    const xs = corners.map(p => p[0]), ys = corners.map(p => p[1]);
    return { left: Math.min(...xs), top: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) };
  }

  function hit() {
    ray.setFromCamera(pointer, camera);
    return ray.intersectObjects(printMeshes, false)[0];
  }

  function render(now: number) {
    frameId = 0;
    if (dead || !loaded || !visible || covered || document.hidden) return;
    const dt = lastTime ? Math.min((now - lastTime) / 1000, .05) : 1 / 60;
    lastTime = now;
    if (!paused) time += dt;
    const blend = 1 - Math.exp(-dt * 12);
    position += (target - position) * blend;
    drift.x += ((pointerInside && !paused ? pointer.x : 0) - drift.x) * blend;
    drift.y += ((pointerInside && !paused ? pointer.y : 0) - drift.y) * blend;
    const theta = position * stride;
    const r = .95 + .22 * Math.sin(theta * 2);
    camera.position.set(Math.sin(theta) * r + Math.cos(theta) * drift.x * .17, .09 + drift.y * .095, -Math.cos(theta) * r + Math.sin(theta) * drift.x * .17);
    worldTarget.set(Math.sin(theta) * radius, .025 + drift.y * .035, -Math.cos(theta) * radius);
    camera.lookAt(worldTarget);
    camera.updateMatrixWorld();
    const hovered = pointerInside && !paused ? hit() : undefined;
    hoverSlot = hovered?.object.userData.slot ?? -1;
    if (hovered?.uv) localAim.copy(hovered.uv);
    canvas.style.cursor = hovered ? "zoom-in" : "default";
    frames.forEach(({ group, material, angle }, slot) => {
      const amount = material.uniforms.hover.value += ((slot === hoverSlot ? 1 : 0) - material.uniforms.hover.value) * blend;
      group.position.y = .052 * Math.sin(time * .66 + slot * 1.6);
      group.rotation.z = .011 * Math.sin(time * .48 + slot * 1.4);
      group.rotation.y = -angle + (localAim.x - .5) * .13 * amount;
      group.rotation.x = -(localAim.y - .5) * .10 * amount;
      group.scale.setScalar(1 + .055 * amount);
      material.uniforms.time.value = time;
      if (slot === hoverSlot) material.uniforms.cursor.value.copy(localAim);
    });
    renderer.render(scene, camera);
    const next = wrapIndex(Math.round(position));
    if (next !== selected) { selected = next; options.select(next); }
    if (!paused || Math.abs(position - target) > .0001 || Math.abs(drift.x) + Math.abs(drift.y) > .001 || frames.some(f => f.material.uniforms.hover.value > .001)) start();
  }

  function start() {
    if (!dead && loaded && visible && !covered && !document.hidden && !frameId) frameId = requestAnimationFrame(render);
  }
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    start();
  }
  const sizing = new ResizeObserver(resize);
  sizing.observe(canvas);
  const observing = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; lastTime = 0; start(); });
  observing.observe(canvas);
  const events = new AbortController();
  const config = { signal: events.signal };
  function locate(e: PointerEvent) {
    const b = canvas.getBoundingClientRect();
    pointer.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2);
  }
  canvas.addEventListener("pointermove", e => { locate(e); pointerInside = e.pointerType === "mouse"; start(); }, config);
  canvas.addEventListener("pointerleave", () => { pointerInside = false; start(); }, config);
  let press: { x: number; y: number; id: number } | null = null;
  canvas.addEventListener("pointerdown", e => { if (e.button === 0 && e.isPrimary) press = { x: e.clientX, y: e.clientY, id: e.pointerId }; }, config);
  canvas.addEventListener("pointercancel", () => { press = null; }, config);
  canvas.addEventListener("pointerup", e => {
    const down = press; press = null;
    if (!loaded || !down || down.id !== e.pointerId || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10) return;
    locate(e);
    const intersection = hit();
    if (intersection) {
      const slot = intersection.object.userData.slot as number;
      options.open(frames[slot].index, rectFor(slot));
    }
  }, config);
  document.addEventListener("visibilitychange", () => { lastTime = 0; start(); }, config);

  function dispose() {
    if (dead) return;
    dead = true;
    delete tour.dataset.camera;
    cancelAnimationFrame(frameId);
    events.abort(); observing.disconnect(); sizing.disconnect();
    scrollTween?.scrollTrigger?.kill(); scrollTween?.kill();
    frames.forEach(f => f.material.dispose());
    textures.forEach(t => t.dispose());
    photograph.dispose(); board.dispose(); matPlane.dispose(); rim.dispose(); mat.dispose();
    renderer.dispose();
  }
  canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); dispose(); options.fail(); }, config);
  const loader = new THREE.TextureLoader();
  Promise.all(photos.map(async (_, index) => {
    const tex = await loader.loadAsync(imageUrl(index));
    if (dead) { tex.dispose(); return; }
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    textures.push(tex);
    frames.filter(f => f.index === index).forEach(f => { f.material.uniforms.photograph.value = tex; });
  })).then(() => {
    if (dead) return;
    loaded = true;
    tour.dataset.camera = "ready";
    const scroll = { step: 0 };
    let last = 0;
    scrollTween = gsap.to(scroll, {
      step: photos.length - 1, ease: "none",
      scrollTrigger: {
        trigger: tour, start: "top top+=78",
        end: () => "+=" + Math.max(280, tour.offsetHeight - (getComputedStyle(tour).display === "block" ? window.innerHeight - 78 : 140)),
        scrub: .65, invalidateOnRefresh: true,
      },
      onUpdate() { target += scroll.step - last; last = scroll.step; start(); },
    });
    resize(); ScrollTrigger.refresh(); render(performance.now()); options.ready();
  }).catch(() => { if (!dead) { dispose(); options.fail(); } });

  return {
    step(direction) { target = Math.round(target) + direction; start(); },
    pause(value) { paused = value; start(); },
    cover(value) { covered = value; pointerInside = false; lastTime = 0; start(); },
    bounds() { return rectFor(((Math.round(position) % count) + count) % count); },
    dispose,
  };
}
