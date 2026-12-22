// =====================================================================================
// Feltoppdrag – feltfunksjoner (lastes etter app.js og bruker funksjonene derfra):
//  1. Prøveregistrering ved «Tatt» + eksport (CSV, GeoJSON, bilder som ZIP)
//  2. Sjekk av prøvested: løsmassetype fra NGU, finn morene i nærheten, avstand til veg
//  3. Klargjør hele turen for bruk uten nett
//  4. Grunneierlogg for bommer
//  5. Gangtid med stigning (Kartverkets høydedata) og dagslys/solnedgang
//  6. GPX-eksport og utskriftsvennlig dagsplan
//  7. Live fremdrift: tid til neste stopp og varsel ved ankomst
//  8. Værvarsel (MET/Yr) for dagens område
//  9. Del prosjekt mellom feltlag (prosjektfil)
// =====================================================================================

const fx = {
  download(name, data, type) {
    const blob = data instanceof Blob ? data : new Blob([data], { type });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.append(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  },
  stamp: () => new Date().toISOString().slice(0, 10),
  csvCell: v => {
    const s = v == null ? '' : String(v);
    return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  },
  utm33(lat, lon) {
    try { const [e, n] = proj4('EPSG:4326', 'EPSG:25833', [lon, lat]); return [Math.round(e), Math.round(n)]; } catch { return ['', '']; }
  },
  // guard: funksjon som sier om dialogen kan lukkes (brukes av prøveskjemaet, så ingen mister det de har skrevet)
  dialog(id, title, guarded = false) {
    let d = document.getElementById(id);
    if (d) return d;
    d = el('dialog', 'fd-dialog');
    d.id = id;
    const head = el('div', 'fd-head');
    head.append(el('h2', null, title));
    const x = el('button', 'icon-btn');
    x.type = 'button';
    x.setAttribute('aria-label', 'Lukk');
    x.innerHTML = '<svg class="ic" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>';
    const tryClose = () => { if (!d.guard || d.guard()) d.close(); };
    x.onclick = tryClose;
    head.append(x);
    d.append(head, el('div', 'fd-body'));
    d.addEventListener('click', e => { if (e.target === d && !guarded) d.close(); });
    d.addEventListener('cancel', e => { if (d.guard && !d.guard()) e.preventDefault(); });
    document.body.append(d);
    return d;
  },
};

// ---------- Bilder lagres i IndexedDB (localStorage er for lite) ----------
const photoDb = {
  db: null,
  open() {
    if (this.db) return Promise.resolve(this.db);
    return new Promise((res, rej) => {
      const r = indexedDB.open('feltoppdrag-bilder', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('photos');
      r.onsuccess = () => { this.db = r.result; res(this.db); };
      r.onerror = () => rej(r.error);
    });
  },
  async put(key, blob) {
    const db = await this.open();
    return new Promise((res, rej) => { const t = db.transaction('photos', 'readwrite'); t.objectStore('photos').put(blob, key); t.oncomplete = res; t.onerror = () => rej(t.error); });
  },
  async del(key) {
    const db = await this.open();
    return new Promise(res => { const t = db.transaction('photos', 'readwrite'); t.objectStore('photos').delete(key); t.oncomplete = t.onerror = () => res(); });
  },
  async get(key) {
    const db = await this.open();
    return new Promise((res, rej) => { const r = db.transaction('photos').objectStore('photos').get(key); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  },
};
// Bildet skaleres ned (maks 1600 px, JPEG) så det tar lite plass
async function shrinkPhoto(file) {
  const img = await createImageBitmap(file).catch(() => null);
  if (!img) return file;
  const k = Math.min(1, 1600 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return new Promise(res => c.toBlob(b => res(b || file), 'image/jpeg', 0.82));
}

// =====================================================================================
// 1. Prøveregistrering
// =====================================================================================
const HORIZONS = ['C', 'BC', 'B', 'Annet'];
const MATERIALS = ['Morene', 'Breelvavsetning', 'Elveavsetning', 'Hav-/fjordavsetning', 'Forvitringsmateriale', 'Annet'];

// Utkast: telefonen kan laste siden på nytt mens kameraet er åpent. Det som er skrevet, ligger da klart neste gang.
const DRAFT_KEY = 'feltoppdrag-utkast';
const pointKey = p => `${p.name}|${p.lat.toFixed(5)},${p.lon.toFixed(5)}`;
const drafts = {
  all() { try { return JSON.parse(localStorage.getItem(DRAFT_KEY) || '{}'); } catch { return {}; } },
  get(p) { return this.all()[pointKey(p)] || null; },
  set(p, v) {
    const d = this.all();
    if (v) d[pointKey(p)] = v; else delete d[pointKey(p)];
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(d)); } catch { /* full lagring */ }
  },
};
const GPS_MAX_OFF = 250; // lenger unna enn dette: trolig registrert i etterkant, så planlagt punkt brukes

function openSampleForm(p) {
  const d = fx.dialog('sampleDialog', 'Registrer prøve', true);
  d.querySelector('h2').textContent = `Registrer prøve · ${p.name}`;
  const body = d.querySelector('.fd-body');
  body.replaceChildren();
  const saved = p.sample || {};
  const draft = drafts.get(p);
  const s = { ...saved, ...(draft || {}) };
  const field = (label, input) => { const l = el('label', 'field'); l.append(el('span', null, label), input); return l; };
  const id = el('input'); id.value = s.id || p.name;
  const hz = el('select'); for (const h of HORIZONS) hz.append(new Option(h, h)); hz.value = s.horizon || 'C';
  const depth = el('input'); depth.type = 'number'; depth.inputMode = 'numeric'; depth.min = '0'; depth.step = 'any'; depth.value = s.depth ?? '';
  depth.placeholder = 'cm';
  const mat = el('select'); for (const m of MATERIALS) mat.append(new Option(m, m));
  mat.value = s.material || materialFrom(p.site);
  const note = el('textarea'); note.rows = 3; note.value = s.note || ''; note.placeholder = 'Vegetasjon, fuktighet, avvik …';
  const grid = el('div', 'grid2');
  grid.append(field('Prøve-ID', id), field('Horisont', hz), field('Dybde (cm)', depth), field('Materiale', mat));
  const idWarn = el('p', 'hint warn-text'); idWarn.hidden = true;
  const checkId = () => {
    const other = state.points.find(q => q !== p && q.sample && q.sample.id === id.value.trim());
    idWarn.hidden = !other;
    if (other) idWarn.textContent = `Prøve-ID ${id.value.trim()} er allerede brukt på ${other.name}.`;
  };

  // Bilder lagres med en gang de er tatt
  const photos = [...(s.photos || [])], added = new Set((draft?.photos || []).filter(k => !(saved.photos || []).includes(k)));
  const removed = [], urls = [];
  const thumbs = el('div', 'fd-thumbs');
  const photo = el('input'); photo.type = 'file'; photo.accept = 'image/*'; photo.multiple = true;
  const pick = el('label', 'btn ghost sm fd-pick', '+ Ta bilde eller velg fra telefonen');
  photo.className = 'fd-file'; pick.append(photo);
  const addThumb = async key => {
    const blob = await photoDb.get(key).catch(() => null);
    const box = el('div', 'fd-thumb');
    if (blob) { const img = el('img'); img.alt = `Bilde av ${p.name}`; img.src = URL.createObjectURL(blob); urls.push(img.src); box.append(img); } else box.append(el('span', 'hint', 'Mangler'));
    const x = el('button', null, '✕');
    x.type = 'button'; x.setAttribute('aria-label', 'Fjern bildet');
    x.onclick = () => { photos.splice(photos.indexOf(key), 1); removed.push(key); box.remove(); touch(); };
    box.append(x);
    thumbs.append(box);
  };
  photo.onchange = async () => {
    const files = [...photo.files];
    photo.value = '';
    for (const f of files) {
      const key = `${(id.value.trim() || p.name).replace(/[^\wæøåÆØÅ.-]+/g, '-')}-${Date.now()}-${photos.length + 1}`;
      try { await photoDb.put(key, await shrinkPhoto(f)); photos.push(key); added.add(key); touch(); await addThumb(key); } catch { toast('Fikk ikke lagret bildet – lageret kan være fullt', 'warn'); }
    }
  };
  (async () => { for (const k of [...photos]) await addThumb(k); })();

  // Posisjon: det mest nøyaktige treffet mens skjemaet er åpent. En posisjon som alt er lagret, røres ikke.
  let fix = s.gps || null, best = null, watch = null, chosen = !!s.gps;
  const gpsBox = el('div', 'fd-gps');
  const gps = el('p', 'hint');
  const useGps = el('input'); useGps.type = 'checkbox';
  const useLbl = el('label', 'check'); useLbl.append(useGps, el('span', null, 'Bruk GPS-posisjonen for prøven')); useLbl.hidden = true;
  const again = el('button', 'btn sm ghost', 'Mål posisjonen på nytt'); again.type = 'button'; again.hidden = !fix;
  gpsBox.append(gps, useLbl, again);
  const showFix = f => {
    const off = haversine(f.lat, f.lon, p.lat, p.lon);
    gps.textContent = `GPS: ${f.lat.toFixed(5)}, ${f.lon.toFixed(5)} (±${Math.round(f.acc)} m) · ${fmtDist(off)} fra planlagt punkt`;
    gps.classList.toggle('warn-text', off > 100);
    return off;
  };
  const stopGps = () => { if (watch != null) navigator.geolocation.clearWatch(watch); watch = null; };
  const startGps = () => {
    if (!navigator.geolocation) { gps.textContent = 'Posisjon er ikke tilgjengelig – planlagt punkt brukes.'; return; }
    again.hidden = true; best = null; chosen = false;
    gps.textContent = 'Henter posisjon …';
    watch = navigator.geolocation.watchPosition(pos => {
      const f = { lat: pos.coords.latitude, lon: pos.coords.longitude, acc: pos.coords.accuracy };
      if (best && f.acc >= best.acc) return;
      best = f;
      const off = showFix(f);
      useLbl.hidden = false;
      if (!chosen) useGps.checked = off <= GPS_MAX_OFF;
      fix = useGps.checked ? f : null;
      if (f.acc <= 5) stopGps();
    }, () => { if (!best) gps.textContent = 'Fikk ikke posisjon – planlagt punkt brukes.'; }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 5000 });
  };
  useGps.onchange = () => { chosen = true; fix = useGps.checked ? best || s.gps : null; touch(); };
  again.onclick = () => { fix = null; startGps(); };
  if (fix) { showFix(fix); useGps.checked = true; useLbl.hidden = false; } else startGps();

  let dirty = !!draft;
  const values = () => ({
    id: id.value.trim() || p.name, horizon: hz.value, depth: depth.value === '' ? null : Number(depth.value),
    material: mat.value, note: note.value.trim(), photos: [...photos],
  });
  const touch = () => { dirty = true; drafts.set(p, values()); checkId(); };
  for (const e of [id, hz, depth, mat, note]) e.addEventListener('input', touch);
  checkId();

  const cleanup = () => { stopGps(); urls.forEach(u => URL.revokeObjectURL(u)); d.guard = null; };
  const discard = () => { drafts.set(p, null); for (const k of added) photoDb.del(k); };
  d.guard = () => {
    if (dirty && !confirm('Forkaste det du har fylt inn?')) return false;
    if (dirty) discard();
    return true;
  };
  d.addEventListener('close', cleanup, { once: true });

  const acts = el('div', 'fd-acts');
  const skip = el('button', 'btn ghost', p.sample ? 'Avbryt' : 'Hopp over');
  const ok = el('button', 'btn primary', 'Lagre prøve');
  skip.type = ok.type = 'button';
  skip.onclick = () => { if (d.guard()) d.close(); };
  ok.onclick = () => {
    p.sample = { ...saved, ...values(), gps: fix, day: p.day != null ? dayName(p.day) : saved.day || '', time: saved.time || new Date().toISOString(), edited: Date.now() };
    for (const k of removed) photoDb.del(k);
    drafts.set(p, null);
    askPersist();
    save();
    d.close();
    toast(`Prøve ${p.sample.id} registrert`, 'info');
  };
  acts.append(skip, ok);
  body.append(grid, idWarn, field('Notat', note), pick, thumbs, gpsBox, acts);
  if (draft) toast('Hentet fram det du hadde begynt på', 'info');
  d.showModal();
}
// Forslag til materiale ut fra NGUs løsmassetype
function materialFrom(site) {
  const t = site?.type || '';
  if (/moren/i.test(t)) return 'Morene';
  if (/breelv/i.test(t)) return 'Breelvavsetning';
  if (/elve/i.test(t)) return 'Elveavsetning';
  if (/hav|fjord|strand/i.test(t)) return 'Hav-/fjordavsetning';
  if (/forvitring/i.test(t)) return 'Forvitringsmateriale';
  return t ? 'Annet' : 'Morene';
}
window.onSampleTaken = p => openSampleForm(p);

function sampleRows() {
  return state.points.filter(p => p.done || p.sample).map(p => {
    const s = p.sample || {};
    const at = s.gps || { lat: p.lat, lon: p.lon };
    const [e, n] = fx.utm33(at.lat, at.lon);
    return {
      p, s, lat: at.lat, lon: at.lon,
      props: {
        prove_id: s.id || p.name, punkt: p.name, dag: s.day || (p.day != null ? dayName(p.day) : ''),
        lat: at.lat.toFixed(6), lon: at.lon.toFixed(6), utm33_e: e, utm33_n: n,
        gps_noyaktighet_m: s.gps ? Math.round(s.gps.acc) : '', planlagt_lat: p.lat.toFixed(6), planlagt_lon: p.lon.toFixed(6),
        tid: s.time || '', horisont: s.horizon || '', dybde_cm: s.depth ?? '', materiale: s.material || '',
        losmasse_ngu: p.site?.type || '', notat: s.note || '', bilder: (s.photos || []).map(k => `${k}.jpg`).join(' '),
      },
    };
  });
}
function exportSamplesCsv() {
  const rows = sampleRows();
  if (!rows.length) { toast('Ingen prøver er tatt ennå', 'warn'); return; }
  const cols = Object.keys(rows[0].props);
  const csv = [cols.join(';'), ...rows.map(r => cols.map(c => fx.csvCell(r.props[c])).join(';'))].join('\n');
  fx.download(`prover-${fx.stamp()}.csv`, '﻿' + csv, 'text/csv;charset=utf-8');
}
function exportSamplesGeojson() {
  const rows = sampleRows();
  if (!rows.length) { toast('Ingen prøver er tatt ennå', 'warn'); return; }
  const gj = { type: 'FeatureCollection', features: rows.map(r => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [r.lon, r.lat] }, properties: r.props })) };
  fx.download(`prover-${fx.stamp()}.geojson`, JSON.stringify(gj, null, 1), 'application/geo+json');
}

