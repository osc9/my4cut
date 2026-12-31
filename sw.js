// 인터넷이 끊겨도 열리도록 화면 파일과 글꼴을 보관한다. 인터넷이 되면 항상 새 파일을 먼저 쓴다.
const CACHE = 'cp1500-4cut-v1';
const CORE = ['./', 'index.html', 'admin.html', 'css/tailwind.css', 'css/admin.css', 'css/guest.css',
  'js/engine.js', 'js/store.js', 'js/admin.js', 'js/guest.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('cp1500-4cut-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function fontFirst(req) {
  const c = await caches.open(CACHE);
  const hit = await c.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok || res.type === 'opaque') c.put(req, res.clone());
  return res;
}
async function networkFirst(req) {
  const c = await caches.open(CACHE);
  const net = fetch(req).then(res => { if (res.ok) c.put(req, res.clone()); return res; });
  net.catch(() => {});
  const hit = await c.match(req, { ignoreSearch: true });
  if (!hit) return net;
  return Promise.race([net, new Promise(r => setTimeout(() => r(hit), 3000))]).catch(() => hit);
}

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') e.respondWith(fontFirst(e.request));
  else if (url.origin === location.origin) e.respondWith(networkFirst(e.request));
});
