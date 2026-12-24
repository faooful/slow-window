// Keeps the site on the device, so it opens with no internet.
// The page and the first journey are kept on the first visit, and every other journey when it is first chosen,
// or all of them once the site is on the home screen. A new version shows as soon as it has arrived if nobody has touched the page yet, or else the next time the site is opened.
const page = 'slow-window-page-f50e9fd32bd2', routes = 'slow-window-routes';
const shell = ["./", "land/maps.js", "manifest.webmanifest", "icon-192.png", "icon-512.png"];
const land = {"land/albula.js": "d5e73104dafc", "land/bergen.js": "f3ae960ded3f", "land/brown.js": "f11cd1bcff4a", "land/coast.js": "4e5c5b5e4ee4", "land/dlr.js": "fdca770043f9", "land/flam.js": "6b3236050f46", "land/glacier.js": "7190f66b7a8f", "land/lofoten.js": "52e8e6139b18", "land/naeroy.js": "d4c2f16d8005", "land/settle.js": "89a7c3fb3ac2", "land/seven.js": "64d8cc6a7fb6", "land/west.js": "38aa8c0b3f0f", "land/yamanote.js": "f097926f1d5c"}; // each journey and its fingerprint, so an unchanged one is never fetched twice
const base = new URL('./', location).href, first = 'land/bergen.js';
const kept = f => base + f + '?' + land[f];

async function route(f) {
  const c = await caches.open(routes), had = await c.match(kept(f));
  if (had) return had;
  const r = await fetch(new Request(base + f, {cache: 'no-cache'}));
  if (r.ok) await c.put(kept(f), r.clone()).catch(() => {}); // a full device still gets to see it
  return r;
}
addEventListener('install', e => e.waitUntil(Promise.all([
  caches.open(page).then(c => c.addAll(shell.map(f => new Request(f, {cache: 'no-cache'})))),
  route(first)])));
addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('slow-window-') && k != page && k != routes) await caches.delete(k);
  const c = await caches.open(routes), now = Object.keys(land).map(kept);
  for (const r of await c.keys()) if (!now.includes(r.url)) await c.delete(r);
  await clients.claim();
})()));
addEventListener('message', e => {
  if (e.data == 'show the new version') skipWaiting();
  if (e.data == 'keep every journey') e.waitUntil((async () => { for (const f in land) await route(f).catch(() => {}); })());
});
addEventListener('fetch', e => {
  if (e.request.method != 'GET' || !e.request.url.startsWith(base)) return;
  const f = e.request.url.slice(base.length).split(/[?#]/)[0];
  if (land[f]) return e.respondWith(route(f));
  const key = e.request.mode == 'navigate' && (f == '' || f == 'index.html') ? base : e.request;
  e.respondWith(caches.open(page).then(c => c.match(key)).then(r => r || fetch(e.request)));
});