// Enkel ZIP (uten komprimering – JPEG er allerede komprimert)
function makeZip(files) {
  const crcTable = [...Array(256)].map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc32 = u8 => { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = crcTable[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const enc = new TextEncoder();
  const parts = [], central = [];
  let offset = 0;
  for (const f of files) {
    const name = enc.encode(f.name), data = f.data, crc = crc32(data);
    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(8, 0, true);
    lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true); lh.setUint16(26, name.length, true);
    parts.push(new Uint8Array(lh.buffer), name, data);
    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true);
    ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true); ch.setUint16(28, name.length, true);
    ch.setUint32(42, offset, true);
    central.push(new Uint8Array(ch.buffer), name);
    offset += 30 + name.length + data.length;
  }
  const csize = central.reduce((s, a) => s + a.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
  end.setUint32(12, csize, true); end.setUint32(16, offset, true);
  return new Blob([...parts, ...central, new Uint8Array(end.buffer)], { type: 'application/zip' });
}
async function exportPhotos() {
  const keys = state.points.flatMap(p => p.sample?.photos || []);
  if (!keys.length) { toast('Ingen bilder er lagret', 'warn'); return; }
  const files = [];
  for (const k of keys) {
    const b = await photoDb.get(k).catch(() => null);
    if (b) files.push({ name: `${k}.jpg`, data: new Uint8Array(await b.arrayBuffer()) });
  }
  fx.download(`prover-bilder-${fx.stamp()}.zip`, makeZip(files));
}

