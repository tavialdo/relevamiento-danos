/* Núcleo: memoria del celular, conexión con la planilla, cola de envíos y piezas de pantalla */
export const VERSION = '1.0';
export const $ = s => document.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const ls = { get(k, d = null) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } }, del(k) { try { localStorage.removeItem(k); } catch { } } };
export const uid = p => (p || '') + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const SEV = { 'Crítica': 'var(--rojo)', 'Moderada': 'var(--nar)', 'Leve': 'var(--azul)' };
export const ABIERTO = x => x.Estado !== 'Resuelto' && x.Estado !== 'Descartado';
export const nf = n => Number(n || 0).toLocaleString('es-PY');
export function hace(iso) { const m = Math.round((Date.now() - new Date(iso)) / 6e4); if (isNaN(m)) return ''; if (m < 1) return 'recién'; if (m < 60) return `hace ${m} min`; const h = Math.floor(m / 60); return h < 24 ? `hace ${h} h` : `hace ${Math.floor(h / 24)} d`; }
export const fecha = iso => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleString('es-PY', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }); };
export function dist(a, b) { const R = 6371000, r = Math.PI / 180, x = Math.sin((b.Lat - a.Lat) * r / 2) ** 2 + Math.cos(a.Lat * r) * Math.cos(b.Lat * r) * Math.sin((b.Lng - a.Lng) * r / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); }
export const metros = m => m < 1000 ? Math.round(m) + ' m' : (m / 1000).toFixed(1).replace('.', ',') + ' km';
export const lugar = a => [a.Barrio, a.Ciudad].filter(Boolean).join(', ') || a.Direccion || 'Ver en el mapa';
export const esIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const instalada = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

/* ---------- Avisos y hojas ---------- */
let tAv; export function aviso(t, mal) { const a = $('#aviso'); a.textContent = t; a.className = 'ver' + (mal ? ' mal' : ''); clearTimeout(tAv); tAv = setTimeout(() => a.className = '', mal ? 5000 : 3000); }
let alCerrar = null;
export function hoja(html, opc = {}) { const p = $('#panel'); p.innerHTML = `<button class="ib x" data-cerrar aria-label="Cerrar">✕</button>` + html; p.scrollTop = 0; $('#hoja').hidden = false; alCerrar = opc.alCerrar || null; document.body.classList.add('fijo'); return p; }
export function cerrar() { if ($('#hoja').hidden) return; $('#hoja').hidden = true; document.body.classList.remove('fijo'); const f = alCerrar; alCerrar = null; $('#panel').innerHTML = ''; if (f) f(); }
$('#hoja').addEventListener('click', e => { if (e.target.id === 'hoja' || e.target.closest('[data-cerrar]')) cerrar(); });
addEventListener('keydown', e => { if (e.key === 'Escape') cerrar(); });
export function preguntar(t, si, peligro) { return new Promise(ok => { let r = false; const p = hoja(`<h2>${esc(t)}</h2><button class="btn ${peligro ? 'rojo' : 'pri'}" id="pSi">${esc(si)}</button><button class="btn" data-cerrar>No, volver</button>`, { alCerrar: () => ok(r) }); p.querySelector('#pSi').onclick = () => { r = true; cerrar(); }; }); }
export async function ocupado(b, t, fn) { const o = b.innerHTML; b.disabled = true; b.textContent = t; try { return await fn(); } catch (e) { aviso(e.message, 1); } finally { if (b.isConnected) { b.disabled = false; b.innerHTML = o; } } }

/* ---------- Base interna (sirve sin señal) ---------- */
let DB; const lista = new Promise(res => { try { const q = indexedDB.open('relevamiento_app', 1); q.onupgradeneeded = () => { q.result.createObjectStore('cola', { keyPath: 'UID' }); q.result.createObjectStore('kv'); }; q.onsuccess = () => { DB = q.result; res(); }; q.onerror = () => res(); } catch { res(); } });
async function tx(s, m, f) { await lista; if (!DB) throw new Error('Este navegador no deja guardar datos. Salí del modo privado.'); return new Promise((ok, mal) => { const t = DB.transaction(s, m), r = f(t.objectStore(s)); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => mal(new Error('No hay espacio en el celular para guardar')); }); }
export const kv = { get: k => tx('kv', 'readonly', s => s.get(k)).catch(() => null), set: (k, v) => tx('kv', 'readwrite', s => s.put(v, k)).catch(() => { }), del: k => tx('kv', 'readwrite', s => s.delete(k)).catch(() => { }) };

