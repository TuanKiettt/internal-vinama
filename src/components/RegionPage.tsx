import { lazy, Suspense } from 'react';
import { regions, getRegion, type RegionId, type Gender } from '../lib/data';
import { FlowTop } from './FlowTop';
const RegionScene = lazy(() => import('./RegionScene'));
export default function RegionPage({ selected, gender, onSelect, onNext, onBack }: { selected: RegionId; gender: Gender; onSelect: (id: RegionId) => void; onNext: () => void; onBack: () => void }) {
    const r = getRegion(selected);
    return <section className="flow region-flow carousel-flow"><FlowTop active={2} onBack={onBack} /><div className="center-heading"><div className="eyebrow">Ba miền di sản</div><h1>Bạn muốn đến <em>miền nào?</em></h1></div><div className="region-carousel"><Suspense fallback={<div className="three-stage grid place-items-center text-gold" role="status">Đang mở bộ sưu tập…</div>}><RegionScene selected={selected} gender={gender} onSelect={onSelect} /></Suspense><div className="carousel-caption" aria-live="polite" aria-atomic="true"><span>{r.title}</span><h2>{r.name}</h2><p>{r.detail}</p></div><div className="carousel-navigation"><div className="region-tabs" role="group" aria-label="Chọn nhanh vùng miền">{regions.map(r => <button key={r.id} data-region-tab={r.id} aria-pressed={selected === r.id} onClick={() => onSelect(r.id)}>{r.name.replace('Miền ', '')}</button>)}</div></div></div><div className="flow-action"><button id="region-next" className="primary" onClick={onNext}>Tiếp tục đến chụp ảnh</button></div></section>;
}