// =====================================================================================
// 2. Sjekk av prøvested
// =====================================================================================
const MIN_ROAD_M = 50; // anbefalt minsteavstand til veg (forurensning fra trafikk)
async function losmasseAt(lat, lon) {
  const d = 0.0004;
  const params = new URLSearchParams({
    service: 'WMS', version: '1.1.1', request: 'GetFeatureInfo', layers: 'Losmasser_fullzoom', query_layers: 'Losmasser_fullzoom',
    srs: 'EPSG:4326', bbox: [lon - d, lat - d, lon + d, lat + d].join(','), width: '101', height: '101', x: '50', y: '50',
    info_format: 'text/plain', feature_count: '5',
  });
  const txt = await fetch(`${LOSMASSE_WMS}?${params}`).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); });
  // NGU svarer med «løsmassetypeNavn = '…'» – les det feltet direkte (beskrivelsesfeltene nevner ofte «morene»)
  const named = txt.match(/l(?:ø|o)smassetypeNavn\s*=\s*'([^']*)'/i)?.[1]?.trim();
  const vals = named ? [named] : [...txt.matchAll(/(?:navn|type)\w*\s*=\s*'([^']*)'/gi)].map(m => m[1]);
  const type = vals.find(v => /moren|avsetning|torv|myr|fjell|forvitring|fyll|skred|breelv|elve|hav|strand|innsj|vind|organisk|steinbre|ur\b/i.test(v)) || null;
  if (!type && !/Feature/i.test(txt)) return { type: null, moraine: null };
  return { type, moraine: type ? /moren/i.test(type) : null };
}
const posKey = p => `${p.lat.toFixed(5)},${p.lon.toFixed(5)}`;
async function checkSite(p) {
  const at = posKey(p);
  let site;
  try {
    const r = await losmasseAt(p.lat, p.lon);
    site = { type: r.type, moraine: r.moraine, checked: Date.now(), at };
  } catch {
    site = { type: null, moraine: null, failed: true, at }; // «at» må være med, ellers sjekkes det i ring uten nett
  }
  if (posKey(p) === at) p.site = site; // punktet kan være flyttet mens vi ventet
  return p.site;
}
const siteFresh = p => !!p.site && !p.site.failed && p.site.at === posKey(p);

// Avstand til nærmeste kjørbare veg (selve veglinjen). null = vegnettet her er ikke hentet.
const roadCache = new WeakMap();
const carRoad = s => PROFILES.bil.allow(s) && !FERRY_TYPES.has(s.typeVeg);
function roadDist(p) {
  if (!state.loaded.some(b => b.contains([p.lat, p.lon]))) return null;
  const key = `${posKey(p)}|${state.segments.size}`;
  const hit = roadCache.get(p);
  if (hit?.key === key) return hit.d;
  let d = Infinity;
  for (const s of state.segments.values()) {
    const c = s.coords;
    if (Math.abs(c[0][0] - p.lat) > 0.1 || Math.abs(c[0][1] - p.lon) > 0.25 || !carRoad(s)) continue;
    for (let i = 1; i < c.length; i++) d = Math.min(d, pointSegDist(p.lat, p.lon, c[i - 1][0], c[i - 1][1], c[i][0], c[i][1]));
  }
  roadCache.set(p, { key, d });
  return d;
}

