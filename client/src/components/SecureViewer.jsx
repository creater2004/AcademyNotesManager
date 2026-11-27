import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import axios from 'axios';
import './SecureViewer.css';

pdfjsLib.GlobalWorkerOptions.workerSrc=workerSrc;
const api=axios.create({baseURL:import.meta.env.VITE_API_URL||'http://localhost:5000',withCredentials:true});

export default function SecureViewer({note,onClose,theme='light',onToggleTheme}) {
 const canvasRef=useRef(null), containerRef=useRef(null);
 const [watermark,setWatermark]=useState(null), [pageCount,setPageCount]=useState(0), [page,setPage]=useState(1), [busy,setBusy]=useState(true), [hidden,setHidden]=useState(false),[err,setErr]=useState('');
 const [pdf,setPdf]=useState(null);
 useEffect(()=>{
   let cancelled=false,doc=null;
   (async()=>{
     try{
       const wm=await api.get(`/api/notes/${note._id}/watermark`);
       if(cancelled)return;setWatermark(wm.data);
       const res=await api.get(`/api/notes/${note._id}/content`,{responseType:'arraybuffer'});
       if(cancelled)return;
       doc=await pdfjsLib.getDocument({data:new Uint8Array(res.data),disableAutoFetch:true,disableStream:true}).promise;
       if(cancelled){doc.destroy();return;}
       setPdf(doc);setPageCount(doc.numPages);setBusy(false);
     }catch(e){if(!cancelled){setErr(e.response?.data?.message||'Unable to load document');setBusy(false);}}
   })();
   return ()=>{cancelled=true;doc?.destroy?.();};
 },[note._id]);
 useEffect(()=>{
   if(!pdf||!canvasRef.current)return;
   let cancelled=false;
   (async()=>{try{
     const p=await pdf.getPage(page);const scale=Math.min(1.6,Math.max(0.8,window.innerWidth/900));const viewport=p.getViewport({scale});
     const canvas=canvasRef.current,ctx=canvas.getContext('2d');
     canvas.width=viewport.width;canvas.height=viewport.height;
     await p.render({canvasContext:ctx,viewport}).promise;
     if(!cancelled){canvas.style.display='block';}
   }catch(e){setErr('Rendering failed');}})();
   return()=>{cancelled=true;};
 },[pdf,page]);
 useEffect(()=>{
   const onVisibility=()=>setHidden(document.visibilityState!=='visible');
   const onKey=(e)=>{if(['PrintScreen','F12'].includes(e.key)||(e.ctrlKey||e.metaKey)&&['s','p','u'].includes(e.key.toLowerCase())){e.preventDefault();setHidden(true);setTimeout(()=>setHidden(false),1200);}};
   document.addEventListener('visibilitychange',onVisibility);document.addEventListener('keydown',onKey);
   const onContext=e=>e.preventDefault();containerRef.current?.addEventListener('contextmenu',onContext);
   return()=>{document.removeEventListener('visibilitychange',onVisibility);document.removeEventListener('keydown',onKey);containerRef.current?.removeEventListener('contextmenu',onContext);};
 },[]);
 return <div className="sv-modal" ref={containerRef} role="dialog" aria-modal="true">
   <div className="sv-toolbar"><strong>{note.title}</strong><div>{onToggleTheme&&<button className="sv-theme-toggle" onClick={onToggleTheme}>{theme==='dark'?'Light theme':'Dark theme'}</button>}<button disabled={page<=1} onClick={()=>setPage(p=>p-1)}>Prev</button><span>{page} / {pageCount||'—'}</span><button disabled={page>=pageCount} onClick={()=>setPage(p=>p+1)}>Next</button><button className="sv-close" onClick={onClose}>Close</button></div></div>
   {busy&&<p>Loading document…</p>}{err&&<p className="sv-error">{err}</p>}
   <div className="sv-stage">
     {hidden&&<div className="sv-blur"><strong>Viewer paused</strong><span>Return to the document window.</span></div>}
     <canvas ref={canvasRef} className="sv-canvas"/>
     {watermark&&<div className="sv-watermarks" aria-hidden="true">{Array.from({length:18},(_,i)=><span key={i}>{watermark.name}<br/>{watermark.email}<br/>{watermark.studentId}<br/>{new Date(watermark.stamp).toLocaleString()}</span>)}</div>}
   </div>
   <p className="sv-foot">Personalized viewer. Sharing or capturing this content is prohibited. Watermarks may be used to identify leaked copies.</p>
 </div>;
}
