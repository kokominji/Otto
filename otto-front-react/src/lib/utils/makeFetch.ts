import type { IConnection } from '@nestia/fetcher';

// 환경변수 가져오기 (React에서는 import.meta.env 사용)
const BACKEND_URL = import.meta.env.VITE_PUBLIC_BACKEND_URL || 'http://localhost:4000';

export function makeFetch({
  fetch = globalThis.fetch,
  cookie = ''
}: { fetch?: typeof window.fetch; cookie?: string } = {}): IConnection {
  return {
    host: `${BACKEND_URL}/api/v1`,
    headers: {
      cookie: cookie
    },
    options: { credentials: 'include' },
    fetch: fetch
  };
}
