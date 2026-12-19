"use client";

import { useEffect } from "react";

/**
 * Lightweight storefront enhancements. The catalog remains fully usable if
 * animation is disabled, unavailable, or the JS bundle loads slowly.
 */
export default function StorefrontAnime() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let cancelled = false;
    let observer: IntersectionObserver | undefined;
    const animated = new WeakSet<Element>();

    void import("animejs").then(({ animate, stagger }) => {
      if (cancelled) return;
      const targets = [
        ".ruby-campaign",
        ".nm-index-header",
        ".nm-mobile-home [data-mh-reveal]",
        ".salvie-featured-card",
        "#popular-rail .category-entry",
        ".salvie-storefront .cards .card",
      ].join(", ");
      observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting || animated.has(entry.target)) continue;
          animated.add(entry.target);
          observer?.unobserve(entry.target);
          animate(entry.target, {
            opacity: [0.88, 1],
            translateY: [7, 0],
            duration: 260,
            ease: "out(3)",
          });
        }
      }, { threshold: 0.08, rootMargin: "0px 0px 60px 0px" });

      document.querySelectorAll(targets).forEach((node) => observer?.observe(node));
      // Header icons get a single, subtle entrance, without changing layout.
      const actions = document.querySelectorAll("header.wrap .head .action");
      if (actions.length) {
        animate(actions, {
          opacity: [0.7, 1],
          translateY: [-5, 0],
          delay: stagger(55),
          duration: 380,
          ease: "out(3)",
        });
      }
    }).catch(() => {
      // Never prevent shopping or navigation if animation cannot load.
    });

    return () => {
      cancelled = true;
      observer?.disconnect();
    };
  }, []);
  return null;
}