// Finn morene: NGUs løsmassekart hentes som ett bilde rundt punktet, og fargene leses av.
// Da finnes det nøyaktig nærmeste stedet, også i små lommer, med én forespørsel i stedet for flere hundre.
const MORAINE_RGB = [{ rgb: [191, 255, 135], thick: false }, { rgb: [135, 255, 97], thick: true }]; // NGUs farger: tynt / sammenhengende
const M_PX = 5; // meter per piksel
async function moraineImage(E, N, R) {
  const n = Math.round(2 * R / M_PX);
  const params = new URLSearchParams({
    service: 'WMS', version: '1.1.1', request: 'GetMap', layers: 'Losmasser_fullzoom', styles: '', srs: 'EPSG:25833',
    bbox: [E - R, N - R, E + R, N + R].join(','), width: n, height: n, format: 'image/png', transparent: 'true',
  });
  const res = await fetch(`${LOSMASSE_WMS}?${params}`);
  if (!res.ok || !/^image\//.test(res.headers.get('content-type') || '')) throw new Error('Fikk ikke hentet løsmassekartet');
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(await createImageBitmap(await res.blob()), 0, 0);
  return { n, px: x.getImageData(0, 0, n, n).data };
}
// Piksler nærmere veg enn anbefalt (vegene tegnes som brede streker)
function roadMask(E, N, R, n) {
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.lineWidth = 2 * (MIN_ROAD_M + 5) / M_PX; x.lineCap = x.lineJoin = 'round';
  x.beginPath();
  const at = ([la, lo]) => { const [e, nn] = toUTM(la, lo); return [(e - E + R) / M_PX, (N + R - nn) / M_PX]; };
  const [cLat, cLon] = toLL(E, N);
  for (const s of state.segments.values()) {
    if (Math.abs(s.coords[0][0] - cLat) > 0.1 || Math.abs(s.coords[0][1] - cLon) > 0.25 || !carRoad(s)) continue;
    s.coords.forEach((q, i) => { const [a, b] = at(q); if (i) x.lineTo(a, b); else x.moveTo(a, b); });
  }
  x.stroke();
  return x.getImageData(0, 0, n, n).data;
}
// Ren funksjon: klassifisert bilde + vegmaske → forslag [{ i, j, r, a, thick }]
function pickMoraine(px, n, mask, margin = 3) {
  const cls = new Uint8Array(n * n);
  for (let k = 0; k < cls.length; k++) {
    const o = k * 4;
    if (px[o + 3] < 200) continue;
    MORAINE_RGB.forEach((m, t) => { if (Math.abs(px[o] - m.rgb[0]) + Math.abs(px[o + 1] - m.rgb[1]) + Math.abs(px[o + 2] - m.rgb[2]) <= 9) cls[k] = t + 1; });
  }
  // Summert areal: hele ruten rundt pikselen (15 m til hver side) må være morene, så forslaget ikke ligger på en grense
  const S = new Int32Array((n + 1) * (n + 1));
  for (let j = 0; j < n; j++) for (let i = 0, row = 0; i < n; i++) { row += cls[j * n + i] ? 1 : 0; S[(j + 1) * (n + 1) + i + 1] = S[j * (n + 1) + i + 1] + row; }
  const full = (2 * margin + 1) ** 2, mid = (n - 1) / 2;
  const best = new Map(); // himmelretning + dekke → nærmeste
  for (let j = margin; j < n - margin; j++) for (let i = margin; i < n - margin; i++) {
    const k = j * n + i;
    if (!cls[k] || mask?.[k * 4 + 3]) continue;
    const r = Math.hypot(i - mid, j - mid) * M_PX;
    if (r > (n / 2) * M_PX) continue;
    const a = (Math.atan2(i - mid, mid - j) * 180 / Math.PI + 360) % 360;
    const key = `${Math.round(a / 45) % 8}|${cls[k]}`;
    if (best.get(key)?.r <= r) continue;
    const i0 = i - margin, i1 = i + margin + 1, j0 = j - margin, j1 = j + margin + 1, w = n + 1;
    if (S[j1 * w + i1] - S[j0 * w + i1] - S[j1 * w + i0] + S[j0 * w + i0] < full) continue;
    best.set(key, { i, j, r, a, thick: cls[k] === 2 });
  }
  const all = [...best.values()].sort((x, y) => x.r - y.r);
  if (!all.length) return [];
  // 1) nærmeste, 2) nærmeste sammenhengende dekke, 3) nærmeste i en tydelig annen retning
  const out = [all[0]];
  const th = all.find(h => h.thick);
  if (th && !out.includes(th)) out.push(th);
  const apart = (x, y) => Math.abs(((x.a - y.a + 540) % 360) - 180);
  for (const h of all) { if (out.length >= 3) break; if (!out.includes(h) && out.every(o => apart(o, h) >= 60)) out.push(h); }
  return out.sort((x, y) => x.r - y.r);
}
async function findMoraineNear(p) {
  const [E, N] = toUTM(p.lat, p.lon);
  for (const R of [1000, 3000]) {
    const { n, px } = await moraineImage(E, N, R);
    const known = state.loaded.some(b => b.contains([p.lat, p.lon]));
    const mask = known ? roadMask(E, N, R, n) : null;
    let picks = pickMoraine(px, n, mask);
    if (!picks.length) picks = pickMoraine(px, n, mask, 1); // bare smale felt i nærheten
    const out = [];
    for (const h of picks) {
      const [lat, lon] = toLL(E - R + (h.i + 0.5) * M_PX, N + R - (h.j + 0.5) * M_PX);
      // NGU bekrefter løsmassetypen i punktet (uten svar brukes kartfargen)
      const r = await losmasseAt(lat, lon).catch(() => null);
      if (r && r.moraine === false) continue;
      const road = roadDist({ lat, lon });
      out.push({ ...h, lat, lon, r: Math.round(h.r), dir: DIRS[Math.round(h.a / 45) % 8], type: r?.type || 'Morene', road });
    }
    if (out.length) return out;
  }
  return [];
}
const DIRS = ['nord', 'nordøst', 'øst', 'sørøst', 'sør', 'sørvest', 'vest', 'nordvest'];
const moraineText = h => `${fmtDist(h.r)} ${h.dir} · ${h.thick ? 'sammenhengende dekke' : 'tynt dekke'}${h.road != null && Number.isFinite(h.road) ? ` · ${fmtDist(h.road)} til veg` : ''}`;
let moraineMarks = null;
function showMoraineMarks(list) {
  moraineMarks?.remove();
  const mine = moraineMarks = L.layerGroup(list.map(h => L.circleMarker([h.lat, h.lon], { radius: 8, color: '#1f5130', weight: 2, fillColor: h.thick ? '#2f7d4a' : '#8cc79a', fillOpacity: .9 })
    .bindTooltip(`Morene ${moraineText(h)}`, { direction: 'top' }))).addTo(map);
  map.once('popupclose', () => setTimeout(() => mine.remove(), 6000));
}
// Punktvinduet vokser når svaret kommer: skyv kartet så toppen ikke havner bak menylinjen
const keepPopupInView = () => requestAnimationFrame(() => { const q = map._popup; if (q?.isOpen()) q._adjustPan(); });
function siteCheckBlock(p) {
  const box = el('div', 'site-box');
  const head = el('div', 'site-head');
  let tried = false;
  const recheck = () => { tried = true; head.replaceChildren(el('span', 'muted', 'Sjekker løsmasse …')); checkSite(p).then(() => { save(); render(); }); };
  const render = () => {
    box.replaceChildren(head);
    head.replaceChildren();
    if (!siteFresh(p) && !tried) { recheck(); return; }
    const s = p.site || {};
    if (s.failed || !siteFresh(p)) {
      head.append(el('span', 'muted', 'Fikk ikke sjekket løsmasse (uten nett?)'));
      const again = el('button', 'btn sm ghost', 'Prøv igjen');
      again.type = 'button'; again.onclick = recheck;
      box.append(again);
    } else if (s.moraine === true) head.append(el('span', 'site-ok', `✓ ${s.type}`));
    else if (s.moraine === false) {
      head.append(el('span', 'site-bad', `⚠ Ikke morene: ${s.type}`));
      if (!p.done) {
        const find = el('button', 'btn sm ghost', 'Finn morene i nærheten');
        find.type = 'button';
        find.onclick = async () => {
          find.disabled = true; find.textContent = 'Leser løsmassekartet …';
          let list;
          try { list = await findMoraineNear(p); } catch { find.disabled = false; find.textContent = 'Fikk ikke hentet kartet – prøv igjen'; return; }
          if (!list.length) { find.textContent = 'Ingen morene innen 3 km'; return; }
          showMoraineMarks(list);
          const opts = el('div', 'site-opts');
          list.forEach((h, i) => {
            const go = el('button', `btn sm ${i ? 'ghost' : 'primary'} site-opt`);
            go.type = 'button'; go.title = h.type;
            go.append(el('b', null, `Flytt ${fmtDist(h.r)} ${h.dir}`), el('small', null, moraineText(h).split(' · ').slice(1).join(' · ')));
            go.onclick = () => { map.closePopup(); moraineMarks?.remove(); p.site = null; finishMove(p, h.lat, h.lon); };
            opts.append(go);
          });
          opts.append(el('span', 'muted small', list[0].road == null ? 'Avstand til veg er ikke sjekket – lag dagsplanen først for å få den med.' : 'Alle forslag ligger minst 50 m fra veg. Se de grønne prikkene i kartet.'));
          find.replaceWith(opts);
          keepPopupInView();
        };
        box.append(find);
      }
    } else head.append(el('span', 'muted', 'Fant ingen løsmassedata her'));
    const rd = roadDist(p);
    if (rd != null && rd < MIN_ROAD_M) box.append(el('div', 'site-bad small', `⚠ Bare ${Math.round(rd)} m fra veg – anbefalt minst ${MIN_ROAD_M} m`));
    if (p.sample || p.done) {
      const ed = el('button', 'btn sm ghost', p.sample ? `Prøvedata (${p.sample.id})` : 'Registrer prøvedata');
      ed.type = 'button';
      ed.onclick = () => { map.closePopup(); openSampleForm(p); };
      box.append(ed);
    }
    keepPopupInView();
  };
  render();
  return box;
}

// Alle punkter som ikke ligger på morene, samlet: ett forslag per punkt, velg og flytt i én omgang
async function openMoraineFix(points) {
  const d = fx.dialog('moraineDialog', 'Flytt til morene');
  const body = d.querySelector('.fd-body');
  const info = el('p', 'hint', 'Leser løsmassekartet …');
  const list = el('div', 'mf-list');
  const go = el('button', 'btn primary', 'Flytt valgte'); go.type = 'button'; go.disabled = true;
  const acts = el('div', 'fd-acts'); acts.append(go);
  body.replaceChildren(info, list, acts);
  d.showModal();
  const rows = [];
  const count = () => { const n = rows.filter(r => r.cb.checked).length; go.disabled = !n; go.textContent = n ? `Flytt ${n} punkt${n > 1 ? 'er' : ''}` : 'Flytt valgte'; };
  for (const p of points) {
    if (!d.open) return;
    info.textContent = `Leser løsmassekartet … ${rows.length + 1} av ${points.length}`;
    const hits = await findMoraineNear(p).catch(() => null);
    const row = el('div', 'mf-row');
    const cb = el('input'); cb.type = 'checkbox'; cb.checked = !!hits?.length; cb.disabled = !hits?.length; cb.onchange = count;
    const lbl = el('label', 'mf-name'); lbl.append(cb, el('b', null, p.name));
    row.append(lbl);
    let sel = null;
    if (hits?.length) { sel = el('select'); sel.setAttribute('aria-label', `Nytt sted for ${p.name}`); hits.forEach((h, i) => sel.append(new Option(moraineText(h), i))); row.append(sel); }
    else row.append(el('span', 'hint', hits ? 'Ingen morene innen 3 km' : 'Fikk ikke hentet kartet'));
    list.append(row);
    rows.push({ p, hits, cb, sel });
    count();
  }
  info.textContent = 'Velg hvilke punkter som skal flyttes. Du kan angre etterpå.';
  go.onclick = () => {
    const moved = rows.filter(r => r.cb.checked).map(r => ({ p: r.p, old: [r.p.lat, r.p.lon], h: r.hits[Number(r.sel.value)] }));
    for (const m of moved) { m.p.lat = m.h.lat; m.p.lon = m.h.lon; m.p.site = null; }
    d.close();
    const pts = moved.map(m => m.p);
    refreshAfterEdit(pts, 'Ruten er oppdatert');
    toast(`${pts.length} punkt${pts.length > 1 ? 'er' : ''} flyttet til morene`, 'info', { label: 'Angre', fn: () => {
      for (const m of moved) { [m.p.lat, m.p.lon] = m.old; m.p.site = null; }
      refreshAfterEdit(pts, 'Punktene er flyttet tilbake');
    } });
  };
}
window.siteCheckBlock = siteCheckBlock;
async function checkAllSites(points) {
  const todo = points.filter(p => !siteFresh(p));
  for (let i = 0; i < todo.length; i += 3) await Promise.all(todo.slice(i, i + 3).map(checkSite));
  if (todo.length) save();
  return todo.length;
}

// =====================================================================================
// 5. Gangtid med stigning + dagslys
// =====================================================================================
// Toblers turfunksjon: fart (km/t) etter helning; brukes som forhold mot flatt terreng
const tobler = slope => 6 * Math.exp(-3.5 * Math.abs(slope + 0.05));
async function heightsAlong(coords) {
  const n = Math.min(40, coords.length);
  const idx = [...Array(n)].map((_, i) => Math.round((i / Math.max(1, n - 1)) * (coords.length - 1)));
  const pts = idx.map(i => coords[i]);
  const q = JSON.stringify(pts.map(([la, lo]) => [Number(lo.toFixed(6)), Number(la.toFixed(6))]));
  const res = await fetch(`https://ws.geonorge.no/hoydedata/v1/punkt?koordsys=4258&geojson=false&punkter=${encodeURIComponent(q)}`).then(r => r.json());
  const zs = (res.punkter || []).map(x => x.z);
  return pts.map((c, i) => ({ lat: c[0], lon: c[1], z: zs[i] }));
}
function terrainTime(prof, forward) {
  const pts = forward ? prof : [...prof].reverse();
  let t = 0, tFlat = 0, up = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const dx = haversine(a.lat, a.lon, b.lat, b.lon);
    if (!(dx > 0) || a.z == null || b.z == null) continue;
    const dz = b.z - a.z;
    if (dz > 0) up += dz;
    t += dx / tobler(dz / dx);
    tFlat += dx / tobler(0);
  }
  return { k: tFlat > 0 ? t / tFlat : 1, up };
}
async function terrainForPlan(plan) {
  let changed = false;
  for (const s of plan.stops) {
    const w = s.walk;
    if (s.kind !== 'point' || !w?.coords?.length || w.tRound) continue;
    try {
      const prof = await heightsAlong(w.coords);
      const tin = terrainTime(prof, true), tout = terrainTime(prof, false);
      w.tRound = w.time * (tin.k + tout.k);
      w.up = Math.round(tin.up); w.down = Math.round(tout.up);
      changed = true;
    } catch { /* uten nett: flat gangtid */ }
  }
  return changed;
}
// Soloppgang og solnedgang (NOAA-formel, sekunder etter lokal midnatt)
function sunTimes(lat, lon, date = new Date()) {
  const rad = Math.PI / 180;
  const day = Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(date.getFullYear(), 0, 0)) / 864e5);
  const g = 2 * Math.PI / 365 * (day - 1);
  const eqt = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const cosH = (Math.cos(90.833 * rad) - Math.sin(lat * rad) * Math.sin(decl)) / (Math.cos(lat * rad) * Math.cos(decl));
  if (cosH > 1) return { polarNight: true };
  if (cosH < -1) return { midnightSun: true };
  const ha = Math.acos(cosH) / rad;
  const tz = -date.getTimezoneOffset();
  const rise = (720 - 4 * (lon + ha) - eqt + tz) * 60, set = (720 - 4 * (lon - ha) - eqt + tz) * 60;
  return { rise, set };
}

