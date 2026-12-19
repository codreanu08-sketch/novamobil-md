"use client";
import { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "motion/react";
import "./AnimatedLogo.css";

export default function AnimatedLogo({ onClick }: { onClick: () => void }) {
  const reduced = useReducedMotion();
  const mark = useRef<SVGSVGElement>(null);
  useEffect(() => {
    if (reduced || !mark.current || !mark.current.closest("header")) return;
    try {
      if (sessionStorage.getItem("nm-mark-v3")) return;
      sessionStorage.setItem("nm-mark-v3", "1");
    } catch { return; }
    let stopped = false;
    void import("animejs").then(({ animate, stagger }) => {
      if (stopped || !mark.current) return;
      animate(mark.current.querySelectorAll(".nm-joint-line"), {
        opacity: [.5, 1], translateY: [3, 0], delay: stagger(65),
        duration: 335, ease: "out(3)",
      });
    }).catch(() => {});
    return () => { stopped = true; };
  }, [reduced]);
  return (
    <motion.button type="button" className="logo nm-animated-logo" onClick={onClick}
      aria-label="NovaMobil.md" whileTap={reduced?undefined:{scale:.97}}
      transition={{type:"spring",stiffness:380,damping:29}}>
      <img className="nm-logo-transparent" src="/brand/nova.svg" width={174} height={64} alt="" aria-hidden="true" /><small>.md</small></span>
    </motion.button>
  );
}
