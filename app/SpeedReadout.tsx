"use client";
import { useEffect, useState } from "react";

// Opt-in diagnostic for a single navigation. No collection endpoint or storage.
export default function SpeedReadout({ ru }: { ru: boolean }) {
  const [closed, close] = useState(false);
  const [stats, setStats] = useState<{
    ttfb: number;
    load: number;
    lcp?: number;
  }>();
  useEffect(() => {
    if (new URLSearchParams(location.search).get("viteza") !== "1") return;
    const nav = performance.getEntriesByType("navigation")[0] as
      PerformanceNavigationTiming | undefined;
    if (!nav) return;
    let lcp: number | undefined;
    const paint = () =>
      setStats({ ttfb: nav.responseStart, load: nav.loadEventEnd, lcp });
    let observer: PerformanceObserver | undefined;
    if (
      window.PerformanceObserver?.supportedEntryTypes?.includes(
        "largest-contentful-paint",
      )
    ) {
      observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) lcp = entry.startTime;
        paint();
      });
      observer.observe({ type: "largest-contentful-paint", buffered: true });
    }
    const loaded = () => {
      timer = window.setTimeout(paint, 10);
    };
    let timer: number | undefined;
    window.addEventListener("load", loaded);
    paint();
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("load", loaded);
      observer?.disconnect();
    };
  }, []);
  if (closed || !stats) return null;
  const ms = (n?: number) =>
    n ? Math.round(n) + " " + (ru ? "мс" : "ms") : "—";
  return (
    <aside
      style={{
        position: "fixed",
        top: 8,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 10000,
        background: "#102e50",
        color: "white",
        borderRadius: 10,
        padding: "12px 16px",
        fontSize: 13,
        width: "min(94vw,420px)",
      }}
    >
      <button
        onClick={() => close(true)}
        style={{ float: "right", padding: "4px 8px", color: "white" }}
        aria-label={ru ? "Закрыть" : "Închide"}
      >
        ✕
      </button>
      <strong>
        {ru ? "Скорость на этом устройстве" : "Viteza pe acest dispozitiv"}
      </strong>
      <div>
        TTFB {ms(stats.ttfb)} · LCP {ms(stats.lcp)} · Load {ms(stats.load)}
      </div>
      <small>
        {ru
          ? "Только этот просмотр. Данные остаются в браузере."
          : "Doar această vizită. Valorile rămân în browser."}
      </small>
    </aside>
  );
}