/* ---------- Invitación: servidor + clave (vienen en el enlace o QR, nunca en el código público) ---------- */
export const con = () => ls.get('con');
export function leerInvitacion(txt) {
  const h = String(txt || '').split('#').pop(), q = new URLSearchParams(h), s = q.get('s'), k = q.get('k');
  if (!/^[\w-]{40,120}$/.test(s || '') || !/^\w{8,40}$/.test(k || '')) return null;
  return { s, k, c: (q.get('c') || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 12) };
}
export const enlaceInvitacion = c => { const x = con(); return location.origin + location.pathname + `#s=${x.s}&k=${x.k}` + (c ? '&c=' + c : ''); };

/* ---------- Conexión con la planilla (Apps Script) ---------- */
export async function api(f, ...a) {
  const x = con(); if (!x) throw new Error('Falta el enlace de invitación');
  if (!navigator.onLine) throw Object.assign(new Error('Sin señal'), { red: 1 });
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 90000); let j;
  try {
    const r = await fetch(window.__API || `https://script.google.com/macros/s/${x.s}/exec`, { method: 'POST', credentials: 'omit', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ k: x.k, f, a }), signal: ctl.signal });
    j = JSON.parse(await r.text());
  } catch { throw Object.assign(new Error('No se pudo conectar. Probá de nuevo en un momento.'), { red: 1 }); } finally { clearTimeout(t); }
  if (!j.ok) { const m = String(j.e || 'Error'); throw Object.assign(new Error(m.replace(/^(ACCESO|INVITACION|NO_PERMITIDO): /, '')), { srv: 1, acceso: /^ACCESO/.test(m), invit: /^INVITACION/.test(m) }); }
  return j.r;
}

/* ---------- Cola: todo se guarda primero en el celular y después se envía. Nada se borra solo. ---------- */
export const cola = () => tx('cola', 'readonly', s => s.getAll()).then(l => (l || []).sort((a, b) => a.t - b.t)).catch(() => []);
export async function encolar(it) { await tx('cola', 'readwrite', s => s.put(Object.assign({ t: Date.now(), n: 0 }, it))); pintarCola(); enviar(); }
export async function descartar(id) { await tx('cola', 'readwrite', s => s.delete(id)); pintarCola(); }
let enviando = false; const oyentes = new Set(); export const alEnviar = f => { oyentes.add(f); return () => oyentes.delete(f); };
export async function enviar(manual) {
  if (enviando || !navigator.onLine || !con()) return; enviando = true; let hechos = 0;
  try {
    for (const it of await cola()) {
      if (!manual && it.n >= 4) continue;
      try {
        const arg = Object.assign({}, it.a); if (it.tok) arg.tok = (ls.get('cuad') || {}).tok;
        if (Date.now() - it.t > 60000) arg.Offline = true;
        const r = await api(it.f, arg); await descartar(it.UID); hechos++;
        oyentes.forEach(f => { try { f(it, r); } catch { } });
      } catch (e) {
        if (e.red) break;
        it.n++; it.err = e.message; await tx('cola', 'readwrite', s => s.put(it));
      }
    }
  } finally { enviando = false; pintarCola(); }
  if (manual && hechos) aviso(`Se enviaron ${hechos}`);
}
export async function pintarCola() { const l = await cola(), b = $('#bCola'); b.hidden = !l.length; const m = l.some(x => x.err); b.classList.toggle('mal', m); b.textContent = `${l.length} sin enviar`; return l; }
export async function verCola() {
  const l = await cola(); if (!l.length) return cerrar();
  const p = hoja(`<h2>Guardado en este celular</h2><p class="sub">Se envía solo cuando hay señal. Mantené la app abierta un momento al recuperar la conexión.</p>
    <div class="filas">${l.map(x => `<div class="fila"><div><b>${esc(x.tit)}</b><small>${fecha(x.t)}</small>${x.err ? `<small class="err">No se pudo: ${esc(x.err)}</small>` : ''}</div><button class="btn chico" data-q="${esc(x.UID)}">Borrar</button></div>`).join('')}</div>
    <button class="btn pri" id="cE">Enviar ahora</button>`);
  p.querySelector('#cE').onclick = e => ocupado(e.target, 'Enviando…', async () => { if (!navigator.onLine) throw new Error('Todavía no hay señal'); await enviar(true); verCola(); });
  $$('[data-q]', p).forEach(b => b.onclick = async () => { if (await preguntar('¿Borrar esto sin enviarlo?', 'Sí, borrar', 1)) { await descartar(b.dataset.q); } verCola(); });
}

