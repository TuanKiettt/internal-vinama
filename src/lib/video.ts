import {getRegion,type RegionId} from './data';

/** Local preview only. Replace this boundary with the real generation API. */
export async function createPreview(photo:Blob,region:RegionId,signal:AbortSignal,onProgress:(n:number)=>void):Promise<Blob>{
 const url=URL.createObjectURL(photo);const portrait=new Image(),art=new Image();portrait.src=url;art.src=`/assets/${region}.png`;
 try{await Promise.all([portrait.decode(),art.decode()]);signal.throwIfAborted();
 if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream)throw Error('Trình duyệt chưa hỗ trợ xuất video. Hãy dùng Chrome hoặc Edge.');
 const canvas=document.createElement('canvas');canvas.width=540;canvas.height=960;const ctx=canvas.getContext('2d')!;
 const stream=canvas.captureStream(24),mime=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/mp4'].find(x=>MediaRecorder.isTypeSupported(x));
 if(!mime){stream.getTracks().forEach(t=>t.stop());throw Error('Không tìm thấy định dạng video phù hợp.');}
 return await new Promise<Blob>((resolve,reject)=>{
  const recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:2500000}),chunks:Blob[]=[];let frame=0,finished=false;const started=performance.now();
  const cleanup=()=>{cancelAnimationFrame(frame);stream.getTracks().forEach(t=>t.stop());signal.removeEventListener('abort',abort);};
  const fail=(e:unknown)=>{if(finished)return;finished=true;if(recorder.state!=='inactive')recorder.stop();cleanup();reject(e);};
  const abort=()=>fail(new DOMException('Đã hủy','AbortError'));signal.addEventListener('abort',abort,{once:true});
  recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};recorder.onerror=()=>fail(Error('Không thể ghi video. Hãy thử lại.'));
  recorder.onstop=()=>{if(finished)return;finished=true;cleanup();const blob=new Blob(chunks,{type:mime});if(blob.size){onProgress(100);resolve(blob);}else reject(Error('Video chưa được ghi. Hãy thử lại.'));};
  const r=getRegion(region);
  const draw=(now:number)=>{if(finished)return;const t=Math.min((now-started)/6000,1);ctx.fillStyle='#16090c';ctx.fillRect(0,0,540,960);ctx.fillStyle='#fdda7a';ctx.textAlign='center';ctx.font='600 24px "Be Vietnam Pro", sans-serif';ctx.fillText('VẠN XUÂN Awards',270,67);
   ctx.drawImage(portrait,0,0,portrait.width,portrait.height,30,110,480,640);
   if(t>.3){ctx.globalAlpha=Math.min((t-.3)*5,1);const[x,y,w,h]=r.crop;ctx.drawImage(art,x,y,w,h,30,110,480,640);ctx.globalAlpha=1;}
   ctx.strokeStyle='#fdda7a';ctx.strokeRect(30,110,480,640);ctx.font='600 34px "Be Vietnam Pro", sans-serif';ctx.fillText(t<.3?'Dấu ấn của bạn':r.name,270,812);ctx.font='16px sans-serif';ctx.fillStyle='#ddd5c3';ctx.fillText('Video trải nghiệm · Chưa ghép gương mặt AI',270,862);ctx.fillText('BA MIỀN DI SẢN. MỘT DẤU ẤN BẠN.',270,914);onProgress(Math.round(t*99));if(t<1)frame=requestAnimationFrame(draw);else recorder.stop();};
  try{recorder.start(250);draw(started);}catch(e){fail(e);}
 });
 }finally{URL.revokeObjectURL(url);}
}
