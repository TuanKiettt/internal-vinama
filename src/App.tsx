import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import Welcome from './components/Welcome';
import GenderPage from './components/GenderPage';
import { FlowTop } from './components/FlowTop';
import { getRegion, type Gender, type RegionId, type Step } from './lib/data';
import { useBlobUrl } from './hooks/useBlobUrl';
import { useReducedMotion } from './hooks/useReducedMotion';
const RegionPage = lazy(() => import('./components/RegionPage'));
const CapturePage = lazy(() => import('./components/CapturePage'));

export default function App() {
    const [step, setStep] = useState<Step>('welcome')
    const [gender, setGender] = useState<Gender | null>(null)
    const [region, setRegion] = useState<RegionId>('bac')
    const [photo, setPhoto] = useState<Blob | null>(null)
    const [resultImage, setResultImage] = useState<Blob | null>(null)
    const [error, setError] = useState('')
    const [attempt, setAttempt] = useState(0);

    const main = useRef<HTMLElement>(null)
    const help = useRef<HTMLDialogElement>(null)
    const reduced = useReducedMotion()
    const resultUrl = useBlobUrl(resultImage)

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
        setError('');
        void import('./lib/photo').then(({ createPhotoResult }) =>
            createPhotoResult(photo, region, controller.signal)).then(blob => {
                if (!controller.signal.aborted) {
                    setResultImage(blob);
                    setStep('result');
                }
            }).catch(e => {
                if (!controller.signal.aborted)
                    setError(e instanceof Error ? e.message : 'Không tạo được ảnh.');
            });
        return () => controller.abort();
    }, [step, photo, region, attempt]);

    const reset = () => {
        setStep('welcome');
        setPhoto(null);
        setResultImage(null);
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
                            onPhoto={p => { setPhoto(p); setResultImage(null); }}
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
                                <p>Đang tạo ảnh kỷ niệm trên thiết bị của bạn.</p>
                                <p role="status">{error || 'Vui lòng chờ trong giây lát…'}</p>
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
                                <div className="result-image-frame">
                                    <img src={resultUrl} alt="Ảnh kỷ niệm Vạn Xuân của bạn" />
                                </div>
                                <div className="result-copy">
                                    <div className="eyebrow">
                                        Dấu ấn dành riêng cho bạn
                                    </div>
                                    <h1>Một khoảnh khắc.<br /><em>Ngàn bản sắc.</em></h1>
                                    <p className="intro">Mang theo một chút vẻ đẹp {getRegion(region).name.toLowerCase()} từ Vạn Xuân Awards.</p>
                                    <div className="tags">
                                        <span>{gender}</span>
                                        <span>{getRegion(region).name}</span>
                                    </div>
                                    <p className="demo-label">ẢNH KỶ NIỆM · KHUNG VẠN XUÂN</p>
                                    <div className="result-actions">
                                        <a className="primary" href={resultUrl} download={`van-xuan-${region}.png`}>
                                            Lưu ảnh kết quả
                                        </a>
                                        <button
                                            className="secondary"
                                            onClick={reset}
                                        >
                                            Trải nghiệm lại
                                        </button>
                                    </div>
                                    <p className="status">Ảnh được xử lý tại thiết bị, không gửi lên máy chủ.</p>
                                </div>
                            </div>
                        </section>
                    }
                </Suspense></main><footer><span>VẠN XUÂN Awards</span><span>Ba miền di sản. Một dấu ấn bạn.</span><button onClick={() => help.current?.showModal()}>Thông tin trải nghiệm</button></footer><dialog ref={help}><h2>Trải nghiệm Vạn Xuân</h2><p>Chọn phong cách → vùng miền → chụp ảnh → xác nhận → nhận ảnh kỷ niệm.</p><p>Ảnh kết quả giữ nguyên chân dung vừa chụp và thêm khung sự kiện, chưa ghép gương mặt AI. Ảnh không được tải lên máy chủ. Camera cần HTTPS hoặc localhost.</p><button className="primary" onClick={() => help.current?.close()}>Đã hiểu</button></dialog>
        </>
    )
}
