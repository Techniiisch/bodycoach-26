const version = 'bodycoach-v7';
const scopeUrl = path => new URL(path, self.registration.scope).href;
const shell = ['./','index.html','app.mjs','plan.mjs','motion.mjs','trainer.mp3','squat.mp4','press.mp4','lunge.mp4','bridge.mp4','plank.mp4','side.mp4','heel.mp4','circle.mp4','hips.mp4','twist.mp4','hug.mp4','quad.mp4','style.css',
  'manifest.json','icon-192.png','icon-512.png'].map(scopeUrl);
self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache => cache.addAll(shell)));
});
self.addEventListener('activate', event => {
  event.waitUntil(Promise.all(['bodycoach-v1','bodycoach-v2','bodycoach-v3','bodycoach-v4','bodycoach-v5','bodycoach-v6'].map(key => caches.delete(key)))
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
