const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();

// Keep browser requests on the same origin so the site also works in remote
// previews. Vite proxies /api to the local backend during development; production
// can point at a separate API with VITE_API_BASE_URL when needed.
const BASE_URL = configuredBaseUrl || (import.meta.env.DEV ? "" : window.location.origin);

export default BASE_URL.replace(/\/$/, "");
