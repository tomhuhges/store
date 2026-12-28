import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

const file = (path) => fileURLToPath(new URL(path, import.meta.url));

// With Supabase settings this is the real site. Without, data/ is served as files and marks
// stay in localStorage.
export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const backend = env.VITE_SUPABASE_URL ? 'supabase' : 'local';
  if (command === 'build' && backend === 'local') {
    throw new Error('Set VITE_SUPABASE_URL and VITE_SUPABASE_KEY before building the site.');
  }
  return {
    base: './',
    publicDir: 'data',
    resolve: { alias: { '#backend': file(`./src/backend/${backend}.js`) } },
    plugins: [react()],
    // data/ holds the picks. They must never end up on the public site.
    build: { copyPublicDir: false },
  };
});
