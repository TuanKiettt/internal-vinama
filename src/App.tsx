import { lazy, Suspense, startTransition, useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import gsap from 'gsap';
import Welcome from './components/Welcome';
import GenderPage from './components/GenderPage';
import { FlowTop } from './components/FlowTop';
import { getRegion, type Gender, type RegionId, type Step } from './lib/data';
import { generatePortrait, login, LoginRequired, restoreSession, type Generation } from './lib/inwonder';
import { useBlobUrl } from './hooks/useBlobUrl';
import ResultPage from './components/ResultPage';
import { getDemoResult } from './lib/demo-result';
const RegionPage = lazy(() => import('./components/RegionPage'));
const CapturePage = lazy(() => import('./components/CapturePage'));

// The public demo uses local media and skips the InCloud kiosk login.
const liveGeneration = import.meta.env.VITE_ENABLE_AI_GENERATION !== 'false';
const stepOrder: Step[] = ['login', 'welcome', 'gender', 'region', 'capture', 'loading', 'result'];

export default function App() {
    const [step, setStep] = useState<Step>(liveGeneration ? 'login' : 'welcome')
    const [gender, setGender] = useState<Gender | null>(null)
    const [region, setRegion] = useState<RegionId>('bac')
    const [photo, setPhoto] = useState<Blob | null>(null)
    const [resultImage, setResultImage] = useState<Blob | null>(null)
    const [error, setError] = useState('')
    const [attempt, setAttempt] = useState(0);

    const [checkingSession, setCheckingSession] = useState(liveGeneration);
    const afterLogin = useRef<'welcome' | 'loading'>('welcome');
    const [loggingIn, setLoggingIn] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const generation = useRef<{ photo: Blob; gender: Gender; region: RegionId; job: Generation } | null>(null);
    const loginRequest = useRef<AbortController | null>(null);

    const main = useRef<HTMLElement>(null);
    const previousStep = useRef(step);
    const pageMotion = useRef<gsap.Context | undefined>(undefined);
    const activeTransition = useRef<ViewTransition | undefined>(undefined);
    const commitPage = useRef<(() => void) | undefined>(undefined);
    const navigation = useRef(0);
    const resultUrl = useBlobUrl(resultImage);
    const demo = !liveGeneration && gender ? getDemoResult(region, gender) : null;

    const playEntrance = useCallback((direction: number) => {
        const surface = main.current;
        if (!surface) return;
        pageMotion.current?.revert();
        pageMotion.current = gsap.context(() => {
            gsap.fromTo(surface, {
                xPercent: 10 * direction,
                rotationY: -18 * direction,
                z: -64,
                opacity: 0.2,
                transformPerspective: 1400,
                transformOrigin: '50% 42%',
            }, {
                xPercent: 0,
                rotationY: 0,
                z: 0,
                opacity: 1,
                duration: 0.48,
                ease: 'power3.out',
                clearProps: 'transform,transformOrigin,opacity',
            });
        });
    }, []);

    const navigate = useCallback((next: Step, update?: () => void) => {
        if (previousStep.current === next) return;

        const request = ++navigation.current;
        pageMotion.current?.revert();
        activeTransition.current?.skipTransition();
        commitPage.current?.();
        commitPage.current = undefined;

        if (!document.startViewTransition) {
            activeTransition.current = undefined;
            delete document.documentElement.dataset.pageDirection;
            update?.();
            setStep(next);
            return;
        }

        const root = document.documentElement;
        const direction = stepOrder.indexOf(next) > stepOrder.indexOf(previousStep.current) ? 1 : -1;
        root.dataset.pageDirection = direction > 0 ? 'forward' : 'backward';
        const transition = document.startViewTransition(() => {
            if (request !== navigation.current) return;
            return new Promise<void>(resolve => {
                commitPage.current = resolve;
                startTransition(() => {
                    update?.();
                    setStep(next);
                });
            });
        });
        activeTransition.current = transition;
        const clear = () => {
            if (transition === activeTransition.current) {
                activeTransition.current = undefined;
                delete root.dataset.pageDirection;
            }
        };
        void transition.ready.catch(() => {
            if (request !== navigation.current) return;
            clear();
            // A browser can skip the snapshot even when the API is available.
            if (previousStep.current === next) playEntrance(direction);
        });
        void transition.finished.then(clear, clear);
    }, [playEntrance]);

    useLayoutEffect(() => {
        const surface = main.current;
        const from = previousStep.current;
        previousStep.current = step;
        if (!surface || from === step) return;

        surface.scrollTop = 0;
        surface.focus({ preventScroll: true });
        commitPage.current?.();
        commitPage.current = undefined;
        if (activeTransition.current) return;

        const direction = stepOrder.indexOf(step) > stepOrder.indexOf(from) ? 1 : -1;
        playEntrance(direction);
        return () => pageMotion.current?.revert();
    }, [step, playEntrance]);

    useEffect(() => {
        const controller = new AbortController();
        if (liveGeneration) void restoreSession().then(() => {
            if (!controller.signal.aborted) navigate('welcome');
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
            pageMotion.current?.revert();
        };
    }, [navigate]);

    useEffect(() => {
        if (!liveGeneration || step !== 'loading' || !photo || !gender)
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
                navigate('result');
            }
        }).catch(e => {
            if (!controller.signal.aborted) {
                if (e instanceof LoginRequired) {
                    afterLogin.current = 'loading';
                    navigate('login');
                }
                setError(e instanceof Error ? e.message : 'Không tạo được ảnh.');
            }
        });
        return () => controller.abort();
    }, [step, photo, gender, region, attempt, navigate]);

    async function submitLogin(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!liveGeneration || checkingSession || loggingIn) return;
        setError('');
        const form = event.currentTarget;
        const fields = new FormData(form);
        const controller = new AbortController();
        loginRequest.current = controller;
        setLoggingIn(true);
        try {
            await login(String(fields.get('email')), String(fields.get('password')), controller.signal);
            if (!controller.signal.aborted) {
                navigate(afterLogin.current);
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
        navigate('welcome', () => {
            generation.current = null;
            setPhoto(null);
            setResultImage(null);
            setGender(null);
            setRegion('bac');
        });
    };
    return (

        <>
            <div className="ambient" />
            <header>
                <div className="brand">
                    <img src="/logo.png" alt="Vạn Xuân Awards" className="brand-logo" />
                    <img src="/adv_digital_logo.png" alt="ADV Digital" className="brand-logo brand-logo-adv" />
                </div>
                <div className="header-right">
                    <span className="edition">
                        Vạn Xuân Awards · Photobooth
                    </span>
                </div>
            </header>
            <main ref={main} tabIndex={-1} className={step === 'login' ? 'login-main' : step === 'result' ? 'result-main' : undefined}>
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
                        && <Welcome onStart={() => navigate('gender')} />}
                    {step === 'gender'
                        && <GenderPage
                            value={gender}
                            onChange={setGender}
                            onNext={() => navigate('region')}
                            onBack={() => navigate('welcome')} />}
                    {step === 'region'
                        && <RegionPage
                            selected={region}
                            gender={gender ?? 'Nữ'}
                            onSelect={setRegion}
                            onNext={() => navigate('capture')}
                            onBack={() => navigate('gender')} />}
                    {step === 'capture'
                        && <CapturePage photo={photo}
                            onPhoto={p => { setPhoto(p); setResultImage(null); }}
                            onNext={() => navigate(liveGeneration ? 'loading' : 'result')}
                            onBack={() => navigate('region')} />}
                    {step === 'loading'
                        && <section className="flow">
                            <FlowTop
                                active={4}
                                onBack={() => navigate('capture')} />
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
                    {step === 'result' && gender && (demo || resultUrl) && (
                        <ResultPage
                            region={region}
                            image={demo?.image ?? resultUrl!}
                            video={demo?.video}
                            isDemo={!!demo}
                            portraitLabel={`Ảnh ${gender.toLowerCase()} ${getRegion(region).name.toLowerCase()}`}
                            onBack={() => navigate('capture')}
                            onReplay={reset}
                        />
                    )}
                </Suspense>
            </main>
        </>
    )
}
