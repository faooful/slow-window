// Keeps the site on the device, so it opens with no internet.
// The page and the first journey are kept on the first visit, and every other journey when it is first chosen,
// or all of them once the site is on the home screen. A new version shows as soon as it has arrived if nobody has touched the page yet, or else the next time the site is opened.
const page = 'slow-window-page-e271bf04ae53', routes = 'slow-window-routes';
const shell = ["./", "land/maps.js", "manifest.webmanifest", "icon-192.png", "icon-512.png"];
const land = {"land/albula.js": "973e24aefb56", "land/bergen.js": "82ced1fefd91", "land/brown.js": "1cdb1efa2d1c", "land/coast.js": "aebceb338758", "land/dlr.js": "f2e4f7ab509a", "land/flam.js": "8b464333599e", "land/glacier.js": "5cacfb4b94b2", "land/lofoten.js": "e00424e2ae91", "land/naeroy.js": "a00f5093845c", "land/settle.js": "0b240488d068", "land/seven.js": "107721b15517", "land/west.js": "a76c12bde58b", "land/yamanote.js": "169aa6e0d81e"}; // each journey and its fingerprint, so an unchanged one is never fetched twice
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
