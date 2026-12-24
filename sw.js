// Keeps the site on the device, so it opens with no internet.
// The page and the first journey are kept on the first visit, and every other journey when it is first chosen,
// or all of them once the site is on the home screen. A new version shows the next time the site is opened.
const page = 'slow-window-page-2262ed8210fa', routes = 'slow-window-routes';
const shell = ["./", "land/maps.js", "manifest.webmanifest", "icon-192.png", "icon-512.png"];
const land = {"land/albula.js": "90d600d8177c", "land/bergen.js": "2d0e924deaba", "land/brown.js": "38c15e74b7b8", "land/coast.js": "1e36b16ab71b", "land/dlr.js": "355492f1f680", "land/flam.js": "8025ab6275a4", "land/glacier.js": "e5d5ea59aa76", "land/lofoten.js": "7fe8c3073f73", "land/naeroy.js": "d50be12a1821", "land/settle.js": "9f6a9c8cde3e", "land/seven.js": "36a0789d68d6", "land/west.js": "fd6a4122b0ee", "land/yamanote.js": "290522758e7b"}; // each journey and its fingerprint, so an unchanged one is never fetched twice
const base = new URL('./', location).href, first = 'land/west.js';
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
  if (e.data == 'keep every journey') e.waitUntil((async () => { for (const f in land) await route(f).catch(() => {}); })());
});
addEventListener('fetch', e => {
  if (e.request.method != 'GET' || !e.request.url.startsWith(base)) return;
  const f = e.request.url.slice(base.length).split(/[?#]/)[0];
  if (land[f]) return e.respondWith(route(f));
  const key = e.request.mode == 'navigate' && (f == '' || f == 'index.html') ? base : e.request;
  e.respondWith(caches.open(page).then(c => c.match(key)).then(r => r || fetch(e.request)));
});
