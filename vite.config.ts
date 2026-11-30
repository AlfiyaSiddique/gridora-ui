import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Evaluator conventions: HOST/PORT for the dev server, and the API URL may
// arrive under any of three names. Vite only exposes VITE_* variables to the
// browser, so the chosen value is injected as a compile-time constant.
export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env };
  const apiBaseUrl =
    env.VITE_API_BASE_URL || env.API_BASE_URL || env.REACT_APP_API_BASE_URL || 'http://127.0.0.1:8000';
  const server = {
    host: env.HOST || '127.0.0.1',
    port: Number(env.PORT) || 5173,
    strictPort: true,
  };

  return {
    plugins: [react()],
    define: { __API_BASE_URL__: JSON.stringify(apiBaseUrl.replace(/\/+$/, '')) },
    server,
    preview: server,
  };
});
