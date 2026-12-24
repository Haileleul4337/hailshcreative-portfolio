import * as THREE from "three";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

// Only enhance the active photograph. Playback and the full-screen viewer also work without a GPU.
export function attachCameraMotion(stage: HTMLElement, monitor: HTMLElement, canvas: HTMLCanvasElement, photo: () => HTMLImageElement | null) {
  const events = new AbortController();
  const config = { signal: events.signal };
  const intro = gsap.fromTo(stage, { "--rise": "10px" }, {
    "--rise": "0px", ease: "none",
    scrollTrigger: { trigger: stage, start: "top bottom", end: "center center", scrub: .4 },
  });
  stage.addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse") return;
    const box = stage.getBoundingClientRect();
    stage.style.setProperty("--pitch", (1.3 * (.5 - (e.clientY - box.top) / box.height)) + "deg");
    stage.style.setProperty("--yaw", (1.8 * ((e.clientX - box.left) / box.width - .5)) + "deg");
  }, config);
  stage.addEventListener("pointerleave", () => {
    stage.style.removeProperty("--pitch"); stage.style.removeProperty("--yaw");
  }, config);

  let renderer: THREE.WebGLRenderer | undefined, effectUnavailable = false;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 4);
  camera.position.z = 1;
  const geometry = new THREE.PlaneGeometry(2, 2);
  const uniforms = { print: { value: null as THREE.Texture | null }, hover: { value: 0 } };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: "varying vec2 at; void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `
      varying vec2 at;
      uniform sampler2D print;
      uniform float hover;
      void main() {
        vec2 uv = (at - .5) / (1.0 + hover * .016) + .5;
        vec2 shift = vec2(sin(uv.y * 5.) * .0018 * hover, 0.);
        vec4 color = texture2D(print, uv);
        color.r = texture2D(print, uv + shift).r;
        color.b = texture2D(print, uv - shift).b;
        gl_FragColor = color;
        #include <colorspace_fragment>
      }`,
  });
  scene.add(new THREE.Mesh(geometry, material));
  let target = 0, raf = 0, current: HTMLImageElement | null = null;

  function render() {
    raf = 0;
    const image = photo();
    if (!image?.complete || !image.naturalWidth || !renderer || document.hidden) {
      canvas.style.opacity = "0";
      return;
    }
    if (image !== current) {
      uniforms.print.value?.dispose();
      current = image;
      const scale = 600 / Math.max(image.naturalWidth, image.naturalHeight);
      renderer.setSize(Math.round(image.naturalWidth * scale), Math.round(image.naturalHeight * scale), false);
      const texture = new THREE.Texture(image);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.needsUpdate = true;
      uniforms.print.value = texture;
    }
    uniforms.hover.value += (target - uniforms.hover.value) * .22;
    renderer.render(scene, camera);
    canvas.style.opacity = target || uniforms.hover.value > .02 ? "1" : "0";
    if (Math.abs(target - uniforms.hover.value) > .01) raf = requestAnimationFrame(render);
  }
  function paint() { if (!raf && renderer && !effectUnavailable) raf = requestAnimationFrame(render); }
  function init() {
    if (renderer || effectUnavailable) return;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, powerPreference: "low-power", alpha: true, antialias: false });
    } catch { effectUnavailable = true; }
  }
  monitor.addEventListener("pointerenter", e => {
    if (e.pointerType !== "mouse") return;
    init(); target = 1; paint();
  }, config);
  monitor.addEventListener("pointerleave", () => { target = 0; paint(); }, config);
  monitor.addEventListener("load", () => { canvas.style.opacity = "0"; paint(); }, { ...config, capture: true });
  const changes = new MutationObserver(() => { canvas.style.opacity = "0"; paint(); });
  changes.observe(monitor, { childList: true, subtree: true, attributes: true, attributeFilter: ["src"] });
  canvas.addEventListener("webglcontextlost", () => { effectUnavailable = true; target = 0; cancelAnimationFrame(raf); canvas.style.opacity = "0"; }, config);

  return () => {
    events.abort(); changes.disconnect(); cancelAnimationFrame(raf);
    intro.scrollTrigger?.kill(); intro.kill();
    for (const variable of ["--pitch","--yaw","--rise"]) stage.style.removeProperty(variable);
    canvas.style.opacity = "0";
    uniforms.print.value?.dispose(); material.dispose(); geometry.dispose(); renderer?.dispose();
  };
}
