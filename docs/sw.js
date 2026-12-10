// 画面ファイルのみキャッシュ。APIの応答（個人情報）はキャッシュしない
const CACHE = 'gthl-v37';
const ASSETS = ['./', 'index.html', 'styles.css', 'app.js', 'uid.js', 'vx.js', 'v.css', 'docs.js', 'i18n.js', 'i18n-dict.js', 'config.js', 'catalog.json', 'vendor/qrcode.js', 'icon.svg'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/admin/')) return;
  e.respondWith(fetch(e.request).then((r) => { const c = r.clone(); caches.open(CACHE).then((x) => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request)));
});
