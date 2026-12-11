import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import gsap from 'gsap';
import Welcome from './components/Welcome';
import GenderPage from './components/GenderPage';
import { FlowTop } from './components/FlowTop';
import { getRegion, type Gender, type RegionId, type Step } from './lib/data';
import { generatePortrait, login, LoginRequired, restoreSession, type Generation } from './lib/inwonder';
import { useBlobUrl } from './hooks/useBlobUrl';
import { useReducedMotion } from './hooks/useReducedMotion';
const RegionPage = lazy(() => import('./components/RegionPage'));
const CapturePage = lazy(() => import('./components/CapturePage'));

export default function App() {
    const [step, setStep] = useState<Step>('login')
    const [gender, setGender] = useState<Gender | null>(null)
    const [region, setRegion] = useState<RegionId>('bac')
    const [photo, setPhoto] = useState<Blob | null>(null)
    const [resultImage, setResultImage] = useState<Blob | null>(null)
    const [error, setError] = useState('')
    const [attempt, setAttempt] = useState(0);

    const [checkingSession, setCheckingSession] = useState(true);
    const afterLogin = useRef<'welcome' | 'loading'>('welcome');
    const [loggingIn, setLoggingIn] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const generation = useRef<{ photo: Blob; gender: Gender; region: RegionId; job: Generation } | null>(null);
    const loginRequest = useRef<AbortController | null>(null);

    const main = useRef<HTMLElement>(null)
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
        const controller = new AbortController();
        void restoreSession().then(() => {
            if (!controller.signal.aborted) setStep('welcome');
        }).catch(error => {
            if (!controller.signal.aborted && !(error instanceof LoginRequired)) {
                setError('Không thể khôi phục phiên InCloud. Vui lòng đăng nhập lại.');
            }
        }).finally(() => {
            if (!controller.signal.aborted) setCheckingSession(false);
        });
        return () => {
            controller.abort();
            loginRequest.current?.abort();
        };
    }, []);

    useEffect(() => {
        if (step !== 'loading' || !photo || !gender)
            return;
        const controller = new AbortController();
        setError('');
        const previous = generation.current;
        if (!previous || previous.photo !== photo || previous.gender !== gender || previous.region !== region) {
            generation.current = { photo, gender, region, job: {} };
        }
        void generatePortrait(photo, gender, region, generation.current!.job, controller.signal).then(blob => {
            if (!controller.signal.aborted) {
                setResultImage(blob);
                setStep('result');
            }
        }).catch(e => {
            if (!controller.signal.aborted) {
                if (e instanceof LoginRequired) {
                    afterLogin.current = 'loading';
                    setStep('login');
                }
                setError(e instanceof Error ? e.message : 'Không tạo được ảnh.');
            }
        });
        return () => controller.abort();
    }, [step, photo, gender, region, attempt]);

    async function submitLogin(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (checkingSession || loggingIn) return;
        setError('');
        const form = event.currentTarget;
        const fields = new FormData(form);
        const controller = new AbortController();
        loginRequest.current = controller;
        setLoggingIn(true);
        try {
            await login(String(fields.get('email')), String(fields.get('password')), controller.signal);
            if (!controller.signal.aborted) {
                setStep(afterLogin.current);
                afterLogin.current = 'welcome';
            }
        } catch (error) {
            if (!controller.signal.aborted) {
                setError(error instanceof Error ? error.message : 'Không thể đăng nhập InCloud.');
            }
        } finally {
            const password = form.elements.namedItem('password');
            if (password instanceof HTMLInputElement) password.value = '';
            setShowPassword(false);
            setLoggingIn(false);
        }
    }

    const reset = () => {
        generation.current = null;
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
                </div>
            </header>
            <main ref={main} tabIndex={-1} className={step === 'login' ? 'login-main' : undefined}>
                <Suspense fallback={
                    <div className="grid h-full place-items-center text-gold"
                        role="status">
                        Đang mở trải nghiệm…
                    </div>
                }>
                    {step === 'login' && (
                        <section className="login-screen" aria-labelledby="login-title">
                            <div className="login-panel">
                                <h1 id="login-title">Đăng nhập <em>InCloud</em></h1>
                                <p className="login-intro">Dùng tài khoản kiosk để mở photobooth.</p>
                                {checkingSession ? (
                                    <p className="login-status" role="status">Đang kiểm tra phiên kiosk…</p>
                                ) : (
                                    <form className="login-form" onSubmit={submitLogin}>
                                        <div className="login-field">
                                            <label htmlFor="kiosk-email">Email kiosk</label>
                                            <input id="kiosk-email" name="email" type="email" autoComplete="username" autoCapitalize="none" spellCheck={false} required />
                                        </div>
                                        <div className="login-field">
                                            <label htmlFor="kiosk-password">Mật khẩu</label>
                                            <div className="login-password">
                                                <input id="kiosk-password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" required />
                                                <button type="button" className="login-password-toggle" aria-controls="kiosk-password" onClick={() => setShowPassword(visible => !visible)}>
                                                    {showPassword ? 'Ẩn' : 'Hiện'} mật khẩu
                                                </button>
                                            </div>
                                        </div>
                                        {error && <p className="login-error" role="alert">{error}</p>}
                                        <button className="primary login-submit" disabled={loggingIn}>
                                            {loggingIn ? 'Đang đăng nhập…' : 'Đăng nhập InCloud'}
                                        </button>
                                    </form>
                                )}
                            </div>
                        </section>
                    )}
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
                                <p>InWonder đang xử lý ảnh theo phong cách bạn đã chọn.</p>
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
                                    <p className="demo-label">ẢNH KỶ NIỆM TẠO BẰNG AI</p>
                                    <div className="result-actions">
                                        <a className="primary" href={resultUrl} download={`van-xuan-${region}.${resultImage?.type.split("/")[1]?.replace("jpeg", "jpg") || "jpg"}`}>
                                            Lưu ảnh kết quả
                                        </a>
                                        <button
                                            className="secondary"
                                            onClick={reset}
                                        >
                                            Trải nghiệm lại
                                        </button>
                                    </div>
                                    <p className="status">Ảnh được tạo bởi InWonder.</p>
                                </div>
                            </div>
                        </section>
                    }
                </Suspense>
            </main>
        </>
    )
}