// =====================================================================================
// Varsler i dagsplanen: dagslys, prøvesteder, vær
// =====================================================================================
window.extraPlanWarnings = (plan, endTime, warns) => {
  const ref = plan.stops[0]?.ref;
  if (ref) {
    const sun = sunTimes(ref.lat, ref.lon);
    const start = parseClock($('startTime').value);
    if (sun.polarNight) warns.append(el('div', 'warn', 'Mørketid: sola står ikke opp i dag. Ta med hodelykt.'));
    else if (sun.set != null) {
      const info = el('div', 'warn info', `☀ Dagslys ${fmtClock(sun.rise)}–${fmtClock(sun.set)}`);
      if (endTime > sun.set + 1800) {
        info.className = 'warn';
        info.textContent = `🌙 Mørkt fra ca. ${fmtClock(sun.set + 1800)} – beregnet hjemkomst ${fmtClock(endTime)}. Start tidligere eller ta med hodelykt.`;
      } else if (start < sun.rise - 1800) info.textContent += ` · du starter før det er lyst`;
      warns.append(info);
    }
  }
  const pts = plan.stops.filter(s => s.kind === 'point').map(s => s.ref);
  const bad = pts.filter(p => !p.done && siteFresh(p) && p.site.moraine === false);
  if (bad.length) {
    const w = el('div', 'warn warn-col');
    const fix = el('button', 'btn sm ghost', 'Finn morene for alle');
    fix.type = 'button';
    fix.onclick = () => openMoraineFix(bad);
    w.append(el('span', null, `${bad.length} prøvested${bad.length > 1 ? 'er' : ''} ligger ikke på morene: ${bad.map(p => p.name).join(', ')}.`), fix);
    warns.append(w);
  }
  const near = pts.filter(p => { const r = p.done ? null : roadDist(p); return r != null && r < MIN_ROAD_M; });
  if (near.length) warns.append(el('div', 'warn', `${near.length} prøvested${near.length > 1 ? 'er' : ''} ligger nærmere enn ${MIN_ROAD_M} m fra veg: ${near.map(p => p.name).join(', ')}.`));
  const up = plan.stops.reduce((a, s) => a + (s.walk?.up || 0) + (s.walk?.down || 0), 0);
  if (up > 0) warns.append(el('div', 'warn info', `⛰ Gangtid inkluderer stigning: ca. ${up} høydemeter opp totalt`));
  const tok = String(Math.random());
  warns.dataset.wx = tok;
  weatherBlock(plan).then(w => { if (w && warns.dataset.wx === tok) warns.prepend(w); });
};
window.afterPlan = async plan => {
  if (!plan) return;
  const pts = plan.stops.filter(s => s.kind === 'point').map(s => s.ref);
  const [terr, sites] = await Promise.all([terrainForPlan(plan), checkAllSites(pts)]);
  if ((terr || sites) && state.plan === plan) renderPlan();
};

// =====================================================================================
// 8. Vær (MET/Yr) for dagens område – neste tre døgn
// =====================================================================================
const wxCache = new Map();
const WX_ICON = { clearsky: '☀', fair: '🌤', partlycloudy: '⛅', cloudy: '☁', fog: '🌫', rain: '🌧', lightrain: '🌦', heavyrain: '🌧', sleet: '🌨', snow: '❄', lightsnow: '🌨', heavysnow: '❄', thunder: '⛈' };
const wxIcon = code => { const c = String(code || '').replace(/_(day|night|polartwilight)$/, ''); return WX_ICON[c] || WX_ICON[Object.keys(WX_ICON).find(k => c.includes(k))] || '·'; };
async function forecast(lat, lon) {
  const key = `${lat.toFixed(2)},${lon.toFixed(2)}`;
  const hit = wxCache.get(key);
  if (hit && Date.now() - hit.t < 3600e3) return hit.data;
  const data = await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${lat.toFixed(3)}&lon=${lon.toFixed(3)}`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
  wxCache.set(key, { t: Date.now(), data });
  return data;
}
async function weatherBlock(plan) {
  const pts = plan.stops.filter(s => s.kind === 'point').map(s => s.ref); // samme midtpunkt som ved «Klargjør hele turen»
  if (!pts.length) return null;
  const lat = pts.reduce((a, p) => a + p.lat, 0) / pts.length, lon = pts.reduce((a, p) => a + p.lon, 0) / pts.length;
  let data;
  try { data = await forecast(lat, lon); } catch { return null; }
  const days = new Map();
  for (const ts of data.properties?.timeseries || []) {
    const d = new Date(ts.time);
    const k = d.toDateString();
    if (!days.has(k)) days.set(k, { d, tmin: Infinity, tmax: -Infinity, rain: 0, wind: 0, sym: null });
    const o = days.get(k), det = ts.data.instant.details;
    o.tmin = Math.min(o.tmin, det.air_temperature); o.tmax = Math.max(o.tmax, det.air_temperature);
    o.wind = Math.max(o.wind, det.wind_speed || 0);
    o.rain += ts.data.next_1_hours?.details?.precipitation_amount || 0;
    if (!o.sym && d.getHours() >= 11) o.sym = ts.data.next_6_hours?.summary?.symbol_code || ts.data.next_1_hours?.summary?.symbol_code;
  }
  const box = el('div', 'wx-strip');
  box.title = 'Værvarsel fra Meteorologisk institutt (Yr) for dagens område';
  const names = ['I dag', 'I morgen'];
  [...days.values()].slice(0, 3).forEach((o, i) => {
    const c = el('div', 'wx-day');
    c.append(el('b', null, names[i] || o.d.toLocaleDateString('nb-NO', { weekday: 'short' })),
      el('span', 'wx-ic', wxIcon(o.sym)),
      el('span', null, `${Math.round(o.tmin)}° / ${Math.round(o.tmax)}°`),
      el('small', null, `${o.rain.toFixed(1).replace('.', ',')} mm · ${Math.round(o.wind)} m/s`));
    box.append(c);
  });
  box.append(el('a', 'wx-src', 'Yr'));
  box.lastChild.href = `https://www.yr.no/nb/v%C3%A6rvarsel/daglig-tabell/${lat.toFixed(4)},${lon.toFixed(4)}`;
  box.lastChild.target = '_blank'; box.lastChild.rel = 'noopener';
  return box;
}

