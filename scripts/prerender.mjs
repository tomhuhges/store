// Finishes the build: puts the sign-in screen and the styles into index.html, so the first
// paint needs no script, stylesheet or font.
import { readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { loadEnv } from 'vite';

const dist = pathToFileURL(`${process.argv[2] || 'dist'}/`);
const made = new URL('prerender/', dist);
const { signIn, shell } = await import(new URL('prerender.js', made));
await rm(made, { recursive: true });

const { VITE_SUPABASE_URL: url } = loadEnv('production', process.cwd(), 'VITE_');
const host = new URL(url);
const script = `try{if(localStorage.getItem('sb-${host.hostname.split('.')[0]}-auth-token')){document.documentElement.className='in';`
  + `for(const c of [0,1]){const l=document.createElement('link');l.rel='preconnect';l.href='${host.origin}';if(c)l.crossOrigin='';document.head.append(l)}}}catch{}`;

const page = new URL('index.html', dist);
let html = await readFile(page, 'utf8');
const swap = (from, to) => {
  if (!html.match(from)) throw new Error(`index.html has no ${from}`);
  html = html.replace(from, () => to);
};
const [, sheet] = html.match(/<link rel="stylesheet"[^>]*href="\.\/(assets\/[^"]+)"[^>]*>/);
const css = (await readFile(new URL(sheet, dist), 'utf8')).replaceAll('url(./', 'url(./assets/');
await rm(new URL(sheet, dist));
const font = (await readdir(new URL('assets/', dist))).find((f) => /mono-latin-400.*\.woff2$/.test(f));

swap(/<link rel="stylesheet"[^>]*>/, `<link rel="preload" href="./assets/${font}" as="font" type="font/woff2" crossorigin><style>${css}</style><script>${script}</script>`);
swap(/<div id="root">[\s\S]*?<\/div>/, `<div id="shell">${shell}</div><div id="root">${signIn}</div>`);
await writeFile(page, html);
