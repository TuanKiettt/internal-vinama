import type { Gender, RegionId } from './data';
import prompts from './prompts.json';

const apiRegions = { bac: 'Bac', trung: 'Trung', nam: 'Nam' } satisfies Record<RegionId, string>;

const authUrl = (import.meta.env.VITE_INCLOUD_AUTH_URL || 'https://app.incloud.vn').replace(/\/+$/, '');
const apiUrl = (import.meta.env.VITE_API_URL1 || '').replace(/\/+$/, '');
const apiKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

const kioskDomain = import.meta.env.VITE_KIOSK_DOMAIN || location.hostname;
const sessionKey = `van-xuan-incloud-session:${kioskDomain}`;
type Session = { access_token: string; refresh_token: string; expiresAt: number };
type TokenResponse = Omit<Session, 'expiresAt'> & { expires_in: number };

export class LoginRequired extends Error {
  constructor() {
    super('Vui lòng đăng nhập InCloud để tạo ảnh.');
  }
}

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function readJson<T>(response: Response): Promise<T> {
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(response.status, body?.message || body?.error || `InWonder trả về lỗi HTTP ${response.status}.`);
  }
  if (!body) throw new Error('InWonder trả về dữ liệu không hợp lệ.');
  return body as T;
}

async function authenticate(route: 'login' | 'refresh', body: object, signal?: AbortSignal) {
  const timeout = AbortSignal.timeout(30_000);
  const response = await fetch(`${authUrl}/auth/device/${route}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });
  const token = await readJson<TokenResponse>(response);
  if (!token.access_token || !token.refresh_token || !(token.expires_in > 0)) {
    throw new Error('Phiên InCloud không hợp lệ.');
  }
  const session: Session = {
    access_token: token.access_token,
    refresh_token: token.refresh_token,
    expiresAt: Date.now() + token.expires_in * 1000,
  };
  localStorage.setItem(sessionKey, JSON.stringify(session));
  return session;
}

export async function login(email: string, password: string, signal: AbortSignal) {
  await authenticate('login', {
    email,
    password,
    kiosk_domain: kioskDomain,
  }, signal);
}

let refresh: Promise<Session> | undefined;

async function getSession(rejectedToken?: string): Promise<Session> {
  let session: Session | null;
  try {
    session = JSON.parse(localStorage.getItem(sessionKey) || 'null');
  } catch {
    localStorage.removeItem(sessionKey);
    throw new LoginRequired();
  }
  if (!session?.refresh_token) throw new LoginRequired();
  if (session.access_token !== rejectedToken && session.expiresAt > Date.now() + 60_000) return session;

  refresh ??= authenticate('refresh', { refresh_token: session.refresh_token })
    .catch(error => {
      if (!(error instanceof ApiError) || ![400, 401, 403].includes(error.status)) throw error;
      localStorage.removeItem(sessionKey);
      throw new LoginRequired();
    })
    .finally(() => { refresh = undefined; });
  return refresh;
}

export async function restoreSession(): Promise<void> {
  await getSession();
}

async function call<T>(route: string, signal: AbortSignal, body?: object): Promise<T> {
  if (!apiKey) throw new Error('Thiếu cấu hình InWonder cho kiosk.');
  const requestSignal = AbortSignal.any([signal, AbortSignal.timeout(30_000)]);
  const send = (session: Session) => fetch(`${apiUrl}/inwonder/${route}`, {
    method: body ? 'POST' : 'GET',
    signal: requestSignal,
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      apikey: apiKey,
      ...(body && { 'Content-Type': 'application/json' }),
    },
    body: body && JSON.stringify(body),
  });
  const session = await getSession();
  let response = await send(session);
  if (response.status === 401) response = await send(await getSession(session.access_token));
  if (response.status === 401) {
    localStorage.removeItem(sessionKey);
    throw new LoginRequired();
  }
  return readJson<T>(response);
}

async function upload(photo: Blob, signal: AbortSignal) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(photo.type) || !photo.size || photo.size > 5 * 1024 * 1024) {
    throw new Error('Ảnh phải là JPEG, PNG hoặc WebP và tối đa 5 MiB.');
  }
  const ticket = await call<{ upload_url: string; url: string; content_type?: string; max_bytes?: number }>(
    'create_upload_url', signal, { content_type: photo.type },
  );
  if (ticket.max_bytes && photo.size > ticket.max_bytes) throw new Error('Ảnh vượt dung lượng máy chủ cho phép.');
  const response = await fetch(ticket.upload_url, {
    method: 'PUT',
    headers: { 'Content-Type': ticket.content_type || photo.type },
    body: photo,
    signal: AbortSignal.any([signal, AbortSignal.timeout(60_000)]),
  });
  if (!response.ok) throw new Error(`Không tải được ảnh lên (HTTP ${response.status}).`);
  return ticket.url;
}

function imageUrl(value: unknown): string | undefined {
  if (typeof value === 'string') {
    if (/^https?:\/\//i.test(value)) return value;
    try { return imageUrl(JSON.parse(value)); } catch { return undefined; }
  }
  if (Array.isArray(value)) return value.map(imageUrl).find(Boolean);
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    return ['data', 'url', 'image', 'result'].map(key => imageUrl(record[key])).find(Boolean);
  }
}

function delay(signal: AbortSignal) {
  signal.throwIfAborted();
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', abort);
      resolve();
    }, 5000);
    function abort() {
      clearTimeout(timer);
      reject(signal.reason);
    }
    signal.addEventListener('abort', abort, { once: true });
  });
}

export type Generation = {
  id?: string;
  uncertain?: boolean;
  url?: string;
};

export async function generatePortrait(
  photo: Blob, gender: Gender, region: RegionId, generation: Generation, signal: AbortSignal,
): Promise<Blob> {
  console.log('Generate portrait:', {
    photoType: photo.type,
    photoSize: photo.size,
    jobId: generation.id,
    uncertain: generation.uncertain,
  });
  if (generation.uncertain) {
    throw new Error('Chưa xác định được trạng thái yêu cầu trước. Hãy nhờ quản trị viên kiểm tra trước khi tạo lượt mới.');
  }
  if (!generation.id) {
    const source = await upload(photo, signal);
    signal.throwIfAborted();
    console.log('SourceImageUrl:', source);
    const data = {
      StyleName: 'custom',
      SourceImageUrl: source,
      Selection: { gender: gender === 'Nam' ? 'male' : 'female', people: 1 },
      BrandName: import.meta.env.VITE_INWONDER_BRAND || 'vinama',
      Params: {
        app: import.meta.env.VITE_INWONDER_APP || 'vinama-kiosk',
        Template: String(Math.floor(Math.random() * 2) + 1),
        Region: apiRegions[region],
        Prompt: prompts[region][gender],
      },
    };
    if (new TextEncoder().encode(JSON.stringify(data)).length > 16_000) {
      throw new Error('Dữ liệu tạo ảnh vượt giới hạn 16 KB của InWonder.');
    }
    generation.uncertain = true;
    try {
      // Finish reading the create response even when the user leaves the loading screen.
      const job = await call<{ id: string }>('create_service', new AbortController().signal, {
        service: 'hub',
        realtime: true,
        data,
      });
      if (!job.id) throw new Error('InWonder không trả về mã tác vụ.');
      generation.id = job.id;
      generation.uncertain = false;
    } catch (error) {
      if (error instanceof LoginRequired ||
          (error instanceof ApiError && error.status >= 400 && error.status < 500 && error.status !== 408)) {
        generation.uncertain = false;
      }
      throw error;
    }
  }

  const waitSignal = AbortSignal.any([signal, AbortSignal.timeout(10 * 60_000)]);
  while (!generation.url) {
    const row = await call<{ status: string; response?: unknown }>(
      `read_service?id=${encodeURIComponent(generation.id)}`, waitSignal,
    );
    if (row.status === 'error') {
      generation.id = undefined;
      throw new Error('InWonder báo lỗi tạo ảnh. Bạn có thể thử lại.');
    }
    if (row.status === 'done') {
      generation.url = imageUrl(row.response);
      if (!generation.url) throw new Error('Tác vụ đã hoàn thành nhưng chưa có đường dẫn ảnh hợp lệ.');
      break;
    }
    await delay(waitSignal);
  }

  const response = await fetch(generation.url, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(60_000)]),
  });
  if (!response.ok) throw new Error('Không tải được ảnh kết quả.');
  const result = await response.blob();
  if (!result.size || !result.type.startsWith('image/')) throw new Error('Kết quả trả về không phải ảnh hợp lệ.');
  return result;
}
