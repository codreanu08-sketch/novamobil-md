"use client";
import {useEffect,useState} from "react";
import {motion,useReducedMotion} from "motion/react";
import {ArrowRight} from "lucide-react";
export default function FurnitureWelcome({image,lang}:{image:string;lang:string}){
 const [open,setOpen]=useState(false);
 const reduced=useReducedMotion();
 useEffect(()=>{try{setOpen(localStorage.getItem("nm-welcome-v1")!=="seen")}catch{setOpen(false)}},[]);
 function dismiss(){setOpen(false);try{localStorage.setItem("nm-welcome-v1","seen")}catch{}}
 if(!open)return null;
 const ru=lang==="ru";
 return <div className="nm-welcome" role="dialog" aria-modal="true" aria-label={ru?"Добро пожаловать в NovaMobil":"Bine ai venit la NovaMobil"}>
   <motion.div className="nm-welcome-screen" initial={reduced?false:{opacity:0,y:14}} animate={{opacity:1,y:0}} transition={{duration:.45}}>
     <div className="nm-welcome-art"><img src={image} alt={ru?"Мебель NovaMobil":"Mobilier NovaMobil"}/><span className="nm-welcome-counter">01 — 03</span></div>
     <div className="nm-welcome-copy"><span className="nm-welcome-eyebrow">NOVAMOBIL · COLLECTION</span><h1>{ru?<>Мебель вне <em>времени.</em></>:<>Mobilier care trece <em>dincolo de timp.</em></>}</h1><p>{ru?"Мебель для уютного дома. Продуманные формы, тёплые материалы и детали.":"Piese atent alese, materiale calde și forme create pentru un cămin în care te simți bine."}</p>
       <button type="button" className="nm-welcome-next" onClick={dismiss}>{ru?"Открыть коллекцию":"Descoperă colecția"}<ArrowRight size={18}/></button><button type="button" className="nm-welcome-skip" onClick={dismiss}>{ru?"Пропустить":"Sari peste"}</button>
     </div>
   </motion.div>
 </div>
}