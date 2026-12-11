import {useLayoutEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {Scene,PerspectiveCamera} from 'three';
import {CSS3DRenderer,CSS3DObject} from 'three/examples/jsm/renderers/CSS3DRenderer.js';
import gsap from 'gsap';
import {regions,type RegionId} from '../lib/data';
import {Portrait} from './Portrait';
import {useReducedMotion} from '../hooks/useReducedMotion';

/** Three.js CSS3DRenderer keeps real, accessible buttons inside a perspective scene.
 * No WebGL requirement; the Three camera and GSAP control the 3D transforms. */
export default function RegionScene({selected,onSelect}:{selected:RegionId;onSelect:(id:RegionId)=>void}){
 const host=useRef<HTMLDivElement>(null),objects=useRef<CSS3DObject[]>([]),render=useRef<()=>void>(()=>{});
 const [elements,setElements]=useState<HTMLElement[]>([]);const reduced=useReducedMotion();
 const swipe=useRef<{x:number;y:number;id:number}|null>(null),suppress=useRef(false);
 useLayoutEffect(()=>{
  const container=host.current!,scene=new Scene(),camera=new PerspectiveCamera(40,1,1,3000),renderer=new CSS3DRenderer();
  renderer.domElement.className='three-renderer';container.append(renderer.domElement);
  const nodes=regions.map(()=>document.createElement('div'));
  objects.current=nodes.map(el=>{el.style.width='240px';el.style.height='300px';const object=new CSS3DObject(el);scene.add(object);return object;});
  setElements(nodes);const paint=()=>renderer.render(scene,camera);render.current=paint;
  const resize=()=>{const w=container.clientWidth,h=container.clientHeight;if(!w||!h)return;renderer.setSize(w,h);camera.aspect=w/h;camera.position.z=Math.max(170/Math.tan(Math.PI/9),240/(camera.aspect*Math.tan(Math.PI/9)));camera.updateProjectionMatrix();paint();};
  const observer=new ResizeObserver(resize);observer.observe(container);resize();
  return()=>{observer.disconnect();objects.current.forEach(o=>{gsap.killTweensOf([o.position,o.rotation,o.scale]);scene.remove(o);});objects.current=[];renderer.domElement.remove();render.current=()=>{};};
 },[]);
 useLayoutEffect(()=>{
  const index=regions.findIndex(r=>r.id===selected),duration=reduced?0:.48;
  const tweens:gsap.core.Tween[]=[];
  objects.current.forEach((object,i)=>{const offset=(i-index+3)%3,side=offset===0?0:offset===1?1:-1;
   object.element.style.zIndex=side===0?'3':'1';
   tweens.push(gsap.to(object.position,{x:side*230,y:0,z:side===0?0:-90,duration,ease:'power3.out',overwrite:true,onUpdate:()=>render.current()}));
   tweens.push(gsap.to(object.rotation,{y:reduced?0:-side*.32,duration,ease:'power3.out',overwrite:true}));
   tweens.push(gsap.to(object.scale,{x:side===0?1:.88,y:side===0?1:.88,z:1,duration,overwrite:true}));
  });render.current();return()=>tweens.forEach(t=>t.kill());
 },[selected,reduced,elements]);
 function shift(delta:number){onSelect(regions[(regions.findIndex(r=>r.id===selected)+delta+3)%3].id);}
 return <div ref={host} className="three-stage" data-testid="three-stage" role="group" aria-label="Bộ sưu tập trang phục 3D"
  onKeyDown={e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();shift(e.key==='ArrowRight'?1:-1);}if(e.key==='Home'){e.preventDefault();onSelect('bac');}if(e.key==='End'){e.preventDefault();onSelect('nam');}}}
  onPointerDown={e=>{if(e.button===0){suppress.current=false;swipe.current={id:e.pointerId,x:e.clientX,y:e.clientY};}}}
  onPointerUp={e=>{const p=swipe.current;swipe.current=null;if(!p||p.id!==e.pointerId)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.2){suppress.current=true;shift(dx<0?1:-1);}}}
  onPointerCancel={()=>{swipe.current=null;}} onPointerLeave={()=>{swipe.current=null;}}
  onClickCapture={e=>{if(suppress.current){e.stopPropagation();suppress.current=false;}}}>
  {elements.map((el,i)=>createPortal(<button className="three-card" aria-label={`Chọn ${regions[i].name}`} aria-pressed={selected===regions[i].id} data-region={regions[i].id} onClick={()=>onSelect(regions[i].id)}><Portrait id={regions[i].id}/><span className="slide-check">✓</span></button>,el,regions[i].id))}
 </div>;
}
