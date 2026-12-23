"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import styles from "./print-gallery.module.css";

const prints = [
  { title: "Wedding", file: "wedding", alt: "A bride and groom walking together on a garden staircase" },
  { title: "Graduation", file: "graduate", alt: "A graduate in black and gold holding her cap on stone steps" },
  { title: "Studio portrait", file: "studio", alt: "A woman in a pale mint hijab reflected in a studio mirror" },
];

export default function PrintGallery({ portfolioUrl }: { portfolioUrl: string }) {
  const [active, setActive] = useState(0);
  const nextButton = useRef<HTMLButtonElement>(null);
  const current = prints[active];

  function step(direction: number) {
    setActive(index => (index + direction + prints.length) % prints.length);
  }

  function handleKey(event: KeyboardEvent<HTMLElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      if (event.target instanceof Element && event.target.closest("[data-position]")) {
        nextButton.current?.focus({ preventScroll: true });
      }
      step(event.key === "ArrowLeft" ? -1 : 1);
    }
  }

  function lookAround(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || !window.matchMedia("(prefers-reduced-motion: no-preference)").matches) return;
    const room = event.currentTarget;
    const bounds = room.getBoundingClientRect();
    room.style.setProperty("--view-x", (((event.clientX - bounds.left) / bounds.width - .5) * 9) + "deg");
    room.style.setProperty("--view-y", ((.5 - (event.clientY - bounds.top) / bounds.height) * 5) + "deg");
  }

  return (
    <section className={styles.gallery} aria-label="Featured photography" onKeyDown={handleKey}>
      <div className={styles.room} onPointerMove={lookAround} onPointerLeave={event => {
        event.currentTarget.style.removeProperty("--view-x");
        event.currentTarget.style.removeProperty("--view-y");
      }}>
        <div className={styles.floor} aria-hidden="true" />
        <div className={styles.stage}>
          {prints.map((print, index) => {
            const offset = (index - active + prints.length) % prints.length;
            const position = ["front", "right", "left"][offset];
            return (
              <div key={print.file} className={styles.frame} data-position={position}>
                <span className={styles.back} aria-hidden="true" />
                <span className={styles.edgeLeft} aria-hidden="true" />
                <span className={styles.edgeRight} aria-hidden="true" />
                <span className={styles.edgeBottom} aria-hidden="true" />
                <div className={styles.face}>
                  <div className={styles.mat}>
                    <div className={styles.aperture}>
                      <Image
                        src={"/portfolio/" + print.file + ".webp"}
                        alt={index === active ? print.alt : ""}
                        fill
                        sizes="(max-width: 900px) 44vw, (max-width: 1500px) 24vw, 330px"
                        priority={index === 0}
                      />
                    </div>
                  </div>
                </div>
                {index === active ? (
                  <a className={styles.hit} href={portfolioUrl} target="_blank" rel="noopener noreferrer" aria-label={"Open the Pic-Time portfolio, featuring " + print.title} />
                ) : (
                  <button className={styles.hit} type="button" onClick={event => {
                    if (event.detail === 0) nextButton.current?.focus({ preventScroll: true });
                    setActive(index);
                  }} aria-label={"Show " + print.title.toLowerCase() + " photograph"} />
                )}
              </div>
            );
          })}
        </div>
      </div>
      <div className={styles.caption}>
        <p className={styles.selection} aria-live="polite" aria-atomic="true">
          <span className={styles.count}>0{active + 1} / 0{prints.length}</span>
          <span className={styles.title}>{current.title}</span>
        </p>
        <div className={styles.controls}>
          <button type="button" onClick={() => step(-1)} aria-label="Previous photograph"><ArrowLeft size={18} /></button>
          <button ref={nextButton} type="button" onClick={() => step(1)} aria-label="Next photograph"><ArrowRight size={18} /></button>
          <a href={portfolioUrl} target="_blank" rel="noopener noreferrer" aria-label="Open full Pic-Time portfolio"><ArrowUpRight size={18} /></a>
        </div>
      </div>
    </section>
  );
}
