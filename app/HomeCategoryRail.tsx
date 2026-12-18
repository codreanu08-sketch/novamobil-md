"use client";
import { motion, useReducedMotion } from "motion/react";

import { ArrowUpRight } from "lucide-react";
import { shopPath } from "./paths";
type Category = {id:number;title:string};
const images=["canapele","paturi","saltele","dulapuri","dormitoare","mese","scaune","living","copii","oficiu"];
export default function HomeCategoryRail({cats,lang,offline,open,openCatalog}:{cats:Category[];lang:string;offline?:boolean;open:(id:number)=>void;openCatalog:()=>void}) {
 const reduced=useReducedMotion();
 const ru=lang==="ru";
 return <section className="nm-hyper-top" aria-label={ru?"Выберите мебель":"Explorează mobilierul"}>
   <div className="nm-hyper-top-head"><span>{ru?"Откройте коллекции":"Descoperă colecțiile"}</span><strong>{ru?"Мебель для каждой комнаты":"Mobilier pentru fiecare cameră"}</strong><button className="nm-room-all" onClick={e=>{e.stopPropagation();openCatalog();}}>{ru?"Все":"Toate"}<ArrowUpRight size={13}/></button></div>
   <div className="nm-hyper-circles">
     {cats.slice(0,10).map((c,i)=><motion.a key={c.id} href={offline?"#":shopPath(lang,"c",c)}
       initial={false}
       whileHover={reduced?undefined:{y:-2}}
       transition={{duration:.18}}
       whileTap={reduced?undefined:{scale:.95}}
       onClick={e=>{if(offline){e.preventDefault();open(c.id)}}}>
       <span className="nm-hyper-circle"><img src={"/brand/categories/"+(images[c.id]||"living")+".webp"} alt="" loading={i<5?"eager":"lazy"}/></span>
       <span>{c.title.split("|")[+ru]||c.title.split("|")[0]}</span>
     </motion.a>)}
   </div>
 </section>;
}
