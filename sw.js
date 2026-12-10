const version = 'bodycoach-v5';
const scopeUrl = path => new URL(path, self.registration.scope).href;
const shell = ['./','index.html','app.mjs','plan.mjs','motion.mjs','trainer.mp3','push.mp4','heel.mp4','roll.mp4','walk.mp4','style.css',
  'manifest.json','icon-192.png','icon-512.png'].map(scopeUrl);
self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache => cache.addAll(shell)));
});
self.addEventListener('activate', event => {
  event.waitUntil(Promise.all(['bodycoach-v1','bodycoach-v2','bodycoach-v3','bodycoach-v4'].map(key => caches.delete(key)))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (request.mode === 'navigate') url.search = '';
  if (!shell.includes(url.href)) return;
  event.respondWith(caches.open(version).then(async cache =>
    (await cache.match(url.href)) || fetch(request)));
});
