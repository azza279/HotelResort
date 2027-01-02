/* يحفظ ملفات الواجهة على الجهاز حتى يفتح التطبيق بدون إنترنت.
   عند إضافة ملف جديد للمشروع: أضفه إلى SHELL وغيّر رقم النسخة. */

const CACHE = 'hotel-ui-v4';
const SHELL = [
  './',
  'css/style.css',
  'js/countries.js',
  'js/data.js',
  'js/store.js',
  'js/files.js',
  'js/rentals.js',
  'js/app.js',
  'js/install.js',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
];
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700&display=swap';
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

// الخط من خارج الموقع، فإذا تعذر تحميله يكتمل التثبيت بدونه.
async function cacheFont(cache) {
  const response = await fetch(FONT_CSS, { signal: AbortSignal.timeout(8000) });
  const css = await response.clone().text();
  await cache.put(FONT_CSS, response);
  const files = [...new Set([...css.matchAll(/url\((https:[^)]+)\)/g)].map(match => match[1]))];
  await cache.addAll(files);
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(SHELL.map(url => new Request(url, { cache: 'reload' })));
    await cacheFont(cache).catch(() => {});
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith('hotel-ui-') && name !== CACHE).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

// ملفات الموقع: من الإنترنت أولًا حتى تصل التعديلات، ثم من النسخة المحفوظة عند انقطاعه.
async function fromNetwork(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch (error) {
    const saved = await cache.match(request, { ignoreSearch: true }) || (request.mode === 'navigate' && await cache.match('./'));
    if (saved) return saved;
    throw error;
  }
}

// الخطوط لا تتغير: من النسخة المحفوظة أولًا.
async function fromCache(request) {
  const cache = await caches.open(CACHE);
  const saved = await cache.match(request.url);
  if (saved) return saved;
  const response = await fetch(request);
  if (response.ok) cache.put(request.url, response.clone());
  return response;
}

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin === location.origin) event.respondWith(fromNetwork(request));
  else if (FONT_HOSTS.includes(url.hostname)) event.respondWith(fromCache(request));
});
