import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from 'tailwindcss'
import autoprefixer from 'autoprefixer'

// Production API origin. The static frontend (Netlify/Vercel) and the API
// (Render) are different origins, so the browser cannot reach the API with a
// relative "/api" path — that would hit the static host and 404.
//
// VITE_API_BASE_URL always wins when it is set in the deploy environment. This
// constant is only the build-time fallback, so a missing/renamed dashboard
// variable degrades to a working API instead of silently breaking every fetch.
// Override with VITE_API_BASE_URL when the service is renamed or a custom
// domain is used.
const DEFAULT_API_ORIGIN = 'https://weddingbingo-api.onrender.com'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')
  const apiTarget = env.VITE_API_PROXY_TARGET || 'http://localhost:5000'

  return {
    define: {
      __WB_DEFAULT_API_BASE_URL__: JSON.stringify(DEFAULT_API_ORIGIN),
    },
    plugins: [react()],
    server: {
      host: '0.0.0.0',
      // Arena previews use a generated hostname; permit that host in dev.
      allowedHosts: true,
      proxy: {
        '/api': {
          target: apiTarget,
          changeOrigin: true,
        },
      },
    },
    preview: {
      host: '0.0.0.0',
      allowedHosts: true,
    },
    build: {
      // Split the rarely-changing vendor code from app code so returning
      // visitors keep those files cached across deploys (better LCP/TTFB on
      // repeat visits) and no single chunk trips the size warning.
      rollupOptions: {
        output: {
          manualChunks: {
            react: ['react', 'react-dom', 'react-router-dom'],
            motion: ['framer-motion'],
          },
        },
      },
    },
    css: {
      postcss: {
        plugins: [tailwindcss, autoprefixer],
      },
    },
  }
})