// =====================================================================================
// 7. Live fremdrift
// =====================================================================================
const arrived = new Set();
window.fieldCardExtra = (card, next) => {
  if (!state.myPos || !next) return;
  const p = next.ref;
  const d = haversine(state.myPos.lat, state.myPos.lon, p.lat, p.lon);
  const facts = card.querySelector('.fc-facts');
  const here = d <= Math.max(30, Math.min(60, state.myPos.acc || 0));
  // Grov tid: bil til parkering (vegfart ~50 km/t i luftlinje × 1,4) eller gange siste bit
  const wi = next.snapDist >= 30 ? walkInfo(next) : null;
  const walkIn = wi ? (wi.tRound ? wi.tRound / 2 : wi.time) : 0;
  const park = wi && state.plan ? [state.plan.g.lat[next.node], state.plan.g.lon[next.node]] : null;
  const dPark = park ? haversine(state.myPos.lat, state.myPos.lon, park[0], park[1]) : d;
  const onFoot = !here && (park ? dPark < 40 || d < dPark : d < 400);
  const drive = here || onFoot ? 0 : (dPark * 1.4) / (50 / 3.6);
  const left = here ? 0 : !onFoot ? drive + walkIn : (park && dPark < 40 ? walkIn : d / 1.1);
  // Hjemme ca.: tiden til neste prøve + resten av dagsplanen, regnet fra nå (ikke fra planlagt avreise)
  const times = state.plan ? computeTimes(state.plan) : [];
  const k = times.findIndex(t => t.stop === next);
  const end = times[times.length - 1];
  if (k >= 0 && end) {
    const now = new Date(), nowS = now.getHours() * 3600 + now.getMinutes() * 60;
    const at = nowS + left + times[k].walk / 2 + times[k].sample + ((end.stop.kind === 'home' ? end.arrive : end.depart) - times[k].depart);
    const sun = sunTimes(p.lat, p.lon);
    const dark = sun.polarNight || (sun.set != null && at > sun.set + 1800);
    facts?.append(el('span', dark ? 'fc-home late' : 'fc-home', `${end.stop.kind === 'home' ? 'Hjemme' : 'Ferdig'} ca. ${fmtClock(at)}${dark ? ' · mørkt' : ''}`));
  }
  if (here) {
    facts?.prepend(el('span', 'fc-arrived', '📍 Du er fremme'));
    card.classList.add('arrived');
    if (!arrived.has(p)) {
      arrived.add(p);
      navigator.vibrate?.([60, 60, 120]);
      toast(`Du er fremme ved ${p.name} – trykk «Tatt» når prøven er tatt`, 'info');
    }
    return;
  }
  card.classList.remove('arrived');
  const dist = facts?.querySelector('.fc-dist');
  if (dist) dist.textContent += ` · ca. ${Math.max(1, Math.round(left / 60))} min${onFoot ? ' å gå' : ''}`;
  if (wi?.up) facts?.append(el('span', null, `⛰ ${wi.up} m opp`));
};

// =====================================================================================
// 4. Grunneierlogg
// =====================================================================================
const OWNER_KEY = 'feltoppdrag-grunneiere';
const OWNER_STATUS = [['', 'Ikke kontaktet'], ['asked', 'Spurt'], ['ok', 'Tillatelse gitt'], ['key', 'Har nøkkel'], ['no', 'Avslått']];
const owners = (() => { try { return JSON.parse(localStorage.getItem(OWNER_KEY) || '{}'); } catch { return {}; } })();
const saveOwners = () => { try { localStorage.setItem(OWNER_KEY, JSON.stringify(owners)); } catch { /* full lagring */ } };
window.ownerRefused = b => owners[b.id]?.status === 'no';
function ownerControls(b, compact) {
  const o = owners[b.id] || {};
  const wrap = el('div', compact ? 'owner-row compact' : 'owner-row');
  const st = el('select');
  for (const [v, t] of OWNER_STATUS) st.append(new Option(t, v));
  st.value = o.status || '';
  const note = el('input');
  note.placeholder = 'Notat (navn, telefon, avtale …)';
  note.value = o.note || '';
  const upd = () => {
    const was = owners[b.id]?.status || '';
    owners[b.id] = { status: st.value, note: note.value.trim(), updated: Date.now(), addr: b.addr || '', lat: b.lat, lon: b.lon };
    saveOwners();
    if (st.value === 'key' && !state.keys.has(b.id)) {
      state.keys.add(b.id); save(); drawBarriers?.();
    } else if (was === 'key' && st.value !== 'key') { state.keys.delete(b.id); save(); drawBarriers?.(); }
    // Nøkkel eller avslag endrer hvor man kan kjøre
    if (was !== st.value && ['key', 'no'].some(v => v === was || v === st.value) && state.plan) {
      toast(st.value === 'no' ? 'Ruten bør gå utenom denne bommen' : 'Dette kan endre ruten', 'info', { label: 'Oppdater ruten', fn: () => { document.getElementById('ownerDialog')?.close(); map.closePopup(); replanActiveDay('Ruten er oppdatert'); } });
    }
  };
  st.onchange = upd; note.onchange = upd;
  wrap.append(st, note);
  return wrap;
}
window.ownerBlock = b => {
  const box = el('div', 'owner-box');
  box.append(el('b', null, 'Grunneierkontakt'), ownerControls(b, true));
  return box;
};
function relevantBarriers() {
  const map_ = new Map();
  const plans = [...Object.entries(state.plans || {}), ...(state.plan ? [[state.activeDay, state.plan]] : [])];
  for (const [day, plan] of plans) {
    for (const leg of plan?.legs || []) for (const x of leg.barriers || []) {
      if (x.b.cat === 'toll' || x.b.cat === 'open') continue;
      const e = map_.get(x.b.id) || { b: x.b, days: new Set() };
      e.days.add(Number(day));
      map_.set(x.b.id, e);
    }
  }
  for (const [id, o] of Object.entries(owners)) {
    if (!map_.has(id) && state.barriers.has(id)) map_.set(id, { b: state.barriers.get(id), days: new Set() });
  }
  return [...map_.values()];
}
function openOwnerLog() {
  const d = fx.dialog('ownerDialog', 'Grunneierlogg');
  const body = d.querySelector('.fd-body');
  body.replaceChildren();
  const list = relevantBarriers();
  if (!list.length) body.append(el('p', 'hint', 'Ingen bommer på rutene ennå. Lag en dagsplan (eller «Klargjør hele turen»), så dukker bommene langs rutene opp her.'));
  const done = list.filter(e => ['ok', 'key'].includes(owners[e.b.id]?.status)).length;
  if (list.length) body.append(el('p', 'hint', `${list.length} bommer langs rutene · ${done} avklart · ${list.length - done} gjenstår`));
  for (const e of list) {
    const row = el('div', 'owner-item');
    const t = el('div', 'owner-title');
    t.append(el('b', null, `${BARRIER_CAT[e.b.cat]?.label || 'Bom'}${e.b.addr ? ` · ${e.b.addr}` : ''}`),
      el('small', null, e.days.size ? [...e.days].sort().map(dayName).join(', ') : 'ikke på en rute'));
    const zoom = el('button', 'btn sm ghost', 'Vis');
    zoom.type = 'button';
    zoom.onclick = () => { d.close(); flyMap([e.b.lat, e.b.lon], 16); };
    t.append(zoom);
    const prop = el('small', 'owner-prop', 'Eiendom …');
    propertyAt(e.b.lat, e.b.lon).then(p => { prop.textContent = p ? `Eiendom ${p.gnr}/${p.bnr} · ${p.kommune || p.knr}` : 'Eiendom ukjent'; e.prop = p; }).catch(() => { prop.textContent = ''; });
    row.append(t, prop, ownerControls(e.b));
    body.append(row);
  }
  const acts = el('div', 'fd-acts');
  const csv = el('button', 'btn ghost', 'Eksporter CSV');
  csv.type = 'button';
  csv.onclick = async () => {
    const rows = [];
    for (const e of list) {
      const p = await propertyAt(e.b.lat, e.b.lon).catch(() => null);
      const o = owners[e.b.id] || {};
      rows.push([BARRIER_CAT[e.b.cat]?.label || 'Bom', e.b.addr || '', [...e.days].sort().map(dayName).join(' '),
        p ? p.kommune || p.knr : '', p ? `${p.gnr}/${p.bnr}` : '', OWNER_STATUS.find(s => s[0] === (o.status || ''))[1], o.note || '',
        e.b.lat.toFixed(6), e.b.lon.toFixed(6)]);
    }
    const head = ['bom', 'adresse', 'dager', 'kommune', 'gnr_bnr', 'status', 'notat', 'lat', 'lon'];
    fx.download(`grunneiere-${fx.stamp()}.csv`, '﻿' + [head.join(';'), ...rows.map(r => r.map(fx.csvCell).join(';'))].join('\n'), 'text/csv;charset=utf-8');
  };
  acts.append(csv);
  body.append(acts);
  d.showModal();
}

