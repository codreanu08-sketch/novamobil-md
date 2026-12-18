import { useState, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { shopPath } from "./paths";
import styles from "./HomeCampaign.module.css";

const artwork = {sofa:"/0.webp", bed:"/4.webp", table:"/5.webp", pearl:"/3.webp", graphite:"/7.webp"} as const;
const slides = [
  { key:"sofa", category:"Canapele", eyebrow:"LIVING COLLECTION", title:"Acasă începe cu confortul.", ru:"Дом начинается с комфорта.", desc:"Canapele create pentru momentele în care vrei să rămâi acasă.", ruDesc:"Диваны для моментов, когда хочется остаться дома." },
  { key:"bed", category:"Paturi", eyebrow:"BEDROOM COLLECTION", title:"Liniștea are un loc al ei.", ru:"У спокойствия есть своё место.", desc:"Un dormitor în care fiecare detaliu te invită să te relaxezi.", ruDesc:"Спальня, в которой каждая деталь дарит спокойствие." },
  { key:"table", category:"Mese", eyebrow:"DINING COLLECTION", title:"Împreună e mai frumos.", ru:"Вместе всегда лучше.", desc:"Piese care aduc familia și prietenii mai aproape.", ruDesc:"Мебель, которая объединяет семью и друзей." },
  { key:"pearl", category:"Dulapuri", eyebrow:"STORAGE COLLECTION", title:"Ordinea poate fi frumoasă.", ru:"Порядок может быть красивым.", desc:"Depozitare inteligentă, design care rămâne actual.", ruDesc:"Умное хранение и дизайн вне времени." },
  { key:"graphite", category:"Dulapuri", eyebrow:"SIGNATURE COLLECTION", title:"Spațiul tău. Stilul tău.", ru:"Ваш дом. Ваш стиль.", desc:"Descoperă forme și finisaje cu personalitate.", ruDesc:"Откройте для себя выразительные формы и отделку." }
] as const;
type Category = {id:number;title:string};
export default function HomeCampaign({cats,lang,offline,open}:{cats:Category[];lang:string;offline?:boolean;open:(id:number)=>void}) {
 const reduce=useReducedMotion();
 const [index,setIndex]=useState(0);
 const touch=useRef<number|null>(null);
 const items=slides.flatMap(s=>{const c=cats.find(x=>x.title.split("|")[0].trim()===s.category);return c?[{s,c}]:[]});
 if(!items.length)return null;
 const active=index%items.length, {s,c}=items[active],ru=lang==="ru";
 const shift=(n:number)=>setIndex((active+n+items.length)%items.length);
 return <section className={styles.frame+" ruby-campaign"} aria-label={ru?"Коллекции NovaMobil":"Colecțiile NovaMobil"} onTouchStart={e=>{touch.current=e.touches[0].clientX}} onTouchEnd={e=>{if(touch.current===null)return;const d=touch.current-e.changedTouches[0].clientX;touch.current=null;if(Math.abs(d)>65)shift(Math.sign(d))}}>
   <div className={styles.editorial+" nm-campaign-layout"}>
     <div className={styles.copy+" nm-campaign-copy"}>
       <span className={styles.eyebrow+" nm-campaign-eyebrow"}><i/> {s.eyebrow}</span>
       <AnimatePresence mode="wait" initial={false}>
        <motion.div key={s.key} initial={reduce?false:{opacity:0,y:18}} animate={{opacity:1,y:0}} exit={reduce?undefined:{opacity:0,y:-12}} transition={{duration:reduce?0:.35}}>
          <h1>{ru?s.ru:s.title}</h1><p>{ru?s.ruDesc:s.desc}</p>
          <a className={styles.cta+" nm-campaign-cta"} href={offline?"#":shopPath(lang,"c",c)} onClick={e=>{if(offline){e.preventDefault();open(c.id)}}}>{ru?"Открыть коллекцию":"Descoperă colecția"} <ArrowUpRight size={18}/></a>
        </motion.div>
       </AnimatePresence>
       <div className={styles.bottom+" nm-campaign-bottom"}><span>0{active+1} <b>/</b> 0{items.length}</span><span>{ru?"МЕБЕЛЬ ДЛЯ ЖИЗНИ":"MOBILĂ PENTRU VIAȚĂ"}</span></div>
     </div>
     <div className={styles.visual+" nm-campaign-visual"}>
       <AnimatePresence mode="wait" initial={false}>
         <motion.a key={s.key} className={styles.photo+" nm-campaign-image"} href={offline?"#":shopPath(lang,"c",c)} onClick={e=>{if(offline){e.preventDefault();open(c.id)}}} initial={reduce?false:{opacity:.65,scale:1.025}} animate={{opacity:1,scale:1}} exit={reduce?undefined:{opacity:.7}} transition={{duration:reduce?0:.5}}>
           <img src={artwork[s.key]} alt={ru?s.ru:s.title} fetchPriority={active===0?"high":"auto"}/>
           <span className={styles.photoLabel+" nm-campaign-photo-label"}>{ru?"КОЛЛЕКЦИЯ":"COLECȚIA"} 0{active+1} <ArrowUpRight size={17}/></span>
         </motion.a>
       </AnimatePresence>
       <div className={styles.controls+" nm-campaign-controls"}><button aria-label={ru?"Предыдущая":"Anterior"} onClick={()=>shift(-1)}><ChevronLeft size={19}/></button><span>{String(active+1).padStart(2,"0")} — {String(items.length).padStart(2,"0")}</span><button aria-label={ru?"Следующая":"Următoarea"} onClick={()=>shift(1)}><ChevronRight size={19}/></button></div>
     </div>
   </div>
 </section>;
}