/* ---------- Ubicación ---------- */
export const pos = { Lat: null, Lng: null, acc: null, t: 0 };
export function ubicar(o = {}) { return new Promise((ok, mal) => { if (!navigator.geolocation) return mal(new Error('Este celular no da la ubicación')); navigator.geolocation.getCurrentPosition(p => { Object.assign(pos, { Lat: +p.coords.latitude.toFixed(6), Lng: +p.coords.longitude.toFixed(6), acc: Math.round(p.coords.accuracy), t: Date.now() }); ok(pos); }, e => mal(new Error(e.code === 1 ? 'Permití el acceso a la ubicación en los ajustes del celular' : 'Todavía no hay GPS')), Object.assign({ enableHighAccuracy: true, timeout: 20000, maximumAge: 5000 }, o)); }); }

/* ---------- Mapa ---------- */
export function mapa(el, c, z = 13, opc = {}) {
  const m = L.map(el, Object.assign({ zoomControl: false }, opc)).setView(c || [-25.3, -57.6], c ? z : 8);
  m.attributionControl.setPrefix('');
  const calle = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(m);
  const sat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: '© Esri' });
  L.control.layers({ 'Calles': calle, 'Satélite': sat }, null, { position: 'topright' }).addTo(m);
  setTimeout(() => { if (m._mapPane) m.invalidateSize(); }, 60); return m;
}
export const marca = (a, extra = '') => L.divIcon({ className: '', html: `<div class="mk ${ABIERTO(a) ? '' : 'ok'} ${a.Riesgo === 'Sí' && ABIERTO(a) ? 'rie' : ''} ${extra}" style="--c:${ABIERTO(a) ? SEV[a.Severidad] || 'var(--nar)' : 'var(--ver)'}"></div>`, iconSize: [22, 22], iconAnchor: [11, 11] });
export const comoLlegar = a => window.open(esIOS ? `https://maps.apple.com/?daddr=${a.Lat},${a.Lng}&dirflg=d` : `https://www.google.com/maps/dir/?api=1&destination=${a.Lat},${a.Lng}&travelmode=driving`, '_blank', 'noopener');

/* ---------- Fotos ---------- */
export function comprimir(file, firma) {
  return new Promise((ok, mal) => {
    const img = new Image(), u = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, 1280 / Math.max(img.width, img.height)), w = Math.round(img.width * k), h = Math.round(img.height * k), c = document.createElement('canvas'); c.width = w; c.height = h;
      const x = c.getContext('2d'); x.drawImage(img, 0, 0, w, h);
      const t = [new Date().toLocaleString('es-PY', { hour12: false }), pos.Lat ? `${pos.Lat}, ${pos.Lng}` : '', firma || ''].filter(Boolean).join('  ·  '), f = Math.max(13, Math.round(w / 52)), a = f * 2.1;
      x.fillStyle = 'rgba(0,0,0,.66)'; x.fillRect(0, h - a, w, a); x.fillStyle = '#ffc400'; x.font = `700 ${f}px sans-serif`; x.fillText(t, f * .7, h - a / 2 + f * .36, w - f * 1.4);
      URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', .72));
    }; img.onerror = () => { URL.revokeObjectURL(u); mal(new Error('No se pudo leer la foto')); }; img.src = u;
  });
}
const FOTOS = new Map();
export async function verFotos(ids, el, n = 4) {
  ids = String(ids || '').split(',').filter(Boolean).slice(0, n); if (!ids.length) { el.innerHTML = '<p class="sub">Sin fotos.</p>'; return; }
  if (!navigator.onLine && !ids.some(i => FOTOS.has(i))) { el.innerHTML = '<p class="sub">Las fotos se ven con señal.</p>'; return; }
  el.innerHTML = ids.map(i => `<img data-f="${esc(i)}" class="carga" alt="Foto de la falla">`).join('');
  await Promise.all(ids.map(async i => { try { if (!FOTOS.has(i)) FOTOS.set(i, await api('getFoto', i)); const im = el.querySelector(`[data-f="${CSS.escape(i)}"]`); if (im) { im.src = FOTOS.get(i); im.classList.remove('carga'); im.onclick = () => im.classList.toggle('grande'); } } catch { const im = el.querySelector(`[data-f="${CSS.escape(i)}"]`); if (im) im.remove(); } }));
}
export function blobDe(b64, tipo) { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new Blob([u], { type: tipo }); }

