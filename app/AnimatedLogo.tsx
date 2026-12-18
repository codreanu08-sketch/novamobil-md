"use client";
import { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "motion/react";
import "./AnimatedLogo.css";

/** Crisp vector brandmark; motion is decoration, not a dependency for navigation. */
export default function AnimatedLogo({onClick}:{onClick:()=>void}) {
  const reduced=useReducedMotion();
  const mark=useRef<SVGSVGElement>(null);
  useEffect(()=>{
    if(reduced||!mark.current)return;
    let cancelled=false;
    void import("animejs").then(({animate,stagger})=>{
      if(cancelled||!mark.current)return;
      animate(mark.current.querySelectorAll(".nm-logo-line"),{
        opacity:[0,1],translateY:[7,0],duration:650,delay:stagger(100,{start:180}),ease:"out(3)"
      });
    }).catch(()=>{});
    return ()=>{cancelled=true};
  },[reduced]);
  return <motion.button type="button" className="logo nm-animated-logo" onClick={onClick}
    aria-label="NovaMobil.md — Acasă" whileTap={reduced?undefined:{scale:.97}}
    whileHover={reduced?undefined:{scale:1.025}}
    transition={{type:"spring",stiffness:300,damping:24}}>
    <svg ref={mark} className="nm-logo-svg" viewBox="0 0 288 74" role="img" aria-label="NovaMobil.md">
      <defs>
        <linearGradient id="nmGraphite" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#697784"/><stop offset="100%" stopColor="#34414D"/>
        </linearGradient>
      </defs>
      <g className="nm-logo-symbol" fill="none" stroke="url(#nmGraphite)" strokeWidth="7.5" strokeLinecap="square" strokeLinejoin="miter">
        <path d="M9 50V12L34 50V12"/>
        <path d="M47 50V12L64 34L81 12V50"/>
      </g>
      <path d="M9 58H81" stroke="#52616F" strokeWidth="2" opacity=".35"/>
      <g className="nm-logo-line" fill="#26313B" fontFamily="Arial, Helvetica, sans-serif" fontWeight="800" fontSize="31" letterSpacing="-1.7">
        <text x="99" y="40">Nova</text>
      </g>
      <g className="nm-logo-line" fill="#52616F" fontFamily="Arial, Helvetica, sans-serif" fontWeight="800" fontSize="31" letterSpacing="-1.7">
        <text x="171" y="40">Mobil</text>
      </g>
      <g className="nm-logo-line" fill="#818B94" fontFamily="Arial, Helvetica, sans-serif" fontWeight="700" fontSize="14">
        <text x="250" y="55">.md</text>
      </g>
      <path d="M100 49H244" stroke="#D8DEE2" strokeWidth="1.5"/>
    </svg>
  </motion.button>;
}