// =====================================================================================
// 6. GPX og utskrift
// =====================================================================================
function exportGpx() {
  const plan = state.plan;
  if (!plan) { toast('Lag dagsplanen først', 'warn'); return; }
  const wpt = [], trk = [];
  for (const s of plan.stops) {
    const nm = s.kind === 'home' ? `Basecamp ${s.ref.name}` : `${stopLabel(s)} ${s.ref.name}`;
    wpt.push(`<wpt lat="${s.ref.lat.toFixed(6)}" lon="${s.ref.lon.toFixed(6)}"><name>${xmlEsc(nm)}</name><sym>${s.kind === 'home' ? 'Lodging' : 'Flag, Red'}</sym></wpt>`);
    if (s.kind === 'point' && s.snapDist >= 30) {
      wpt.push(`<wpt lat="${plan.g.lat[s.node].toFixed(6)}" lon="${plan.g.lon[s.node].toFixed(6)}"><name>${xmlEsc(`P ${s.ref.name}`)}</name><sym>Parking Area</sym></wpt>`);
      const w = s.walk;
      if (w?.coords?.length) trk.push(`<trk><name>${xmlEsc(`Gange til ${s.ref.name}`)}</name><trkseg>${w.coords.map(([la, lo]) => `<trkpt lat="${la.toFixed(6)}" lon="${lo.toFixed(6)}"/>`).join('')}</trkseg></trk>`);
    }
  }
  plan.legs.forEach((l, k) => {
    if (!l.arcs?.length) return;
    const c = arcsToCoords(plan.g, l.arcs);
    trk.unshift(`<trk><name>${xmlEsc(`Etappe ${k + 1}`)}</name><trkseg>${c.map(([la, lo]) => `<trkpt lat="${la.toFixed(6)}" lon="${lo.toFixed(6)}"/>`).join('')}</trkseg></trk>`);
  });
  const gpx = `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Feltoppdrag" xmlns="http://www.topografix.com/GPX/1/1"><metadata><name>${xmlEsc(dayName(state.activeDay))}</name></metadata>${wpt.join('')}${trk.join('')}</gpx>`;
  fx.download(`${dayName(state.activeDay).replace(/\s+/g, '-')}-${fx.stamp()}.gpx`, gpx, 'application/gpx+xml');
}
function printPlan() {
  const plan = state.plan;
  if (!plan) { toast('Lag dagsplanen først', 'warn'); return; }
  const times = computeTimes(plan);
  const rows = times.map((t, k) => {
    const s = t.stop, leg = plan.legs[k];
    const wi = s.kind === 'point' && s.snapDist >= 30 ? walkInfo(s) : null;
    const nb = (leg?.barriers || []).filter(x => x.b.cat !== 'toll').map(x => `${BARRIER_CAT[x.b.cat]?.label || 'Bom'}${x.b.addr ? ` (${x.b.addr})` : ''}${owners[x.b.id]?.status ? ` – ${OWNER_STATUS.find(o => o[0] === owners[x.b.id].status)[1]}` : ''}`);
    return `<tr><td><b>${s.kind === 'home' ? 'H' : xmlEsc(stopLabel(s))}</b></td><td>${xmlEsc(s.ref.name)}<br><small>${s.ref.lat.toFixed(5)}, ${s.ref.lon.toFixed(5)}</small></td>
      <td>${fmtClock(t.arrive)}</td><td>${wi ? `P → ${fmtDist(wi.len)} gange${wi.up ? `, ↑${wi.up} m` : ''}` : (s.kind === 'point' ? 'Ved vegen' : '')}</td>
      <td>${leg ? `${fmtDist(leg.len)} · ${fmtDur(leg.time)}${nb.length ? `<br><small>⚠ ${xmlEsc(nb.join('; '))}</small>` : ''}` : ''}</td>
      <td class="chk">☐</td></tr>`;
  }).join('');
  const w = window.open('', '_blank');
  if (!w) { toast('Tillat popup-vinduer for å skrive ut', 'warn'); return; }
  w.document.write(`<!DOCTYPE html><html lang="no"><head><meta charset="utf-8"><title>${xmlEsc(dayName(state.activeDay))} – Feltoppdrag</title>
<style>body{font:13px system-ui,sans-serif;margin:24px;color:#1f1d18}h1{font-size:20px;margin:0 0 4px}p{margin:0 0 12px;color:#6b655b}
table{width:100%;border-collapse:collapse}td,th{border-bottom:1px solid #ccc;padding:6px 4px;text-align:left;vertical-align:top}th{font-size:11px;text-transform:uppercase;color:#6b655b}
small{color:#6b655b}.chk{font-size:18px;text-align:center}@media print{body{margin:10mm}}</style></head><body>
<h1>${xmlEsc(dayName(state.activeDay))} · ${new Date().toLocaleDateString('nb-NO')}</h1>
<p>Avreise ${xmlEsc($('startTime').value)} · ${plan.stops.filter(s => s.kind === 'point').length} prøver · ${fmtDist(plan.legs.reduce((a, l) => a + l.len, 0))} kjøring</p>
<table><tr><th></th><th>Sted</th><th>Ankomst</th><th>Adkomst</th><th>Videre</th><th>Tatt</th></tr>${rows}</table>
<script>setTimeout(()=>print(),300)<\/script></body></html>`);
  w.document.close();
}

// =====================================================================================
// 3. Klargjør hele turen for bruk uten nett
// =====================================================================================
async function prepareTrip() {
  const status = $('offlineStatus'), bar = $('offlineBar'), fill = $('offlineFill');
  if (!navigator.onLine) { status.textContent = 'Du må ha nett for å klargjøre turen.'; return; }
  if (!navigator.serviceWorker?.controller) { status.textContent = 'Offline-lagring er ikke klar ennå. Last siden på nytt og prøv igjen.'; return; }
  if (state.busy) return;
  const days = state.days.filter(d => state.points.some(p => p.day === d.id));
  if (!days.length) { status.textContent = 'Legg prøvepunkter på dagene først.'; return; }
  const btn = $('prepTripBtn');
  btn.disabled = true; bar.hidden = false;
  askPersist();
  const steps = days.length + 2;
  let step = 0;
  const progress = txt => { fill.style.width = `${(step++ / steps) * 100}%`; status.textContent = txt; };
  const orig = { day: state.activeDay, plan: state.plan, home: state.home };
  const routePts = {}, problems = [];
  const routeOf = pl => pl.legs.flatMap(l => (l.arcs?.length ? arcsToCoords(pl.g, l.arcs).filter((_, i) => i % 25 === 0) : []));
  state.busy = true; // ingen andre ruter lages imens
  try {
    // 1) Dagsplaner: vegnett, bommer, stengte veger og gangveier hentes og lagres for hver dag
    try {
      for (const d of days) {
        progress(`${d.name}: henter vegnett, bommer og gangveier …`);
        const ready = d.id === orig.day && orig.plan ? orig.plan : state.plans[d.id];
        if (ready && !ready.noBarriers) { routePts[d.id] = routeOf(ready); continue; }
        const wasPlanned = state.planned.has(d.id);
        state.activeDay = d.id; state.home = state.homes?.[d.id] ?? orig.home; state.plan = null;
        try {
          await makePlan({ silent: true });
          if (state.plan) {
            routePts[d.id] = routeOf(state.plan);
            if (state.plan.noBarriers) problems.push(`${d.name}: bomdata mangler`);
            if (state.plan.legs.some(l => l.unreachable)) problems.push(`${d.name}: en etappe mangler vegforbindelse`);
          } else problems.push(`${d.name}: ingen rute (mangler basecamp?)`);
        } catch { problems.push(`${d.name}: fikk ikke hentet vegnettet`); }
        // Bare dager som allerede var startet beholder planen; de andre låses ikke (dataene er lagret uansett)
        if (!wasPlanned) { state.planned.delete(d.id); delete state.plans[d.id]; }
      }
    } finally {
      state.activeDay = orig.day; state.home = orig.home; state.plan = orig.plan || state.plans[orig.day] || null;
      routeLayer.clearLayers(); arrowLayer.clearLayers(); highlightLayer.clearLayers();
      if (state.plan) drawPlan(false);
      renderHome(); renderPoints(); renderPlan(); drawBarriers(); save();
    }
    // 2) Løsmassesjekk for alle punkter (svarene lagres)
    progress('Sjekker løsmasse for alle prøvepunkter …');
    const mine = state.points.filter(p => p.day != null);
    await checkAllSites(mine);
    const noSite = mine.filter(p => !siteFresh(p)).length;
    if (noSite) problems.push(`løsmasse mangler for ${noSite} punkter`);
    // Vær for hver dag (lagres for bruk uten nett)
    for (const d of days) {
      const pts = state.points.filter(p => p.day === d.id);
      await forecast(pts.reduce((a, p) => a + p.lat, 0) / pts.length, pts.reduce((a, p) => a + p.lon, 0) / pts.length).catch(() => null);
    }
    // 3) Kartfliser for alle dagene: bare de som ikke alt er lagret, og kontrollert til slutt
    progress('Laster ned kart …');
    const urls = tripTileUrls(days, routePts).map(u => new URL(u, location.href).href);
    const missing = async () => { const have = new Set((await (await caches.open('feltoppdrag-tiles')).keys()).map(r => r.url)); return urls.filter(u => !have.has(u)); };
    let todo = await missing();
    if (todo.length > 9000 && !confirm(`Turen krever ${todo.length} nye kartfliser (ca. ${Math.round(todo.length * 18 / 1024)} MB). Fortsette?`)) { status.textContent = 'Avbrutt: kartet er ikke lastet ned, men vegnett og bommer er lagret.'; return; }
    for (let round = 0; round < 2 && todo.length; round++) {
      const queue = [...todo], total = todo.length;
      let done = 0;
      await Promise.all(Array.from({ length: 6 }, async () => {
        while (queue.length) {
          try { await fetch(queue.shift(), { mode: 'no-cors' }); } catch { /* telles under */ }
          if (++done % 20 === 0) { status.textContent = `${round ? 'Prøver på nytt' : 'Laster ned kart'} … ${done} av ${total}`; fill.style.width = `${((step - 1 + done / total) / steps) * 100}%`; }
        }
      }));
      todo = await missing();
    }
    if (todo.length) problems.push(`${todo.length} av ${urls.length} kartfliser mangler`);
    if (problems.length) {
      status.textContent = `Nesten klar: ${problems.join('; ')}. Trykk igjen for å hente resten.`;
      toast('Noe mangler for bruk uten nett – se Verktøy', 'warn');
    } else {
      status.textContent = `✓ Klar for felt: ${days.length} dag${days.length > 1 ? 'er' : ''}, ${urls.length} kartfliser, vegnett, bommer, gangveier og løsmasse er lagret.`;
      state.offlineAt = Date.now(); save();
      toast('Hele turen er klar for bruk uten nett', 'info');
    }
  } catch (err) {
    status.textContent = `Klargjøringen stoppet: ${err.message}. Prøv igjen.`;
  } finally { state.busy = false; btn.disabled = false; bar.hidden = true; }
}
function tripTileUrls(days, routePts = {}) {
  const base = map.hasLayer(grey) ? grey : topo;
  const layers = [base, losmasser, buildings].filter((l, i) => i === 0 || map.hasLayer(l));
  const urls = new Set();
  const add = (bounds, z) => {
    const r = tileRange(bounds, z);
    for (let x = r.x0; x <= r.x1; x++) for (let y = r.y0; y <= r.y1; y++) for (const l of layers) { try { urls.add(tileUrlFor(l, x, y, z)); } catch { /* */ } }
  };
  for (const d of days) {
    const pts = state.points.filter(p => p.day === d.id).map(p => [p.lat, p.lon]);
    const h = state.homes?.[d.id];
    if (h) pts.push([h.lat, h.lon]);
    pts.push(...(routePts[d.id] || []));
    const area = L.latLngBounds(pts).pad(0.12);
    for (let z = 9; z <= 14; z++) add(area, z);
    for (const p of state.points.filter(q => q.day === d.id)) add(L.latLng(p.lat, p.lon).toBounds(1200), 15), add(L.latLng(p.lat, p.lon).toBounds(800), 16);
  }
  return [...urls];
}

