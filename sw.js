// 오프라인 캐시. 배포마다 CACHE 숫자와 index.html 의 ?v= 를 함께 올린다.
const CACHE = 'baekseo-v3';
const FILES = ['./', 'index.html', 'assets/app.css?v=3', 'assets/app.js?v=3', 'assets/topics/bowling-art.js?v=3', 'assets/topics/bowling.js?v=3', 'assets/img/grip-conventional.jpg', 'assets/img/grip-fingertip.jpg', 'assets/icon.svg', 'assets/icon-192.png?v=3', 'assets/icon-512.png?v=3', 'manifest.webmanifest?v=3'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', (e) => { if (e.request.method !== 'GET') return; e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request))); });
