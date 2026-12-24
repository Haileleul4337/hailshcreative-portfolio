"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export default function StudioMotion() {
  const anchor = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const page = anchor.current?.closest("main");
    if (!page) return;
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const progress = { value: 0 };
      gsap.to(progress, {
        value: 1, ease: "none",
        scrollTrigger: { trigger: page, start: "top top", end: "bottom bottom", scrub: .2 },
        onUpdate: () => page.style.setProperty("--page-progress", String(progress.value)),
      });
      page.querySelectorAll<HTMLElement>("[data-motion-section]").forEach(section => {
        gsap.fromTo(section, { "--travel": -1 }, {
          "--travel": 1, ease: "none", scrollTrigger: {
            trigger: section, start: "top bottom", end: "bottom top", scrub: .55,
          },
        });
      });
      // Reviews, the embedded portfolio and responsive layouts can all change the page height.
      const resize = new ResizeObserver(() => ScrollTrigger.refresh());
      resize.observe(page);
      return () => { resize.disconnect(); page.style.removeProperty("--page-progress"); };
    });
    return () => media.revert();
  }, []);
  return <span ref={anchor} hidden />;
}