// =====================================================================================
// 9. Del prosjekt mellom feltlag
// =====================================================================================
function projectData() {
  return {
    format: 'feltoppdrag-prosjekt', version: APP_VERSION, exported: new Date().toISOString(),
    points: state.points.map(({ name, lat, lon, attrs, day, done, sample, site }) => ({ name, lat, lon, attrs, day, done, sample, site })),
    days: state.days, homes: state.homes, home: state.home, keys: [...state.keys], owners,
  };
}
async function shareProject() {
  const json = JSON.stringify(projectData());
  const name = `feltoppdrag-prosjekt-${fx.stamp()}.json`;
  const file = new File([json], name, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Feltoppdrag-prosjekt' }); return; } catch { /* avbrutt – last ned i stedet */ }
  }
  fx.download(name, json, 'application/json');
}
async function importProject(file) {
  let data;
  try { data = JSON.parse(await file.text()); } catch { toast('Kunne ikke lese prosjektfilen', 'warn'); return; }
  if (data?.format !== 'feltoppdrag-prosjekt' || !Array.isArray(data.points) || !Array.isArray(data.days) || !data.days.length) { toast('Dette er ikke en Feltoppdrag-prosjektfil', 'warn'); return; }
  data.points = data.points.filter(p => Number.isFinite(p.lat) && Number.isFinite(p.lon));
  const d = fx.dialog('importDialog', 'Importer prosjekt');
  const mineReg = state.points.filter(p => p.sample).length;
  const btn = (label, cls, fn) => { const b = el('button', `btn ${cls}`, label); b.type = 'button'; b.onclick = fn; return b; };
  const acts = el('div', 'fd-acts wrap');
  acts.append(btn('Avbryt', 'ghost', () => d.close()),
    btn('Erstatt alt', 'ghost', () => { if (!mineReg || confirm(`Du har ${mineReg} registrerte prøver som blir borte. Erstatte likevel?`)) applyProject(data, true); }),
    btn('Slå sammen', 'primary', () => applyProject(data, false)));
  d.querySelector('.fd-body').replaceChildren(
    el('p', null, `Punkter i filen: ${data.points.length} · dager: ${data.days.length} · registrerte prøver: ${data.points.filter(p => p.sample).length}`),
    el('p', 'hint', 'Slå sammen legger til nye punkter og beholder den nyeste utgaven av hver prøve. Erstatt alt fjerner det du har nå.'), acts);
  d.showModal();
}
// Nyeste registrering vinner når begge lag har prøvedata på samme punkt
const sampleAge = s => s?.edited || Date.parse(s?.time || '') || 0;
function applyProject(data, replace) {
  if (replace) {
    state.points = data.points.map(p => ({ ...p, xp: 0 }));
    state.days = data.days; state.homes = data.homes || {}; state.plans = {}; state.plan = null; state.planned = new Set();
    state.activeDay = state.days[0].id; state.home = state.homes[state.activeDay] || null;
  } else {
    const have = new Map(state.points.map(p => [posKey(p), p]));
    for (const p of data.points) {
      const mine = have.get(posKey(p));
      if (!mine) state.points.push({ ...p, xp: 0 });
      else {
        if (p.done) mine.done = true;
        if (p.sample && sampleAge(p.sample) > sampleAge(mine.sample)) mine.sample = p.sample;
      }
    }
    for (const x of data.days) if (!state.days.some(y => y.id === x.id)) state.days.push(x);
    for (const [k, h] of Object.entries(data.homes || {})) if (!state.homes[k]) state.homes[k] = h;
    state.home = state.homes[state.activeDay] || null;
  }
  for (const k of data.keys || []) state.keys.add(String(k));
  for (const [k, o] of Object.entries(data.owners || {})) if (replace || (o.updated || 0) > (owners[k]?.updated || 0)) owners[k] = o;
  saveOwners();
  save();
  location.reload();
}

// =====================================================================================
// Verktøy-fanen: ny seksjon «Felt»
// =====================================================================================
{
  const sec = el('section', 'card-section');
  sec.id = 'fieldSection';
  sec.innerHTML = `<h3>Felt</h3><p class="hint">Prøvedata, grunneiere, eksport og deling.</p>`;
  const btn = (id, label, onclick, cls = 'btn ghost sm') => { const b = el('button', cls, label); b.type = 'button'; b.id = id; b.onclick = onclick; return b; };
  const g1 = el('div', 'fd-grid');
  g1.append(btn('expCsv', 'Prøver som CSV', exportSamplesCsv), btn('expGeo', 'Prøver som GeoJSON', exportSamplesGeojson),
    btn('expImg', 'Bilder (ZIP)', exportPhotos), btn('ownerLogBtn', 'Grunneierlogg', openOwnerLog),
    btn('gpxBtn', 'Dagsplan som GPX', exportGpx), btn('printBtn', 'Skriv ut dagsplan', printPlan),
    btn('shareBtn', 'Del prosjekt', shareProject));
  const imp = el('input'); imp.type = 'file'; imp.accept = '.json,application/json'; imp.hidden = true;
  imp.onchange = () => { const x = imp.files[0]; imp.value = ''; if (x) importProject(x); };
  g1.append(btn('importProjBtn', 'Importer prosjekt', () => imp.click()), imp);
  sec.append(g1);
  sec.append(el('p', 'hint', 'Del prosjekt sender punkter, dager, basecamper, prøvedata og grunneierlogg som én fil (bilder følger ikke med). Det andre feltlaget åpner den med «Importer prosjekt».'));
  const app = $('appSection');
  app.after(sec);
  // «Klargjør hele turen» ved siden av den vanlige nedlastingen
  const prep = el('button', 'btn primary wide');
  prep.id = 'prepTripBtn'; prep.type = 'button';
  prep.innerHTML = '<svg class="ic" viewBox="0 0 24 24"><path d="M4 15a4 4 0 0 1 1-7.9A6 6 0 0 1 16.7 8 4.5 4.5 0 0 1 20 15.6"/><path d="M9 17l2 2 4-4"/></svg>Klargjør hele turen for offline';
  prep.onclick = prepareTrip;
  $('offlineBtn').before(prep);
}
