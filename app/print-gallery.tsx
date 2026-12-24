"use client";

import Image from "next/image";
import { ArrowLeft, ArrowRight, Maximize2, Pause, Play } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { imageUrl, photos, wrapIndex, type SourceRect } from "./gallery-photos";
import type { GalleryScene } from "./gallery-scene";
import PhotoLightbox from "./photo-lightbox";
import styles from "./print-gallery.module.css";

export default function PrintGallery() {
  const [active, setActive] = useState(0);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const [opened, setOpened] = useState<{ initial: number; source?: SourceRect } | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const fallback = useRef<HTMLImageElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const scene = useRef<GalleryScene | null>(null);
  const current = useRef(0);
  const modalOpen = useRef(false);
  const pausedRef = useRef(false);
  const select = useCallback((index: number) => { current.current = index; setActive(index); }, []);
  const open = useCallback((initial: number, source?: SourceRect) => {
    modalOpen.current = true; scene.current?.cover(true); setOpened({ initial, source });
  }, []);

  useEffect(() => {
    const surface = canvas.current!;
    const tour = surface.closest<HTMLElement>(".gallery-tour")!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let generation = 0;
    async function configure() {
      const attempt = ++generation;
      scene.current?.dispose(); scene.current = null; setReady(false);
      if (reduced.matches) return;
      try {
        const { createGallery } = await import("./gallery-scene");
        if (attempt !== generation) return;
        const instance = createGallery(surface, tour, {
          active: current.current, select, open,
          ready: () => { if (attempt === generation) setReady(true); },
          fail: () => { if (attempt === generation) { scene.current = null; setReady(false); } },
        });
        scene.current = instance;
        instance.cover(modalOpen.current); instance.pause(pausedRef.current);
      } catch { if (attempt === generation) setReady(false); }
    }
    void configure();
    reduced.addEventListener("change", configure);
    return () => { generation++; reduced.removeEventListener("change", configure); scene.current?.dispose(); scene.current = null; };
  }, [open, select]);

  function step(direction: number) {
    if (ready && scene.current) scene.current.step(direction);
    else { select(wrapIndex(current.current + direction)); scene.current?.step(direction); }
  }
  function openCurrent() { open(active, ready ? scene.current?.bounds() : fallback.current?.getBoundingClientRect()); }
  function close() {
    modalOpen.current = false; setOpened(null); scene.current?.cover(false);
    requestAnimationFrame(() => opener.current?.focus({ preventScroll: true }));
  }
  const photo = photos[active];
  return (
    <section className={styles.gallery} aria-label="Featured photography" onKeyDown={event => {
      if (modalOpen.current || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault(); step(event.key === "ArrowLeft" ? -1 : 1);
      }
    }}>
      <div className={styles.room} data-renderer={ready ? "webgl" : "still"}>
        <canvas ref={canvas} className={styles.canvas} aria-hidden="true" />
        {!ready && <button type="button" className={styles.poster} onClick={openCurrent} aria-label={"Open " + photo.title}>
          <Image ref={fallback} src={imageUrl(active)} alt={photo.alt} width={1365} height={2048} priority unoptimized />
        </button>}
        {ready && <button type="button" className={styles.motion} aria-label={paused ? "Resume floating motion" : "Pause floating motion"} aria-pressed={paused}
          onClick={() => { const next = !paused; pausedRef.current = next; setPaused(next); scene.current?.pause(next); }}>
          {paused ? <Play size={15} /> : <Pause size={15} />}
        </button>}
      </div>
      <div className={styles.caption}>
        <div className={styles.selection} aria-live="polite">
          <span className={styles.category}>{String(active + 1).padStart(2, "0")} / 06 · {photo.category}</span>
          <span className={styles.title}>{photo.title}</span>
        </div>
        <div className={styles.controls}>
          <button type="button" onClick={() => step(-1)} aria-label="Previous photograph"><ArrowLeft size={17} /></button>
          <button type="button" onClick={() => step(1)} aria-label="Next photograph"><ArrowRight size={17} /></button>
          <button type="button" className={styles.expand} ref={opener} onClick={openCurrent} aria-label="Open full-screen photograph"><Maximize2 size={16} /> <span>Open</span></button>
        </div>
      </div>
      {opened && <PhotoLightbox {...opened} dismiss={close} />}
    </section>
  );
}
