const rawBaseUrl = (
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  ''
).trim();

/**
 * Base URL for the Django backend API.
 * - Empty in local dev (Vite proxies `/api` to http://localhost:8000).
 * - Set `VITE_API_BASE_URL=https://<your-service>.onrender.com` in Vercel.
 */
export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '').replace(/\/api$/i, '');

export function apiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) {
    return path;
  }
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${normalized}`;
}
