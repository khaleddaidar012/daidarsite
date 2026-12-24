'use client'
import {useEffect,useState} from 'react';
import {Store,Monitor,MessagesSquare,Users, Wrench,Pause,Play} from 'lucide-react';
import styles from './workspace.module.css';
const slides=[
 {ar:'متاجر إلكترونية',en:'Online stores',description:'وسّع دائرة عملائك وابدأ البيع عبر الإنترنت.',english:'Reach more customers and start selling online.',Icon:Store},
 {ar:'أنظمة إلكترونية',en:'Business systems',description:'نظّم شغلك وتابع المبيعات والمخزون بسهولة.',english:'Manage sales and inventory with less effort.',Icon:Monitor},
 {ar:'إدارة العملاء',en:'Customer management',description:'حسّن التواصل مع عملائك المحتملين وتابع طلباتهم.',english:'Stay in touch with customers and follow their requests.',Icon:MessagesSquare},
 {ar:'إدارة فريقك',en:'Team management',description:'نظّم مهام فريقك وتابع سير العمل من مكان واحد.',english:'Organize team tasks and follow progress in one place.',Icon:Users},
 {ar:'خدمات أخرى',en:'More services',description:'إدارة أنظمتك الحالية واستشارات تقنية تناسب احتياجاتك.',english:'System management and technical advice for your business.',Icon:Wrench},
];
export default function ServiceSlider({ar}:{ar:boolean}){
 const [index,setIndex]=useState(0),[leaving,setLeaving]=useState(false),[hover,setHover]=useState(false),[focused,setFocused]=useState(false),[paused,setPaused]=useState(false),[reduced,setReduced]=useState(true),[visible,setVisible]=useState(true);
 useEffect(()=>{const media=window.matchMedia('(prefers-reduced-motion: reduce)');const motion=()=>setReduced(media.matches),visibility=()=>setVisible(!document.hidden);motion();visibility();media.addEventListener('change',motion);document.addEventListener('visibilitychange',visibility);return()=>{media.removeEventListener('change',motion);document.removeEventListener('visibilitychange',visibility)}},[]);
 const stopped=paused||hover||focused||reduced||!visible;
 useEffect(()=>{if(stopped){setLeaving(false);return}let exit:ReturnType<typeof setTimeout>;const timer=setInterval(()=>{setLeaving(true);exit=setTimeout(()=>{setIndex(i=>(i+1)%slides.length);setLeaving(false)},220)},4000);return()=>{clearInterval(timer);clearTimeout(exit)}},[stopped]);
 const slide=slides[index],Icon=slide.Icon;
 return (
  <section
   aria-label={ar?'اكتشف خدمات دعيدر':'Explore Daidar services'}
   className="rounded-2xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-6 sm:p-8 shadow-xs transition-colors"
   onMouseEnter={()=>setHover(true)}
   onMouseLeave={()=>setHover(false)}
   onFocusCapture={()=>setFocused(true)}
   onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget))setFocused(false)}}
   data-paused={stopped}
  >
   <div key={index} className="flex flex-col sm:flex-row sm:items-center gap-5">
    <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[#ECFEFF] dark:bg-[#08BCD4]/15 text-[#067A8E] dark:text-[#4DD8E8] border border-[#A5F3FC] dark:border-[#08BCD4]/30">
     <Icon size={28} aria-hidden="true"/>
    </span>
    <div className="space-y-1.5 min-w-0">
     <p className="text-xs font-bold text-[#067A8E] dark:text-[#4DD8E8]">{ar?'حلول أبسط لشغلك':'Simple tools for your business'}</p>
     <h2 className="text-2xl sm:text-3xl font-bold text-[#081525] dark:text-white tracking-tight">{ar?slide.ar:slide.en}</h2>
     <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">{ar?slide.description:slide.english}</p>
    </div>
   </div>
   <div className="mt-5 pt-4 border-t border-slate-100 dark:border-[#1E3A5F] flex items-center justify-between gap-3">
    <div className="flex items-center gap-2">
     {slides.map((s,i)=>(
      <button
       key={s.en}
       type="button"
       aria-label={ar?s.ar:s.en}
       aria-pressed={i===index}
       onClick={()=>{setIndex(i);setLeaving(false)}}
       className={`h-2.5 rounded-full transition-all cursor-pointer ${i===index?'w-7 bg-[#08BCD4]':'w-2.5 bg-slate-300 dark:bg-slate-600 hover:bg-slate-400'}`}
      />
     ))}
    </div>
    <button
     type="button"
     onClick={()=>setPaused(p=>!p)}
     aria-label={paused?(ar?'تشغيل العرض':'Play slideshow'):(ar?'إيقاف العرض':'Pause slideshow')}
     className="grid h-9 w-9 place-items-center rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-slate-50 dark:bg-[#132945] text-slate-600 dark:text-slate-300 hover:text-[#08BCD4] cursor-pointer"
    >
     {paused?<Play size={15}/>:<Pause size={15}/>}
    </button>
   </div>
  </section>
 );
}
