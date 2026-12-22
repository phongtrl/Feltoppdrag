// Feltoppdrag – service worker: appen virker uten nett, og kartfliser og data som er hentet, gjenbrukes offline.
const VERSION = 'v2.1.1';
const SHELL = `feltoppdrag-shell-${VERSION}`;
const TILES = 'feltoppdrag-tiles';
const DATA = 'feltoppdrag-data';
const MAX_TILES = 20000;

const SHELL_FILES = [
  './', 'index.html', 'app.js', 'field.js', 'styles.css', 'manifest.webmanifest',
  'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'logo.svg',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js',
  'https://cdnjs.cloudflare.com/ajax/libs/proj4js/2.11.0/proj4.js',
  'https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600;700&family=Barlow+Condensed:wght@500;600;700&family=IBM+Plex+Mono:wght@500;600&display=swap',
];

const CORE = new Set(['./', 'index.html', 'app.js', 'field.js', 'styles.css', ...SHELL_FILES.filter(u => /leaflet\.(js|css)$|proj4\.js$/.test(u))]);

const TILE_HOSTS = ['cache.kartverket.no', 'geo.ngu.no', 'wms.geonorge.no', 'server.arcgisonline.com'];
const DATA_HOSTS = ['nvdbapiles.atlas.vegvesen.no', 'overpass-api.de', 'wfs.geonorge.no', 'ws.geonorge.no', 'api.kartverket.no', 'api.met.no'];
const LIB_HOSTS = ['unpkg.com', 'cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(SHELL);
    // cache: 'reload' – hent rett fra serveren, ikke fra nettleserens mellomlager (ellers kan en gammel app.js bli lagret)
    // Selve appen må være komplett før den nye versjonen kan ta over; ikoner og skrifter er ikke kritiske
    await Promise.all(SHELL_FILES.map(u => c.add(new Request(u, { cache: 'reload' })).catch(err => { if (CORE.has(u)) throw err; })));
    // Ny versjon venter til brukeren trykker «Oppdater» (eller til neste oppstart) – første gang aktiveres den med en gang
    if (!self.registration.active) self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('feltoppdrag-shell-') && k !== SHELL) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) e.respondWith(networkFirst(req, SHELL, 4000, true));
  else if (/request=getfeatureinfo/i.test(url.search)) e.respondWith(networkFirst(req, DATA, 9000)); // løsmassesjekk: svar, ikke kartflis
  else if (TILE_HOSTS.includes(url.hostname)) e.respondWith(tile(req));
  else if (DATA_HOSTS.includes(url.hostname)) e.respondWith(networkFirst(req, DATA, 9000));
  else if (LIB_HOSTS.includes(url.hostname)) e.respondWith(cacheFirst(req, SHELL));
});

// Prøv nettet først (ferske data), bruk lagret kopi hvis nettet er tregt eller borte
let slowUntil = 0; // etter et tidsavbrudd åpnes appen rett fra lageret en stund (dårlig dekning)
async function networkFirst(req, cacheName, ms, fresh = false) {
  const cache = await caches.open(cacheName);
  const stored = async () => await cache.match(req, { ignoreVary: true }) || (req.mode === 'navigate' ? await cache.match('index.html') : undefined);
  if (fresh && Date.now() < slowUntil && req.cache !== 'reload' && req.cache !== 'no-store') { const hit = await stored(); if (hit) return hit; }
  // App-filene sjekkes alltid mot serveren (no-cache), så «Oppdater nå» faktisk gir den nye versjonen
  const net = fetch(fresh && req.cache !== 'no-store' ? new Request(req, { cache: 'no-cache' }) : req);
  try {
    const res = await withTimeout(net, ms);
    if (res.ok) {
      // Adresser med ?notes=… og ?check=… er engangsspørringer og lagres ikke
      if (!(fresh && new URL(req.url).search)) cache.put(req, res.clone()).catch(() => {});
      return res;
    }
    // Serverfeil: bruk lagret svar hvis vi har et
    if (res.status >= 500) { const hit = await stored(); if (hit) return hit; }
    return res;
  } catch (err) {
    if (fresh && err.message === 'timeout') slowUntil = Date.now() + 60000;
    const hit = await stored();
    if (hit) return hit;
    if (err.message === 'timeout') return net; // tregt, men ingenting lagret: vent på svaret
    throw err;
  }
}

async function cacheFirst(req, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(req, { ignoreVary: true });
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok || res.type === 'opaque') cache.put(req, res.clone());
  return res;
}

// Kartfliser: lagret kopi først. Hentes med CORS når tjenesten tillater det (mindre lagring), ellers vanlig.
async function tile(req) {
  const cache = await caches.open(TILES);
  const hit = await cache.match(req.url);
  if (hit) return hit;
  let res;
  try { res = await fetch(req.url, { mode: 'cors', credentials: 'omit' }); } catch { res = null; }
  if (!res || !res.ok) res = await fetch(req);
  // Bare bilder lagres: kartjenestene kan svare 200 med en feilmelding som tekst, og den ville blitt en tom rute for alltid
  if (res.type === 'opaque' || (res.ok && /^image\//.test(res.headers.get('content-type') || ''))) {
    try { await cache.put(req.url, res.clone()); trimTiles(cache); } catch { /* fullt lager: vis flisen likevel */ }
  }
  return res;
}

let trimming = false;
async function trimTiles(cache) {
  if (trimming || Math.random() > 0.02) return;
  trimming = true;
  try {
    const keys = await cache.keys();
    for (let i = 0; i < keys.length - MAX_TILES; i++) await cache.delete(keys[i]);
  } finally { trimming = false; }
}

function withTimeout(p, ms) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), ms);
    p.then(v => { clearTimeout(t); resolve(v); }, e => { clearTimeout(t); reject(e); });
  });
}

self.addEventListener('message', e => {
  if (e.data === 'clear-tiles') e.waitUntil(caches.delete(TILES));
  if (e.data === 'skip-waiting') self.skipWaiting();
  if (e.data === 'version') e.ports[0]?.postMessage(VERSION);
});
