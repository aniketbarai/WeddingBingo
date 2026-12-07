/* global __WB_DEFAULT_API_BASE_URL__ */

const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();

// Where browser requests for the API go.
//
// Development stays on the same origin so Vite's /api proxy forwards to the
// local backend (see vite.config.js).
//
// Production must NOT default to window.location.origin: the static site is
// hosted on Netlify/Vercel and the Express API on Render, so a relative "/api"
// would hit the static host, return its 404 page, and every gallery/contact/
// admin request would fail (the pages fall back to empty states, which looks
// like "the site is broken but deploys fine"). VITE_API_BASE_URL wins when the
// deploy environment sets it; otherwise fall back to the known API origin baked
// in at build time by vite.config.js.
const DEFAULT_PRODUCTION_API = __WB_DEFAULT_API_BASE_URL__;

const BASE_URL = configuredBaseUrl || (import.meta.env.DEV ? "" : DEFAULT_PRODUCTION_API);

export default String(BASE_URL).replace(/\/$/, "");
