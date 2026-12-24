"use client";

import Image from "next/image";
import { ArrowLeft, ArrowRight, Camera, Maximize2, Scan, ZoomIn } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { imageUrl, photos, wrapIndex, type SourceRect } from "./gallery-photos";
import PhotoLightbox from "./photo-lightbox";
import styles from "./print-gallery.module.css";

export default function PrintGallery() {
  const [active, setActive] = useState(0);
  const [closeUp, setCloseUp] = useState(false);
  const [opened, setOpened] = useState<{ initial: number; source?: SourceRect } | null>(null);
  const activeRef = useRef(0);
  const stage = useRef<HTMLDivElement>(null);
  const monitor = useRef<HTMLButtonElement>(null);
  const photoElement = useRef<HTMLImageElement>(null);
  const effect = useRef<HTMLCanvasElement>(null);
  const returnFocus = useRef<HTMLButtonElement | null>(null);
  const touch = useRef<{ x: number; y: number; id: number } | null>(null);
  const skipClick = useRef(false);

  function select(index: number) {
    activeRef.current = index;
    setActive(index);
  }

  function step(direction: number) {
    select(wrapIndex(activeRef.current + direction));
  }

  function openPhoto(origin: HTMLButtonElement | null) {
    returnFocus.current = origin;
    setOpened({ initial: activeRef.current, source: photoElement.current?.getBoundingClientRect() });
  }

  function close() {
    setOpened(null);
    requestAnimationFrame(() => returnFocus.current?.focus({ preventScroll: true }));
  }

  useEffect(() => {
    const display = monitor.current!;
    let accumulated = 0, lastEvent = -Infinity, lastStep = -Infinity, direction = 0;
    function wheel(e: WheelEvent) {
      if (e.ctrlKey || e.metaKey) return;
      const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (!delta) return;
      const sign = Math.sign(delta);
      const now = performance.now();
      const newGesture = now - lastEvent > 170 || sign !== direction;
      if (newGesture) { accumulated = 0; lastStep = -Infinity; }
      lastEvent = now;
      direction = sign;
      const next = activeRef.current + sign;
      if (next < 0 || next >= photos.length) {
        // Finish the current wheel notch, then let the page scroll at either end.
        if (now - lastStep < 165) e.preventDefault();
        return;
      }
      e.preventDefault();
      if (now - lastStep < 400) return;
      accumulated += Math.abs(delta) * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? display.clientHeight : 1);
      if (accumulated >= 32) { select(next); accumulated = 0; lastStep = now; }
    }
    display.addEventListener("wheel", wheel, { passive: false });
    return () => display.removeEventListener("wheel", wheel);
  }, []);

  useEffect(() => {
    const surface = stage.current!;
    const lcd = monitor.current!;
    const canvas = effect.current!;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let generation = 0;
    let tidy: (() => void) | undefined;
    const run = async () => {
      const attempt = ++generation;
      tidy?.(); tidy = undefined;
      if (motion.matches) return;
      const { attachCameraMotion } = await import("./gallery-scene");
      if (attempt === generation && !motion.matches) {
        tidy = attachCameraMotion(surface, lcd, canvas, () => photoElement.current);
      }
    };
    void run().catch(() => {});
    const changed = () => { void run().catch(() => {}); };
    motion.addEventListener("change", changed);
    return () => { generation++; motion.removeEventListener("change", changed); tidy?.(); };
  }, []);

  const photo = photos[active];
  return (
    <section className={styles.gallery} aria-label="Featured photography" onKeyDown={e => {
      if (opened || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault(); step(e.key === "ArrowLeft" ? -1 : 1);
      }
    }}>
      <div className={styles.cameraHeader}>
        <span><Camera size={16} aria-hidden="true" /> Sony α7 IV</span>
        <button type="button" aria-pressed={closeUp} onClick={() => setCloseUp(v => !v)}>
          {closeUp ? <Scan size={16} /> : <ZoomIn size={16} />} {closeUp ? "Show camera" : "Enlarge monitor"}
        </button>
      </div>
      <div ref={stage} className={styles.stage} data-closeup={closeUp}>
        <div className={styles.parallax}>
          <div className={styles.camera}>
            {/* Sony α7 IV photograph by Bautsch, CC0: https://commons.wikimedia.org/wiki/File:Sony.alpha.7IV.G.24-105mm.DSC00147.png */}
            <Image className={styles.bodyPhoto} src="/camera/sony-a7-iv.webp" alt="Rear view of a Sony A7 IV with its monitor swung out to the left" width={2000} height={1333} priority unoptimized draggable={false} />
            <button type="button" ref={monitor} className={styles.monitor} aria-label={`Open ${photo.title} full screen`} aria-describedby="camera-instructions"
              onPointerDown={e => {
                skipClick.current = false;
                if (e.pointerType === "mouse" || !e.isPrimary) return;
                touch.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerUp={e => {
                const start = touch.current; touch.current = null;
                if (!start || start.id !== e.pointerId) return;
                const dx = e.clientX - start.x, dy = e.clientY - start.y;
                if (Math.abs(dx) >= 24 && Math.abs(dx) > Math.abs(dy) * 1.25) {
                  skipClick.current = true; step(dx < 0 ? 1 : -1);
                } else if (Math.hypot(dx, dy) > 12) { skipClick.current = true; }
              }}
              onPointerCancel={() => { touch.current = null; skipClick.current = true; }}
              onClick={e => {
                if (e.detail > 0 && skipClick.current) { skipClick.current = false; return; }
                openPhoto(monitor.current);
              }}>
              <span className={styles.glass}>
                <span className={styles.playbackFrame} style={{ width: `min(100%, ${100 * photo.width / photo.height}cqh)`, aspectRatio: photo.width / photo.height }}>
                  <Image key={photo.file} ref={photoElement} className={styles.playbackPhoto} src={imageUrl(active)} alt={photo.alt}
                    width={photo.width} height={photo.height} priority={active === 0} unoptimized draggable={false} />
                  <canvas ref={effect} className={styles.shader} aria-hidden="true" />
                </span>
                <span className={styles.playbackIcon} aria-hidden="true">▷</span>
                <span className={styles.frameNumber} aria-hidden="true">{String(active + 1).padStart(2, "0")}/{String(photos.length).padStart(2, "0")}</span>
              </span>
            </button>
          </div>
        </div>
      </div>
      <div className={styles.caption}>
        <div className={styles.selection} aria-live="polite" aria-atomic="true">
          <span className={styles.category}>{String(active + 1).padStart(2, "0")} / {String(photos.length).padStart(2, "0")} · {photo.category}</span>
          <span className={styles.title}>{photo.title}</span>
        </div>
        <div className={styles.controls}>
          <button type="button" onClick={() => step(-1)} aria-label="Previous photograph"><ArrowLeft size={17} /></button>
          <button type="button" onClick={() => step(1)} aria-label="Next photograph"><ArrowRight size={17} /></button>
          <button type="button" className={styles.expand} onClick={e => openPhoto(e.currentTarget)} aria-label="Open full-screen photograph"><Maximize2 size={16} /> <span>Open</span></button>
        </div>
      </div>
      <p className={styles.hint} id="camera-instructions"><span>Scroll over the monitor to browse. Click to open.</span><span>Swipe across the monitor to browse. Tap to open.</span></p>
      {opened && <PhotoLightbox {...opened} dismiss={close} />}
    </section>
  );
}
