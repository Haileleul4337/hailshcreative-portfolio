"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { imageUrl, photos, wrapIndex, type PhotoExif, type SourceRect } from "./gallery-photos";
import styles from "./print-gallery.module.css";

type Props = { initial: number; source?: SourceRect; dismiss: () => void };
let metadataRequest: Promise<Record<string, PhotoExif>> | undefined;

export default function PhotoLightbox({ initial, source, dismiss }: Props) {
  const [index, setIndex] = useState(initial);
  const [metadata, setMetadata] = useState<Record<string, PhotoExif> | null>(null);
  const [metadataFailed, setMetadataFailed] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const print = useRef<HTMLImageElement>(null);
  const photo = photos[index];
  const tags = metadata?.[photo.file];

  useLayoutEffect(() => {
    const element = dialog.current!;
    const overflow = document.body.style.overflow;
    element.showModal();
    document.body.style.overflow = "hidden";
    const image = print.current;
    let animation: Animation | undefined;
    if (image && source && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const box = image.getBoundingClientRect();
      if (box.width && box.height && source.width && source.height) {
        const transform = "translate(" + (source.left - box.left) + "px," + (source.top - box.top) + "px) scale(" + source.width / box.width + "," + source.height / box.height + ")";
        animation = image.animate([{ transform }, { transform: "none" }], { duration: 380, easing: "cubic-bezier(.2,.8,.25,1)" });
      }
    }
    return () => { animation?.cancel(); element.close(); document.body.style.overflow = overflow; };
  }, [source]);

  useEffect(() => {
    let active = true;
    metadataRequest ??= fetch("/gallery-exif").then(response => {
      if (!response.ok) throw Error("Metadata request failed");
      return response.json();
    }).catch(error => { metadataRequest = undefined; throw error; });
    metadataRequest.then(result => { if (active) setMetadata(result); })
      .catch(() => { if (active) setMetadataFailed(true); });
    return () => { active = false; };
  }, []);

  const move = (direction: number) => setIndex(i => wrapIndex(i + direction));
  return (
    <dialog className={styles.lightbox} ref={dialog} aria-labelledby="photo-title"
      onCancel={event => { event.preventDefault(); dismiss(); }}
      onKeyDown={event => {
        if (event.altKey || event.metaKey || event.ctrlKey) return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault(); move(event.key === "ArrowLeft" ? -1 : 1);
        }
      }}>
      <div className={styles.lightboxBar}>
        <span>Hailsh Creative <span aria-hidden="true">/</span> Selected photographs</span>
        <button type="button" onClick={dismiss} aria-label="Close photograph"><X size={20} /> Close</button>
      </div>
      <div className={styles.spread}>
        <div className={styles.imageWell}>
          <Image key={photo.file} ref={print} src={imageUrl(index)} alt={photo.alt} width={photo.width} height={photo.height} unoptimized priority />
        </div>
        <div className={styles.notes} aria-live="polite" aria-atomic="true">
          <p className={styles.category}>{photo.category}</p>
          <h2 id="photo-title">{photo.title}</h2>
          <p className={styles.story}>{photo.story}</p>
          <dl className={styles.metadata}>
            {tags?.camera && <><dt>Camera</dt><dd>{tags.camera}</dd></>}
            {tags?.lens && <><dt>Lens</dt><dd>{tags.lens}</dd></>}
            {tags?.exposure && <><dt>Exposure</dt><dd>{tags.exposure}</dd></>}
            <dt>Image</dt><dd>{photo.width.toLocaleString("en-US")} × {photo.height.toLocaleString("en-US")} pixels</dd>
          </dl>
          {(!tags?.camera || !tags?.lens) && <p className={styles.metaNote}>
            {metadataFailed ? "Camera details could not be loaded." : !metadata ? "Reading camera details…" :
              !tags?.camera && !tags?.lens ? "Camera and lens details were omitted from this export." :
              !tags.camera ? "Camera model omitted from this export." : "Lens model omitted from this export."}
          </p>}
        </div>
      </div>
      <div className={styles.lightboxNav}>
        <button type="button" onClick={() => move(-1)} aria-label="Previous full-screen photograph"><ArrowLeft size={19} /> Previous</button>
        <span>{String(index + 1).padStart(2, "0")} / {String(photos.length).padStart(2, "0")}</span>
        <button type="button" onClick={() => move(1)} aria-label="Next full-screen photograph">Next <ArrowRight size={19} /></button>
      </div>
    </dialog>
  );
}