/* ---------- Dictado, lectura en voz alta y lector de códigos ---------- */
export function dictar(inp, b) {
  const R = window.SpeechRecognition || window.webkitSpeechRecognition; if (!R) return aviso('Usá el micrófono del teclado para dictar');
  const r = new R(); r.lang = 'es-PY'; b.classList.add('on'); r.onresult = e => { inp.value = (inp.value ? inp.value + ' ' : '') + e.results[0][0].transcript; inp.dispatchEvent(new Event('input')); }; r.onend = () => b.classList.remove('on'); r.onerror = () => aviso('No se pudo escuchar', 1); r.start();
}
export function leer(t) { if (!('speechSynthesis' in window)) return aviso('Este celular no puede leer en voz alta', 1); if (speechSynthesis.speaking) return speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'es-US'; const v = speechSynthesis.getVoices().find(v => /^es/i.test(v.lang)); if (v) { u.voice = v; u.lang = v.lang; } speechSynthesis.speak(u); }
export const script = src => new Promise((ok, mal) => { if ($(`script[src="${src}"]`)) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => mal(new Error('No se pudo cargar')); document.head.appendChild(s); });
/** Lector con la cámara en vivo: anda también en iPhone (Safari no trae lector propio) */
export async function escanear(alLeer) {
  let lector;
  const p = hoja(`<h2>Apuntá al código del medidor</h2><video id="cam" playsinline muted></video><p class="sub">Acercalo hasta que llene el recuadro. Se lee solo.</p>`, { alCerrar: () => { try { lector && lector.reset(); } catch { } } });
  try {
    await script('vendor/zxing.js'); lector = new ZXing.BrowserMultiFormatReader();
    await lector.decodeFromConstraints({ video: { facingMode: 'environment', width: { ideal: 1280 } } }, p.querySelector('#cam'), r => { if (r) { if (navigator.vibrate) navigator.vibrate(80); alLeer(r.getText()); cerrar(); aviso('Código leído'); } });
  } catch { cerrar(); aviso('No se pudo abrir la cámara. Escribí el número a mano.', 1); }
}

/* ---------- Alimentador más cercano (misma cuenta que el servidor; anda sin señal) ---------- */
const mg = lat => { const f = lat * Math.PI / 180; return [111132.92 - 559.82 * Math.cos(2 * f) + 1.175 * Math.cos(4 * f), 111412.84 * Math.cos(f) - 93.5 * Math.cos(3 * f)]; };
export async function alimentador(lat, lng, cfg) {
  let a = await kv.get('alim');
  const lejos = a && a.c ? dist({ Lat: a.c[0], Lng: a.c[1] }, { Lat: lat, Lng: lng }) > (a.km || 8) * 600 : true;
  if (cfg && cfg.alimVer && navigator.onLine && (!a || lejos || a.ver !== cfg.alimVer)) { try { a = await api('alimentadoresArea', lat, lng); await kv.set('alim', a); } catch { } }
  if (!a || !a.alims || !a.alims.length) return null;
  const g = mg(lat), my = g[0] / a.esc, mx = g[1] / a.esc, qa = lat * a.esc, qo = lng * a.esc; let mejor = null;
  for (const al of a.alims) for (const t of al.tr) {
    const q = t.p; let la = q[0], lo = q[1], ya = (la - qa) * my, xa = (lo - qo) * mx;
    for (let i = 2; i < q.length; i += 2) { la += q[i]; lo += q[i + 1]; const yb = (la - qa) * my, xb = (lo - qo) * mx, dx = xb - xa, dy = yb - ya, L2 = dx * dx + dy * dy; let u = L2 ? -(xa * dx + ya * dy) / L2 : 0; u = u < 0 ? 0 : u > 1 ? 1 : u; const d = Math.hypot(xa + u * dx, ya + u * dy); if (!mejor || d < mejor.d) mejor = { n: al.n, s: al.s || '', d }; xa = xb; ya = yb; }
  }
  if (mejor) { mejor.d = Math.round(mejor.d); mejor.dentro = mejor.d <= ((cfg && cfg.alimRadio) || 150); }
  return mejor;
}

/* ---------- WhatsApp ---------- */
export const tel = c => { let d = String(c || '').replace(/\D/g, ''); if (!d) return ''; if (d.startsWith('595')) return d; if (d[0] === '0') d = d.slice(1); return d.length >= 8 && d.length <= 10 ? '595' + d : d; };
export const whatsapp = (n, t) => window.open(`https://wa.me/${tel(n)}?text=${encodeURIComponent(t)}`, '_blank', 'noopener');

/* ---------- Título de la pantalla ---------- */
export function titulo(t, s = '') { $('#barra').hidden = false; $('#tTit').textContent = t; $('#tSub').textContent = s; }
