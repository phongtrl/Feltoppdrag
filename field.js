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
  dialog(id, title) {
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
    x.onclick = () => d.close();
    head.append(x);
    d.append(head, el('div', 'fd-body'));
    d.addEventListener('click', e => { if (e.target === d) d.close(); });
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

function openSampleForm(p) {
  const d = fx.dialog('sampleDialog', 'Registrer prøve');
  d.querySelector('h2').textContent = `Registrer prøve · ${p.name}`;
  const body = d.querySelector('.fd-body');
  body.replaceChildren();
  const s = p.sample || {};
  const field = (label, input) => { const l = el('label', 'field'); l.append(el('span', null, label), input); return l; };
  const id = el('input'); id.value = s.id || p.name;
  const hz = el('select'); for (const h of HORIZONS) hz.append(new Option(h, h)); hz.value = s.horizon || 'C';
  const depth = el('input'); depth.type = 'number'; depth.inputMode = 'numeric'; depth.min = '0'; depth.step = '5'; depth.value = s.depth ?? '';
  depth.placeholder = 'cm';
  const mat = el('select'); for (const m of MATERIALS) mat.append(new Option(m, m));
  mat.value = s.material || (p.site?.moraine ? 'Morene' : (p.site?.type ? 'Annet' : 'Morene'));
  const note = el('textarea'); note.rows = 3; note.value = s.note || ''; note.placeholder = 'Vegetasjon, fuktighet, avvik …';
  const photo = el('input'); photo.type = 'file'; photo.accept = 'image/*'; photo.multiple = true; photo.setAttribute('capture', 'environment');
  const photoInfo = el('span', 'hint', s.photos?.length ? `${s.photos.length} bilde(r) lagret` : '');
  const gps = el('p', 'hint fd-gps', 'Henter posisjon …');
  const grid = el('div', 'grid2');
  grid.append(field('Prøve-ID', id), field('Horisont', hz), field('Dybde (cm)', depth), field('Materiale', mat));
  const ph = field('Bilde', photo); ph.append(photoInfo);
  body.append(grid, field('Notat', note), ph, gps);
  // Posisjon med nøyaktighet (den ferskeste vi får i løpet av noen sekunder)
  let fix = s.gps || null;
  if (fix) gps.textContent = `GPS: ${fix.lat.toFixed(5)}, ${fix.lon.toFixed(5)} (±${Math.round(fix.acc)} m)`;
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(pos => {
      fix = { lat: pos.coords.latitude, lon: pos.coords.longitude, acc: pos.coords.accuracy };
      const off = haversine(fix.lat, fix.lon, p.lat, p.lon);
      gps.textContent = `GPS: ${fix.lat.toFixed(5)}, ${fix.lon.toFixed(5)} (±${Math.round(fix.acc)} m) · ${fmtDist(off)} fra planlagt punkt`;
      gps.classList.toggle('warn-text', off > 100);
    }, () => { if (!fix) gps.textContent = 'Fikk ikke posisjon – planlagt punkt brukes.'; }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 15000 });
  } else if (!fix) gps.textContent = 'Posisjon er ikke tilgjengelig – planlagt punkt brukes.';
  const acts = el('div', 'fd-acts');
  const skip = el('button', 'btn ghost', p.sample ? 'Avbryt' : 'Hopp over');
  const ok = el('button', 'btn primary', 'Lagre prøve');
  skip.type = ok.type = 'button';
  skip.onclick = () => d.close();
  ok.onclick = async () => {
    ok.disabled = true;
    const photos = [...(s.photos || [])];
    for (const f of photo.files) {
      const key = `${id.value.trim() || p.name}-${Date.now()}-${photos.length + 1}`;
      try { await photoDb.put(key, await shrinkPhoto(f)); photos.push(key); } catch { toast('Fikk ikke lagret bildet', 'warn'); }
    }
    p.sample = {
      id: id.value.trim() || p.name, horizon: hz.value, depth: depth.value === '' ? null : Number(depth.value),
      material: mat.value, note: note.value.trim(), photos, gps: fix, time: s.time || new Date().toISOString(),
    };
    save();
    d.close();
    toast(`Prøve ${p.sample.id} registrert`, 'info');
  };
  acts.append(skip, ok);
  body.append(acts);
  d.showModal();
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
        prove_id: s.id || p.name, punkt: p.name, dag: p.day != null ? dayName(p.day) : '',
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
async function checkSite(p) {
  try {
    const r = await losmasseAt(p.lat, p.lon);
    p.site = { ...(p.site || {}), type: r.type, moraine: r.moraine, checked: Date.now(), at: `${p.lat.toFixed(5)},${p.lon.toFixed(5)}` };
  } catch {
    p.site = { ...(p.site || {}), type: null, moraine: null, failed: true };
  }
  return p.site;
}
// Søk i ringer rundt punktet etter nærmeste morene (24 retninger, ut til 1 km)
const MORAINE_RINGS = [50, 100, 150, 200, 275, 350, 425, 500, 600, 700, 850, 1000];
async function findMoraineNear(p, onRing) {
  const cosL = Math.cos(p.lat * Math.PI / 180);
  const at = (r, a) => { const rad = a * Math.PI / 180; return { lat: p.lat + (r * Math.cos(rad)) / 111320, lon: p.lon + (r * Math.sin(rad)) / (111320 * cosL), r, a }; };
  const hits = [];
  let firstRing = null;
  for (const r of MORAINE_RINGS) {
    onRing?.(r);
    const cands = [];
    for (let a = 0; a < 360; a += 15) cands.push(at(r, a));
    const res = await Promise.all(cands.map(c => losmasseAt(c.lat, c.lon).then(x => ({ ...c, ...x })).catch(() => null)));
    hits.push(...res.filter(x => x?.moraine));
    if (hits.length && firstRing == null) firstRing = r;
    // søk 250 m videre etter første treff, så man kan velge sammenhengende morene litt lenger unna
    if (firstRing != null && r >= firstRing + 250) break;
  }
  // Ett forslag per hovedretning; sammenhengende dekke først ved lik avstand
  const thick = h => /sammenhengende/i.test(h.type) && !/usammenhengende/i.test(h.type);
  const seen = new Set(), out = [];
  hits.sort((x, y) => x.r - y.r);
  for (const h of hits) {
    const d = Math.round(h.a / 45) % 8;
    if (seen.has(d)) continue;
    seen.add(d); out.push({ ...h, dir: DIRS[d], thick: thick(h) });
  }
  // Sørg for at et sammenhengende dekke er med blant forslagene hvis det finnes
  const best = out.slice(0, 3);
  const th = hits.find(thick);
  if (th && !best.some(b => b.thick)) best[Math.min(2, best.length)] = { ...th, dir: DIRS[Math.round(th.a / 45) % 8], thick: true };
  return best;
}
const DIRS = ['nord', 'nordøst', 'øst', 'sørøst', 'sør', 'sørvest', 'vest', 'nordvest'];
let moraineMarks = null;
function showMoraineMarks(list) {
  moraineMarks?.remove();
  moraineMarks = L.layerGroup(list.map(h => L.circleMarker([h.lat, h.lon], { radius: 8, color: '#1f5130', weight: 2, fillColor: h.thick ? '#2f7d4a' : '#8cc79a', fillOpacity: .9 })
    .bindTooltip(`Morene ${h.r} m ${h.dir}`, { direction: 'top' }))).addTo(map);
  map.once('popupclose', () => setTimeout(() => { moraineMarks?.remove(); moraineMarks = null; }, 6000));
}
function siteCheckBlock(p) {
  const box = el('div', 'site-box');
  const head = el('div', 'site-head');
  const render = () => {
    box.replaceChildren(head);
    head.replaceChildren();
    const s = p.site;
    const stale = s && s.at !== `${p.lat.toFixed(5)},${p.lon.toFixed(5)}`;
    if (!s || stale) { head.append(el('span', 'muted', 'Sjekker løsmasse …')); checkSite(p).then(() => { save(); render(); }); return; }
    if (s.failed) head.append(el('span', 'muted', 'Fikk ikke sjekket løsmasse (uten nett?)'));
    else if (s.moraine === true) head.append(el('span', 'site-ok', `✓ ${s.type}`));
    else if (s.moraine === false) {
      head.append(el('span', 'site-bad', `⚠ Ikke morene: ${s.type}`));
      const find = el('button', 'btn sm ghost', 'Finn morene i nærheten');
      find.type = 'button';
      find.onclick = async () => {
        find.disabled = true;
        const list = await findMoraineNear(p, r => { find.textContent = `Søker … ${r} m`; });
        if (!list.length) { find.textContent = `Fant ingen morene innen ${MORAINE_RINGS.at(-1)} m`; return; }
        showMoraineMarks(list);
        const opts = el('div', 'site-opts');
        for (const h of list) {
          const go = el('button', 'btn sm ' + (h === list[0] ? 'primary' : 'ghost'), `${h.r} m ${h.dir}${h.thick ? ' · sammenhengende' : ''} – flytt hit`);
          go.type = 'button';
          go.title = h.type;
          go.onclick = () => { map.closePopup(); moraineMarks?.remove(); finishMove(p, h.lat, h.lon); p.site = null; };
          opts.append(go);
        }
        opts.append(el('span', 'muted small', 'Grønne prikker i kartet viser forslagene. Sjekk adkomst og avstand til veg før du flytter.'));
        find.replaceWith(opts);
      };
      box.append(find);
    } else head.append(el('span', 'muted', 'Fant ingen løsmassedata her'));
    const stop = state.plan?.stops.find(x => x.ref === p);
    if (stop && stop.snapDist < MIN_ROAD_M) box.append(el('div', 'site-bad small', `⚠ Bare ${Math.round(stop.snapDist)} m fra veg – anbefalt minst ${MIN_ROAD_M} m`));
    if (p.sample) {
      const ed = el('button', 'btn sm ghost', `Prøvedata (${p.sample.id})`);
      ed.type = 'button';
      ed.onclick = () => { map.closePopup(); openSampleForm(p); };
      box.append(ed);
    }
  };
  render();
  return box;
}
window.siteCheckBlock = siteCheckBlock;
async function checkAllSites(points) {
  const todo = points.filter(p => !p.site || p.site.at !== `${p.lat.toFixed(5)},${p.lon.toFixed(5)}`);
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
  const bad = pts.filter(p => p.site?.moraine === false);
  if (bad.length) warns.append(el('div', 'warn', `${bad.length} prøvested${bad.length > 1 ? 'er' : ''} ligger ikke på morene: ${bad.map(p => p.name).join(', ')}. Trykk på punktet for å finne morene i nærheten.`));
  const near = plan.stops.filter(s => s.kind === 'point' && s.snapDist < MIN_ROAD_M);
  if (near.length) warns.append(el('div', 'warn', `${near.length} prøvested${near.length > 1 ? 'er' : ''} ligger nærmere enn ${MIN_ROAD_M} m fra veg: ${near.map(s => s.ref.name).join(', ')}.`));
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
  if (d <= Math.max(30, Math.min(60, state.myPos.acc || 0))) {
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
  // Grov tid: bil til parkering (vegfart ~50 km/t i luftlinje × 1,4) eller gange siste bit
  const wi = next.snapDist >= 30 ? walkInfo(next) : null;
  const park = wi && state.plan ? [state.plan.g.lat[next.node], state.plan.g.lon[next.node]] : null;
  const dPark = park ? haversine(state.myPos.lat, state.myPos.lon, park[0], park[1]) : d;
  let eta;
  if (park && dPark < 40) eta = `ca. ${Math.max(1, Math.round((wi.tRound ? wi.tRound / 2 : wi.time) / 60))} min å gå`;
  else if (dPark < 1500 && !park) eta = `ca. ${Math.max(1, Math.round(d / 1.2 / 60))} min å gå`;
  else eta = `ca. ${Math.max(1, Math.round((dPark * 1.4) / (50 / 3.6) / 60 + (wi ? (wi.tRound ? wi.tRound / 2 : wi.time) / 60 : 0)))} min`;
  const dist = facts?.querySelector('.fc-dist');
  if (dist) dist.textContent += ` · ${eta}`;
  if (wi?.up) facts?.append(el('span', null, `⛰ ${wi.up} m opp`));
};

// =====================================================================================
// 4. Grunneierlogg
// =====================================================================================
const OWNER_KEY = 'feltoppdrag-grunneiere';
const OWNER_STATUS = [['', 'Ikke kontaktet'], ['asked', 'Spurt'], ['ok', 'Tillatelse gitt'], ['key', 'Har nøkkel'], ['no', 'Avslått']];
const owners = (() => { try { return JSON.parse(localStorage.getItem(OWNER_KEY) || '{}'); } catch { return {}; } })();
const saveOwners = () => { try { localStorage.setItem(OWNER_KEY, JSON.stringify(owners)); } catch { /* full lagring */ } };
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
    owners[b.id] = { status: st.value, note: note.value.trim(), updated: Date.now(), addr: b.addr || '', lat: b.lat, lon: b.lon };
    saveOwners();
    if (st.value === 'key' && !state.keys.has(b.id)) {
      state.keys.add(b.id); save(); drawBarriers?.();
      toast('Registrert som nøkkel – lag dagsplanen på nytt for å kjøre gjennom bommen', 'info');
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
  const days = state.days.filter(d => state.points.some(p => p.day === d.id));
  if (!days.length) { status.textContent = 'Legg prøvepunkter på dagene først.'; return; }
  const btn = $('prepTripBtn');
  btn.disabled = true; bar.hidden = false;
  const steps = days.length * 2 + 2;
  let step = 0;
  const progress = txt => { step++; fill.style.width = `${(step / steps) * 100}%`; status.textContent = txt; };
  const orig = { day: state.activeDay, plan: state.plan, home: state.home };
  const routePts = {};
  // 1) Dagsplaner: vegnett, bommer, stengte veger og gangveier hentes og lagres for hver dag
  for (const d of days) {
    progress(`${d.name}: henter vegnett, bommer og gangveier …`);
    if (state.plans[d.id] || (d.id === orig.day && orig.plan)) { progress(`${d.name}: allerede klar`); continue; }
    const wasPlanned = state.planned.has(d.id);
    state.activeDay = d.id; state.home = state.homes?.[d.id] || null; state.plan = null;
    try {
      await makePlan({ silent: true });
      const pl = state.plan;
      if (pl) {
        routePts[d.id] = pl.legs.flatMap(l => (l.arcs?.length ? arcsToCoords(pl.g, l.arcs).filter((_, i) => i % 25 === 0) : []));
        // Bare dager som allerede var startet beholder planen; de andre låses ikke (dataene er lagret uansett)
        if (wasPlanned) state.plans[d.id] = pl;
      }
    } catch { /* dagen hoppes over */ }
    if (!wasPlanned) state.planned.delete(d.id);
    progress(`${d.name}: ferdig`);
  }
  state.activeDay = orig.day; state.home = orig.home; state.plan = orig.plan || state.plans[orig.day] || null;
  routeLayer.clearLayers(); arrowLayer.clearLayers(); highlightLayer.clearLayers();
  if (state.plan) drawPlan(false);
  renderHome(); renderPoints(); renderPlan(); drawBarriers();
  // 2) Løsmassesjekk for alle punkter (svarene lagres)
  progress('Sjekker løsmasse for alle prøvepunkter …');
  await checkAllSites(state.points.filter(p => p.day != null)).catch(() => {});
  // 3) Kartfliser for alle dagene
  progress('Laster ned kart …');
  const urls = tripTileUrls(days, routePts);
  let done = 0;
  const queue = [...urls];
  const worker = async () => {
    while (queue.length) {
      const u = queue.shift();
      try { await fetch(u, { mode: 'no-cors' }); } catch { /* hoppes over */ }
      done++;
      if (done % 20 === 0) status.textContent = `Laster ned kart … ${done} av ${urls.length}`;
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  // Vær for hver dag (lagres for bruk uten nett)
  for (const d of days) {
    const pts = state.points.filter(p => p.day === d.id);
    if (pts.length) await forecast(pts.reduce((a, p) => a + p.lat, 0) / pts.length, pts.reduce((a, p) => a + p.lon, 0) / pts.length).catch(() => null);
  }
  btn.disabled = false; bar.hidden = true;
  status.textContent = `✓ Klar for felt: ${days.length} dager, ${urls.length} kartfliser, vegnett, bommer, gangveier og løsmasse lagret.`;
  state.offlineAt = Date.now(); save();
  toast('Hele turen er klar for bruk uten nett', 'info');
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
function importProject(file) {
  const rd = new FileReader();
  rd.onload = () => {
    let data;
    try { data = JSON.parse(rd.result); } catch { toast('Kunne ikke lese prosjektfilen', 'warn'); return; }
    if (data.format !== 'feltoppdrag-prosjekt') { toast('Dette er ikke en Feltoppdrag-prosjektfil', 'warn'); return; }
    const replace = confirm(`Prosjekt med ${data.points.length} punkter og ${data.days.length} dager.\n\nOK = erstatt det du har nå\nAvbryt = slå sammen (nye punkter legges til, prøvedata oppdateres)`);
    if (replace) {
      state.points = data.points.map(p => ({ ...p, xp: 0 }));
      state.days = data.days; state.homes = data.homes || {}; state.plans = {}; state.plan = null; state.planned = new Set();
      state.activeDay = state.days[0]?.id ?? 1; state.home = state.homes[state.activeDay] || null;
    } else {
      const key = p => `${p.lat.toFixed(5)},${p.lon.toFixed(5)}`;
      const have = new Map(state.points.map(p => [key(p), p]));
      for (const p of data.points) {
        const mine = have.get(key(p));
        if (!mine) state.points.push({ ...p, xp: 0 });
        else { if (p.done) mine.done = true; if (p.sample && !mine.sample) mine.sample = p.sample; }
      }
      for (const d of data.days) if (!state.days.some(x => x.id === d.id)) state.days.push(d);
      for (const [k, h] of Object.entries(data.homes || {})) if (!(k in state.homes)) state.homes[k] = h;
    }
    for (const k of data.keys || []) state.keys.add(String(k));
    Object.assign(owners, data.owners || {}); saveOwners();
    save();
    location.reload();
  };
  rd.readAsText(file);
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
  imp.onchange = () => imp.files[0] && importProject(imp.files[0]);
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
