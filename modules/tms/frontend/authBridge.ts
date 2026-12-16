// SUITE CHANGE (phase 4): attach the suite token to TMS API calls without editing the TMS screens.
// The old TMS backend had no auth, so its frontend never sent a token (raw fetch(), axios.get(), two axios.create
// instances). The suite API requires one. This file is imported FIRST by modules/tms/frontend/index.tsx, before any
// TMS code is evaluated, and only touches requests whose URL is under /api/tms/ — other modules are unaffected.
import axios, { type AxiosInstance, type InternalAxiosRequestConfig } from 'axios';

const TOKEN_KEY = 'cogent.token'; // written by the suite AuthProvider
const isTmsApi = (url: string) => {
  try {
    return new URL(url, window.location.origin).pathname.startsWith('/api/tms/');
  } catch {
    return false;
  }
};

function addToken(config: InternalAxiosRequestConfig) {
  const url = `${config.baseURL ?? ''}${config.url ?? ''}`;
  const token = localStorage.getItem(TOKEN_KEY);
  if (token && isTmsApi(url) && !config.headers.has('Authorization')) config.headers.set('Authorization', `Bearer ${token}`);
  return config;
}

let installed = false;
export function installTmsAuthBridge() {
  if (installed) return;
  installed = true;

  // 1. global axios (axios.get('/api/tms/...'))
  axios.interceptors.request.use(addToken);

  // 2. every instance created later (TMS services/api.js, services/vehicleProjectLinkingService.js)
  const create = axios.create.bind(axios);
  axios.create = ((...args: Parameters<typeof axios.create>): AxiosInstance => {
    const instance = create(...args);
    instance.interceptors.request.use(addToken);
    return instance;
  }) as typeof axios.create;

  // 3. fetch('/api/tms/...')
  const originalFetch = window.fetch.bind(window);
  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const token = localStorage.getItem(TOKEN_KEY);
    if (token && isTmsApi(url)) {
      const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
      if (!headers.has('Authorization')) headers.set('Authorization', `Bearer ${token}`);
      return originalFetch(input, { ...init, headers });
    }
    return originalFetch(input, init);
  };

  // 4. download links (<a href="/api/tms/export/..." download>). A plain link cannot send the token, so the
  //    server answered 401 and the browser showed "File wasn't available on site". Fetch it with the token instead.
  document.addEventListener('click', (e) => {
    const link = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
    if (!link || !isTmsApi(link.href)) return;
    e.preventDefault();
    void downloadWithToken(link.href, link.getAttribute('download') || '');
  }, true);
}

async function downloadWithToken(url: string, suggestedName: string) {
  try {
    const res = await window.fetch(url); // goes through the fetch wrapper above, which adds the token
    if (!res.ok) {
      const msg = res.status === 401 || res.status === 403
        ? 'You do not have permission to download this file.'
        : `Download failed (error ${res.status}). Please try again.`;
      window.alert(msg);
      return;
    }
    const blob = await res.blob();
    const fromHeader = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(res.headers.get('Content-Disposition') || '')?.[1];
    const name = suggestedName || (fromHeader ? decodeURIComponent(fromHeader) : 'download');
    const objectUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objectUrl; // a blob: link, so the click handler above ignores it
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000); // revoking right away can cancel the download
  } catch (err) {
    console.error('TMS download failed:', err);
    window.alert('Download failed. Please check your connection and try again.');
  }
}

installTmsAuthBridge();
