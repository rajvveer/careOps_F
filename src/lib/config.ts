// ─── API Configuration ───────────────────────────────────
// This file controls which backend URL the frontend uses.
// Next.js sets NODE_ENV automatically:
//   - 'development' when running `npm run dev`
//   - 'production' when running `npm run build` / `npm start`

const API_URLS = {
    development: 'https://careops-production-cfd9.up.railway.app/api',
    production: 'https://careops-production-cfd9.up.railway.app/api',
};

const env = (process.env.NODE_ENV as keyof typeof API_URLS) || 'development';

export const API_BASE_URL = API_URLS[env] || API_URLS.production;
