import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import Welcome from './components/Welcome';
import GenderPage from './components/GenderPage';
import { FlowTop } from './components/FlowTop';
import { getRegion, type Gender, type Photo, type RegionId, type Step } from './lib/data';
import { useBlobUrl } from './hooks/useBlobUrl';
import { useReducedMotion } from './hooks/useReducedMotion';
const RegionPage = lazy(() => import('./components/RegionPage'));
const CapturePage = lazy(() => import('./components/CapturePage'));

export default function App() {
    const [step, setStep] = useState<Step>('welcome')
    const [gender, setGender] = useState<Gender | null>(null)
    const [region, setRegion] = useState<RegionId>('bac')
    const [photo, setPhoto] = useState<Photo | null>(null)
    const [movie, setMovie] = useState<Blob | null>(null)
    const [progress, setProgress] = useState(0)
    const [error, setError] = useState('')
    const [attempt, setAttempt] = useState(0);

    const main = useRef<HTMLElement>(null)
    const help = useRef<HTMLDialogElement>(null)
    const reduced = useReducedMotion()
    const movieUrl = useBlobUrl(movie)

    useLayoutEffect(() => {
        main.current?.focus({ preventScroll: true });
        const ctx = gsap.context(() => {
            if (!reduced)
                gsap.fromTo(main.current, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: .3, ease: 'power2.out' });
        });
        return () => ctx.revert();
    }, [step, reduced]);
    
    useEffect(() => {
        if (step !== 'loading' || !photo)
            return;
        const controller = new AbortController();
        setProgress(0);
        setError('');
        void import('./lib/video').then(({ createPreview }) =>
            createPreview(photo.cropped, region, controller.signal, setProgress)).then(blob => {
                if (!controller.signal.aborted) {
                    setMovie(blob);
                    setStep('result');
                }
            }).catch(e => {
                if (!controller.signal.aborted)
                    setError(e instanceof Error ? e.message : 'Không tạo được video.');
            });
        return () => controller.abort();
    }, [step, photo, region, attempt]);

    const reset = () => {
        setStep('welcome');
        setPhoto(null);
        setMovie(null);
        setGender(null);
        setRegion('bac');
    };
    return (

        <>
            <div className="ambient" />
            <header>
                <div className="brand">
                    <img src="/logo.png" alt="Vạn Xuân Awards" className="brand-logo" />
                </div>
                <div className="header-right">
                    <span className="edition">
                        Vạn Xuân Awards · Photobooth
                    </span>
                    <button
                        className="help"
                        aria-label="Hướng dẫn trải nghiệm"
                        onClick={() => help.current?.showModal()}>
                        ?
                    </button>
                </div>
            </header>
            <main ref={main} tabIndex={-1}>
                <Suspense fallback={
                    <div className="grid h-full place-items-center text-gold"
                        role="status">
                        Đang mở trải nghiệm…
                    </div>
                }>
                    {step === 'welcome'
                        && <Welcome onStart={() => setStep('gender')} />}
                    {step === 'gender'
                        && <GenderPage
                            value={gender}
                            onChange={setGender}
                            onNext={() => setStep('region')}
                            onBack={() => setStep('welcome')} />}
                    {step === 'region'
                        && <RegionPage
                            selected={region}
                            gender={gender ?? 'Nữ'}
                            onSelect={setRegion}
                            onNext={() => setStep('capture')}
                            onBack={() => setStep('gender')} />}
                    {step === 'capture'
                        && <CapturePage photo={photo}
                            onPhoto={p => { setPhoto(p); setMovie(null); }}
                            onNext={() => setStep('loading')}
                            onBack={() => setStep('region')} />}
                    {step === 'loading'
                        && <section className="flow">
                            <FlowTop
                                active={4}
                                onBack={() => setStep('capture')} />
                            <div className="loading">
                                <div className="loading-orb">
                                    ✦
                                </div>
                                <h1>Đang kết nối <em>những khoảnh khắc.</em>
                                </h1>
                                <p>Đang dựng video trải nghiệm trên thiết bị của bạn.</p>
                                <div className="progress"
                                    role="progressbar"
                                    aria-label="Tiến độ dựng video"
                                    aria-valuenow={progress}
                                    aria-valuemin={0}
                                    aria-valuemax={100}>
                                    <div style={{ width: `${progress}%` }} />
                                </div>
                                <p className="tabular-nums"
                                    role="status">
                                    {error || `${progress}% · Vui lòng giữ cửa sổ này mở`}
                                </p>
                                {error &&
                                    <button className="secondary mt-4"
                                        onClick={() => setAttempt(x => x + 1)}>
                                        Thử lại
                                    </button>
                                }
                            </div>
                        </section>
                    }
                    {step === 'result'
                        && <section className="flow">
                            <FlowTop
                                active={4}
                                onBack={() => setStep('capture')} />
                            <div className="result">
                                <div className="video-frame">
                                    <video src={movieUrl} controls playsInline preload="metadata" aria-label="Video trải nghiệm của bạn" />
                                </div>
                                <div>
                                    <div className="eyebrow">
                                        Dấu ấn dành riêng cho bạn
                                    </div>
                                    <h1>Một khoảnh khắc.<br /><em>Ngàn bản sắc.</em></h1>
                                    <p className="intro">Mang theo một chút vẻ đẹp {getRegion(region).name.toLowerCase()} từ Vạn Xuân Awards.</p>
                                    <div className="tags">
                                        <span>{gender}</span>
                                        <span>{getRegion(region).name}</span>
                                    </div>
                                    <p className="demo-label">VIDEO TRẢI NGHIỆM · CHƯA GHÉP GƯƠNG MẶT AI</p>
                                    <div className="result-actions">
                                        <a className="primary" href={movieUrl} download={`van-xuan-${region}.${movie?.type.includes('mp4') ? 'mp4' : 'webm'}`}>
                                            Tải video
                                        </a>
                                        <button
                                            className="secondary"
                                            onClick={reset}
                                        >
                                            Trải nghiệm lại
                                        </button>
                                    </div>
                                    <p className="status">Ảnh và video được xử lý tại thiết bị, không gửi lên máy chủ.</p>
                                </div>
                            </div>
                        </section>
                    }
                </Suspense></main><footer><span>VẠN XUÂN Awards</span><span>Ba miền di sản. Một dấu ấn bạn.</span><button onClick={() => help.current?.showModal()}>Thông tin trải nghiệm</button></footer><dialog ref={help}><h2>Trải nghiệm Vạn Xuân</h2><p>Chọn phong cách → vùng miền → chụp hoặc tải ảnh → căn chỉnh khung 3:4 → xem video.</p><p>Bản mẫu hiện dựng video từ ảnh đã crop và tư liệu vùng miền, chưa kết nối dịch vụ AI. Ảnh không được tải lên máy chủ. Camera cần HTTPS hoặc localhost.</p><button className="primary" onClick={() => help.current?.close()}>Đã hiểu</button></dialog>
        </>
    )
}
