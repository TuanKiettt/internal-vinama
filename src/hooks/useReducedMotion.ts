import { useSyncExternalStore } from 'react';
const query=()=>window.matchMedia('(prefers-reduced-motion: reduce)');
const subscribe=(cb:()=>void)=>{const m=query();m.addEventListener('change',cb);return()=>m.removeEventListener('change',cb);};
export function useReducedMotion(){return useSyncExternalStore(subscribe,()=>query().matches,()=>true);}
