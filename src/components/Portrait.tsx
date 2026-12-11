import {useId} from 'react';
import {getRegion,type RegionId} from '../lib/data';
export function Portrait({id}:{id:RegionId}){const r=getRegion(id),clip=useId().replace(/:/g,''),[x,y,w,h]=r.crop;return <svg className="full-portrait" viewBox={r.crop.join(' ')} preserveAspectRatio="xMidYMid meet" role="img" aria-label={`Toàn bộ mẫu trang phục ${r.name}`}><defs><clipPath id={clip}><rect x={x} y={y} width={w} height={h}/></clipPath></defs><image href={`/assets/${id}.png`} width={r.size[0]} height={r.size[1]} clipPath={`url(#${clip})`}/></svg>;}
