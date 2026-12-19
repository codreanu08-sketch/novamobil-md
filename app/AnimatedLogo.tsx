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
      <svg ref={mark} className="nm-logo-svg" viewBox="0 0 64 64" aria-hidden="true">
        <rect width="64" height="64" rx="15" fill="#142C4A"/>
        <path className="nm-joint-line" d="M12 44V20l18 24V20l12 14 11-14v24" fill="none" stroke="#fff" strokeWidth="4.7" strokeLinecap="round" strokeLinejoin="round"/>
        <path className="nm-joint-line" d="M12 51h18" fill="none" stroke="#DEB874" strokeWidth="2" strokeLinecap="round"/>
        <path d="M38 51h15" fill="none" stroke="#fff" strokeOpacity=".32" strokeWidth="2" strokeLinecap="round"/>
      </svg>
      <span className="nm-logo-wordmark">Nova<span>Mobil</span><small>.md</small></span>
    </motion.button>
  );
}
