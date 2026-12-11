import {useLayoutEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {Scene,PerspectiveCamera} from 'three';
import {CSS3DRenderer,CSS3DObject} from 'three/examples/jsm/renderers/CSS3DRenderer.js';
import gsap from 'gsap';
import {regions,type Gender,type RegionId} from '../lib/data';
import { getDemoResult } from '../lib/demo-result';
import {Portrait} from './Portrait';

function sideOf(cardIndex: number, selectedIndex: number) {
 const offset = (cardIndex - selectedIndex + regions.length) % regions.length;
 return offset === 2 ? -1 : offset;
}

/** Three.js CSS3DRenderer keeps real, accessible buttons inside a perspective scene.
 * No WebGL requirement; the Three camera and GSAP control the 3D transforms. */
export default function RegionScene({selected,gender,onSelect}:{selected:RegionId;gender:Gender;onSelect:(id:RegionId)=>void}){
 const host=useRef<HTMLDivElement>(null),objects=useRef<CSS3DObject[]>([]),render=useRef<()=>void>(()=>{});
 const [elements,setElements]=useState<HTMLElement[]>([]);
 const previousIndex=useRef<number | null>(null);
 const swipe=useRef<{x:number;y:number;id:number}|null>(null),suppress=useRef(false);
 useLayoutEffect(()=>{
  const container=host.current!,scene=new Scene(),camera=new PerspectiveCamera(40,1,1,3000),renderer=new CSS3DRenderer();
  renderer.domElement.className='three-renderer';container.append(renderer.domElement);
  const nodes=regions.map(()=>document.createElement('div'));
  objects.current=nodes.map(el=>{el.style.width='240px';el.style.height='300px';const object=new CSS3DObject(el);scene.add(object);return object;});
  setElements(nodes);const paint=()=>renderer.render(scene,camera);render.current=paint;
  const resize=()=>{const w=container.clientWidth,h=container.clientHeight;if(!w||!h)return;renderer.setSize(w,h);camera.aspect=w/h;camera.position.z=Math.max(170/Math.tan(Math.PI/9),240/(camera.aspect*Math.tan(Math.PI/9)));camera.updateProjectionMatrix();paint();};
  const observer=new ResizeObserver(resize);observer.observe(container);resize();
  return()=>{observer.disconnect();objects.current.forEach(o=>scene.remove(o));objects.current=[];previousIndex.current=null;renderer.domElement.remove();render.current=()=>{};};
 },[]);
 useLayoutEffect(() => {
  if (!elements.length || elements[0] !== objects.current[0]?.element) return;
  const index = regions.findIndex(region => region.id === selected);
  const from = previousIndex.current;
  previousIndex.current = index;
  const slide = from === null ? null : gsap.timeline({
   defaults: { duration: 0.54, ease: 'power2.inOut' },
   onUpdate: () => render.current(),
  });

  objects.current.forEach((object, cardIndex) => {
   const side = sideOf(cardIndex, index);
   const position = { x: side * 230, y: 0, z: side ? -90 : 0 };
   const rotation = { y: -side * 0.32 };
   const scale = side ? 0.88 : 1;
   object.element.style.zIndex = side ? '1' : '3';

   if (!slide || from === null) {
    object.position.set(position.x, position.y, position.z);
    object.rotation.y = rotation.y;
    object.scale.set(scale, scale, 1);
    return;
   }

   const fromSide = sideOf(cardIndex, from);
   const wrapsBehind = fromSide !== 0 && side === -fromSide;
   if (wrapsBehind) {
    // Swap sides while the rear card is hidden, then slide it in behind the center card.
    slide.to(object.element, { opacity: 0, duration: 0.18, ease: 'power1.in' }, 0);
    slide.to(object.position, { x: fromSide * 280, z: -180, duration: 0.18 }, 0);
    slide.set(object.position, { x: side * 288, z: -180 }, 0.24);
    slide.set(object.rotation, rotation, 0.24);
    slide.to(object.position, { ...position, duration: 0.3, ease: 'power2.out' }, 0.24);
    slide.to(object.element, { opacity: 1, duration: 0.3, ease: 'power2.out' }, 0.24);
   } else {
    slide.to(object.position, position, 0);
    slide.to(object.rotation, rotation, 0);
    slide.to(object.element, { opacity: 1, duration: 0.22 }, 0);
   }
   slide.to(object.scale, { x: scale, y: scale }, 0);
  });
  render.current();
  return () => { slide?.kill(); };
 }, [selected, elements]);
 function shift(delta:number){onSelect(regions[(regions.findIndex(r=>r.id===selected)+delta+3)%3].id);}
 return <div ref={host} className="three-stage" data-testid="three-stage" role="group" aria-label="Bộ sưu tập trang phục 3D"
  onKeyDown={e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();shift(e.key==='ArrowRight'?1:-1);}if(e.key==='Home'){e.preventDefault();onSelect('bac');}if(e.key==='End'){e.preventDefault();onSelect('nam');}}}
  onPointerDown={e=>{if(e.button===0){suppress.current=false;swipe.current={id:e.pointerId,x:e.clientX,y:e.clientY};}}}
  onPointerUp={e=>{const p=swipe.current;swipe.current=null;if(!p||p.id!==e.pointerId)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.2){suppress.current=true;shift(dx<0?1:-1);}}}
  onPointerCancel={()=>{swipe.current=null;}} onPointerLeave={()=>{swipe.current=null;}}
  onClickCapture={e=>{if(suppress.current){e.stopPropagation();suppress.current=false;}}}>
  {elements.map((el,i)=>createPortal(<button className="three-card" aria-label={`Chọn ${regions[i].name}`} aria-pressed={selected===regions[i].id} data-region={regions[i].id} onClick={()=>onSelect(regions[i].id)}>{gender === 'Nam'
    ? <img src={getDemoResult(regions[i].id, gender).image} alt="" />
    : <Portrait id={regions[i].id} />}<span className="slide-check">✓</span></button>,el,regions[i].id))}
 </div>;
}
