import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

const file = (path) => fileURLToPath(new URL(path, import.meta.url));

// Three places this can run, one backend each:
//   vite                       local    data/ served as files, marks in localStorage
//   vite with Supabase env     supabase the GitHub Pages site
//   vite build --mode claude   claude   the page inside Claude
export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const backend = mode === 'claude' ? 'claude' : env.VITE_SUPABASE_URL ? 'supabase' : 'local';
  if (command === 'build' && backend === 'local') {
    throw new Error('Set VITE_SUPABASE_URL and VITE_SUPABASE_KEY before building the site.');
  }
  const forClaude = backend === 'claude';

  return {
    base: './',
    publicDir: 'data',
    resolve: { alias: { '#backend': file(`./src/backend/${backend}.js`) } },
    plugins: [react(), forClaude ? plainTags : hideFromSearch],
    build: {
      // data/ holds the picks. They must never end up on the public site.
      copyPublicDir: false,
      rollupOptions: forClaude ? { output: { format: 'iife', entryFileNames: 'app.js' } } : {},
    },
  };
});

// Claude serves the page in a sandboxed frame, so load a plain deferred script there.
const plainTags = {
  name: 'plain-tags',
  enforce: 'post',
  apply: 'build',
  transformIndexHtml: (html) => html.replace('type="module" crossorigin', 'defer').replaceAll(' crossorigin', ''),
};

const hideFromSearch = {
  name: 'hide-from-search',
  transformIndexHtml: (html) => html.replace(/<meta name="claude:search"[^>]*>/, '<meta name="robots" content="noindex,nofollow">'),
};
