"use client";
import { useEffect, useState, useRef, type ReactNode } from "react";
import {
  Maximize2,
  ChevronLeft,
  ChevronRight,
  Play,
  Ruler,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { frames, type Media } from "./lib/gallery";
import type { items } from "./data";
export default function ProductGallery({
  product,
  index,
  select,
  full = false,
  expand,
  ru,
  hidden = false,
  controls,
  indicators = false,
}: {
  product: (typeof items)[number];
  index: number;
  select: (n: number) => void;
  full?: boolean;
  expand?: () => void;
  ru: boolean;
  hidden?: boolean;
  controls?: ReactNode;
  indicators?: boolean;
}) {
  const slides = frames(product),
    length = slides.length;
  const current = slides[index] || slides[0];
  const [zoom, setZoom] = useState(false);
  const [failed, fail] = useState("");
  const stage = useRef<HTMLDivElement>(null);
  const touch = useRef<[number, number] | null>(null);
  const skip = useRef(false);
  const strip = useRef<HTMLDivElement>(null);
  const lastFrame = useRef(current.src);
  const title =
    product.title.split("|")[ru ? 1 : 0] || product.title.split("|")[0];
  const label = (m: Media) =>
    (ru ? m.ru : m.ro) ||
    (m.kind === "video"
      ? ru
        ? "Видео"
        : "Video"
      : m.kind === "diagram"
        ? ru
          ? "Схема с размерами"
          : "Schiță dimensională"
        : ru
          ? "Фото"
          : "Fotografie");
  function pick(i: number) {
    setZoom(false);
    select((i + length) % length);
  }
  useEffect(() => {
    if (lastFrame.current === current.src) return;
    lastFrame.current = current.src;
    if (!indicators || hidden || current.kind !== "photo" ||
        !window.matchMedia("(max-width:760px) and (prefers-reduced-motion:no-preference)").matches) return;
    const photo = stage.current?.querySelector<HTMLImageElement>("img.galerie-detail-photo");
    if (!photo) return;
    let stopped = false;
    void import("animejs").then(({ animate }) => {
      if (!stopped && photo.isConnected) animate(photo, { opacity: [0.78, 1], duration: 180, ease: "out(2)" });
    }).catch(() => {});
    return () => { stopped = true; };
  }, [current.src, current.kind, indicators, hidden]);
  useEffect(() => {
    const row = strip.current;
    const btn = row?.children[index] as HTMLElement;
    if (row && btn)
      row.scrollLeft = btn.offsetLeft - (row.clientWidth - btn.offsetWidth) / 2;
  }, [index, hidden]);
  useEffect(() => {
    if (!full) return;
    const key = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLVideoElement) return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        pick(index + (e.key === "ArrowLeft" ? -1 : 1));
      }
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [full, index, length]);
  function toggle(e: React.MouseEvent<HTMLButtonElement>) {
    if (skip.current) {
      skip.current = false;
      return;
    }
    if (!full) {
      expand?.();
      return;
    }
    const btn = e.currentTarget;
    const rect = btn.getBoundingClientRect();
    const x = e.detail ? (e.clientX - rect.left) / rect.width : 0.5,
      y = e.detail ? (e.clientY - rect.top) / rect.height : 0.5;
    setZoom(!zoom);
    requestAnimationFrame(() =>
      btn.scrollTo(
        zoom ? 0 : btn.scrollWidth * x - btn.clientWidth / 2,
        zoom ? 0 : btn.scrollHeight * y - btn.clientHeight / 2,
      ),
    );
  }
  const video = current.kind === "video";
  return (
    <div className={"media-gallery" + (full ? " expanded" : "")}>
      <div
        ref={stage}
        className="media-stage"
        data-kind={current.kind}
        onTouchStart={(e) => {
          skip.current = false;
          touch.current =
            !zoom && !video && e.touches.length === 1
              ? [e.touches[0].clientX, e.touches[0].clientY]
              : null;
        }}
        onTouchEnd={(e) => {
          if (!touch.current || length < 2) return;
          const dx = e.changedTouches[0].clientX - touch.current[0],
            dy = e.changedTouches[0].clientY - touch.current[1];
          touch.current = null;
          if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) {
            skip.current = true;
            pick(index + (dx < 0 ? 1 : -1));
            setTimeout(() => {
              skip.current = false;
            }, 350);
          }
        }}
      >
        {failed === current.src ? (
          <p role="status">
            {ru ? "Файл не загрузился." : "Fișierul nu s-a încărcat."}{" "}
            <button onClick={() => fail("")}>
              {ru ? "Повторить" : "Reîncearcă"}
            </button>
          </p>
        ) : video ? (
          !hidden && (
            <video
              key={current.src}
              controls
              playsInline
              preload="metadata"
              aria-label={label(current)}
              src={current.src}
              onError={() => fail(current.src)}
            />
          )
        ) : (
          <button
            key={current.src}
            className={full ? "full-photo" : "zoom"}
            aria-label={
              ru
                ? zoom
                  ? "Уменьшить"
                  : "Увеличить"
                : zoom
                  ? "Micșorează"
                  : "Mărește"
            }
            aria-pressed={full ? zoom : undefined}
            onClick={toggle}
          >
            <img
              src={current.src}
              alt={title + " · " + label(current)}
              className="galerie-detail-photo"
              fetchPriority={index === 0 ? "high" : "auto"}
              onError={() => fail(current.src)}
            />
            {!full && <Maximize2 />}
          </button>
        )}
        {!zoom &&
          !video &&
          length > 1 &&
          [-1, 1].map((d) => (
            <button
              key={d}
              className={"media-arrow " + (d < 0 ? "prev" : "next")}
              aria-label={
                d < 0
                  ? ru
                    ? "Назад"
                    : "Imaginea anterioară"
                  : ru
                    ? "Далее"
                    : "Imaginea următoare"
              }
              onClick={() => pick(index + d)}
            >
              {d < 0 ? <ChevronLeft /> : <ChevronRight />}
            </button>
          ))}
        {controls}
      </div>
      {indicators&&length>1&&<div className="nm-ref-pager" data-many={length>7} aria-label={ru?"Фото товара":"Galerie de produs"}>
        {length<=7?slides.map((m,i)=><button type="button" key={m.src} aria-label={label(m)+" "+(i+1)} aria-pressed={i===index} onClick={()=>pick(i)}><i/></button>):<>
          <button type="button" aria-label={ru?"Предыдущее":"Imaginea anterioară"} onClick={()=>pick(index-1)}><ChevronLeft size={16}/></button>
          <span aria-live="polite">{index+1} / {length}</span>
          <button type="button" aria-label={ru?"Следующее":"Imaginea următoare"} onClick={()=>pick(index+1)}><ChevronRight size={16}/></button>
        </>}
      </div>}
      <div className="media-caption" aria-live="polite">
        <span>
          {index + 1} / {length}
        </span>
        <b>{label(current)}</b>
        {full && !video && (
          <button onClick={() => setZoom(!zoom)}>
            {zoom ? <ZoomOut /> : <ZoomIn />}
            {zoom ? "1×" : "2×"}
          </button>
        )}
        {video && length > 1 && (
          <>
            <button
              aria-label={ru ? "Назад" : "Anterior"}
              onClick={() => pick(index - 1)}
            >
              <ChevronLeft />
            </button>
            <button
              aria-label={ru ? "Далее" : "Următor"}
              onClick={() => pick(index + 1)}
            >
              <ChevronRight />
            </button>
          </>
        )}
      </div>
      {length > 1 && (
        <div className="thumbs media-strip" ref={strip}>
          {slides.map((m, i) => (
            <button
              key={m.src}
              aria-pressed={i === index}
              aria-label={label(m) + " " + (i + 1)}
              onClick={() => pick(i)}
            >
              {m.kind === "video" ? (
                <>
                  <Play size={21} />
                  Video
                </>
              ) : (
                <img loading="lazy" src={m.src} alt="" />
              )}
              {m.kind === "diagram" && <Ruler size={20} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
