// Gör att appen startar även utan internet. Höj numret när filerna i listan ändras.
const CACHE = 'commander-15';
const FILES = ['./', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
    e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
    e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('commander-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
    if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
    if (e.request.mode !== 'navigate') {
        e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request)));
        return;
    }
    // Sidan: hämta senaste versionen, men vänta högst tre sekunder på ett dåligt nät
    const fresh = fetch(e.request).then(async res => {
        if (res.ok) await (await caches.open(CACHE)).put('./', res.clone());
        return res;
    });
    e.waitUntil(fresh.catch(() => {}));
    const slow = new Promise(r => setTimeout(r, 3000)).then(() => caches.match('./'));
    e.respondWith(Promise.race([fresh, slow]).then(r => r || fresh).catch(async () => (await caches.match('./')) || Response.error()));
});
