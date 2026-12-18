"use client";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import { shopPath } from "./paths";
type Category = {id:number;title:string};
const images=["canapele","paturi","saltele","dulapuri","dormitoare","mese","scaune","living","copii","oficiu"];
export default function HomeCategoryRail({cats,lang,offline,open}:{cats:Category[];lang:string;offline?:boolean;open:(id:number)=>void}) {
 const reduced=useReducedMotion();
 const ru=lang==="ru";
 const railRef=useRef<HTMLDivElement>(null);
 useEffect(()=>{if(railRef.current)railRef.current.scrollLeft=0;},[lang]);
 return <section className="nm-hyper-top" aria-label={ru?"Выберите мебель":"Explorează mobilierul"}>
   <div className="nm-hyper-top-head"><span>{ru?"Откройте коллекции":"Descoperă colecțiile"}</span><strong>{ru?"Мебель для каждой комнаты":"Mobilier pentru fiecare cameră"}</strong></div>
   <div className="nm-hyper-circles" ref={railRef}>
     {cats.slice(0,10).map((c,i)=><motion.a key={c.id} href={offline?"#":shopPath(lang,"c",c)}
       initial={reduced?false:{opacity:0,y:18,scale:.96}}
       whileInView={reduced?undefined:{opacity:1,y:0,scale:1}}
       viewport={{once:true,amount:.15}}
       transition={{duration:.48,delay:Math.min(i,7)*.055,ease:[.22,1,.36,1]}}
       whileTap={reduced?undefined:{scale:.95}}
       onClick={e=>{if(offline){e.preventDefault();open(c.id)}}}>
       <span className="nm-hyper-circle"><img src={"/brand/categories/"+(images[c.id]||"living")+".webp"} alt="" loading={i<5?"eager":"lazy"}/></span>
       <span>{c.title.split("|")[+ru]||c.title.split("|")[0]}</span>
     </motion.a>)}
   </div>
 </section>;
}
