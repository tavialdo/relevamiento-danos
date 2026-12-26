import { $, $$, esc, ls, kv, con, leerInvitacion, enlaceInvitacion, api, enviar, pintarCola, verCola, aviso, hoja, cerrar, titulo, VERSION, esIOS, instalada, script, whatsapp } from './nucleo.js';
import { I } from './dibujos.js';
import * as reportar from './reportar.js';
import * as cuadrilla from './cuadrilla.js';
import * as despacho from './despacho.js';
import * as tablero from './tablero.js';

const RUTAS = { '': inicio, reportar: reportar.nuevo, mis: reportar.mis, cuadrilla: cuadrilla.abrir, despacho: despacho.abrir, mapa: tablero.abrir };
export let CFG = ls.get('cfg') || {};
let limpiar = null, prompt = null;
export const ir = r => { location.hash = '#/' + r; };

/* ---------- Invitación en el enlace ---------- */
function tomarInvitacion() {
  const i = leerInvitacion(location.href); if (!i) return;
  const antes = con(); ls.set('con', { s: i.s, k: i.k });
  if (antes && antes.k !== i.k) ls.del('cfg');
  if (i.c) ls.set('cuadCod', i.c);
  // En iPhone se deja el enlace completo hasta instalar: el ícono de inicio lo guarda tal cual
  if (!esIOS || instalada()) history.replaceState(null, '', location.pathname + (i.c ? '#/cuadrilla' : '#/'));
}

async function pintar() {
  cerrar(); if (limpiar) { try { limpiar(); } catch { } limpiar = null; }
  tomarInvitacion();
  const h = location.hash, r = h.startsWith('#/') ? h.slice(2).split('?')[0] : (esIOS && ls.get('cuadCod') && !ls.get('cuad') && h.includes('c=') ? 'cuadrilla' : '');
  $('#barra').hidden = true; $('#v').className = ''; scrollTo(0, 0);
  if (!con()) return conectar();
  $('#bAtras').hidden = r === '';
  limpiar = (await (RUTAS[r] || inicio)($('#v'), { cfg: CFG, ir })) || null;
}

/* ---------- Pantalla sin invitación ---------- */
function conectar() {
  $('#v').className = 'cx';
  $('#v').innerHTML = `<div class="marca">${logo()}<h1>Relevamiento<br>de daños</h1></div>
    <p>Para entrar necesitás la <b>invitación</b> que reparte Despacho: un enlace por WhatsApp o un código QR.</p>
    <label class="lbl" for="inv">Pegá acá el enlace</label><input id="inv" type="url" autocomplete="off" placeholder="https://…">
    <button class="btn pri" id="ok">Entrar</button><p class="sub">Si tenés el QR, apuntale con la cámara del celular y tocá el enlace que aparece.</p>`;
  $('#ok').onclick = () => { const i = leerInvitacion($('#inv').value); if (!i) return aviso('Ese enlace no es una invitación válida', 1); ls.set('con', { s: i.s, k: i.k }); if (i.c) ls.set('cuadCod', i.c); ir(i.c ? 'cuadrilla' : ''); pintar(); refrescar(); };
}
const logo = () => CFG.logo && /^data:image\//.test(CFG.logo) ? `<img class="logo" src="${esc(CFG.logo)}" alt="Logo institucional">` : `<img class="logo ic" src="iconos/icono.svg" alt="">`;

/* ---------- Inicio ---------- */
function inicio(v) {
  const u = ls.get('yo'), c = ls.get('cuad'), ev = (CFG.eventos || []).find(e => e.ID === CFG.eventoActivo);
  v.className = 'ini';
  v.innerHTML = `<div class="cab">${logo()}<div><h1>Relevamiento de daños</h1><small>${esc(ev ? ev.Nombre : 'Emergencia por temporal')}</small></div><button class="ib" id="tema" aria-label="Cambiar entre modo sol y modo noche">${I.sol}</button></div>
    <button class="puerta p1" data-r="reportar"><span>${I.camara}</span><b>Vi una falla</b><small>Foto, qué es y enviar</small></button>
    <div class="dos"><button class="puerta" data-r="cuadrilla"><span>${I.casco}</span><b>Soy cuadrilla</b><small>${c ? esc(c.cuadrilla.Nombre) : 'Mis trabajos'}</small></button>
    <button class="puerta" data-r="mapa"><span>${I.mapa}</span><b>Mapa en vivo</b><small>Cómo va la emergencia</small></button>
    <button class="puerta" data-r="mis"><span>${I.lista}</span><b>Mis reportes</b><small>${u ? esc(u.Nombre.split(' ')[0]) : 'Lo que cargué'}</small></button>
    <button class="puerta" data-r="despacho"><span>${I.radio}</span><b>Despacho</b><small>Con clave</small></button></div>
    <div id="inst"></div>
    <div class="acc2"><button class="btn" id="comp">${I.qr} Invitar a alguien</button><button class="btn" id="ayu">¿Cómo se usa?</button></div>
    <p class="firma">Elaborado por el Ing. Gustavo Casco · ANDE – Redes Inteligentes<br>Versión ${VERSION}</p>`;
  $$('[data-r]', v).forEach(b => b.onclick = () => ir(b.dataset.r));
  $('#tema').onclick = () => { const o = document.documentElement, osc = o.dataset.tema ? o.dataset.tema === 'noche' : matchMedia('(prefers-color-scheme:dark)').matches; o.dataset.tema = osc ? 'sol' : 'noche'; try { localStorage.setItem('tema', o.dataset.tema); } catch { } aviso(osc ? 'Modo sol' : 'Modo noche'); };
  $('#comp').onclick = () => invitar(); $('#ayu').onclick = ayuda; instalar();
}
function instalar() {
  const d = $('#inst'); if (!d || instalada()) return;
  if (esIOS) { d.innerHTML = `<button class="instalar"><b>Instalala en tu iPhone</b><small>Queda como una app y anda sin señal</small></button>`; d.firstChild.onclick = () => hoja(`<h2>Instalar en iPhone o iPad</h2><ol class="pasos"><li>Abrí este enlace en <b>Safari</b>.</li><li>Tocá el botón <b>Compartir</b> (el cuadrado con la flecha hacia arriba).</li><li>Bajá y tocá <b>Agregar a inicio</b>.</li><li>Tocá <b>Agregar</b>. Desde ahora entrá siempre por ese ícono.</li></ol>`); }
  else if (prompt) { d.innerHTML = `<button class="instalar"><b>Instalar la app</b><small>Queda en tu pantalla de inicio y anda sin señal</small></button>`; d.firstChild.onclick = async () => { prompt.prompt(); await prompt.userChoice; prompt = null; d.innerHTML = ''; }; }
}
export async function invitar(cod, nombre, cel) {
  await script('vendor/qrcode.js'); const u = enlaceInvitacion(cod), q = qrcode(0, 'M'); q.addData(u); q.make();
  const p = hoja(`<h2>${cod ? 'Acceso de ' + esc(nombre) : 'Invitar a la app'}</h2><p class="sub">${cod ? 'Con este enlace la cuadrilla entra directo a sus trabajos.' : 'Que apunte con la cámara de su celular. Sirve en Android y iPhone.'}</p><div class="qr">${q.createSvgTag({ cellSize: 6, margin: 12, scalable: true })}</div>
    <button class="btn pri" id="iW">${I.wa} Enviar por WhatsApp</button><button class="btn" id="iC">Copiar el enlace</button><p class="sub">Compartilo solo con gente de la emergencia: quien lo tenga puede cargar fallas y ver el mapa.</p>`);
  const t = `${cod ? `Acceso de *${nombre}* a sus trabajos` : 'App de relevamiento de daños'}\nTocá el enlace (Android o iPhone) e instalala cuando te lo ofrezca:\n${u}`;
  p.querySelector('#iW').onclick = () => whatsapp(cel, t); p.querySelector('#iC').onclick = () => navigator.clipboard.writeText(u).then(() => aviso('Enlace copiado'), () => aviso('No se pudo copiar', 1));
}
function ayuda() {
  hoja(`<h2>Reportar una falla</h2><ol class="pasos"><li>Tocá <b>Vi una falla</b> y sacá una foto.</li><li>Tocá el <b>dibujo</b> que más se parece a lo que ves.</li><li>Revisá el punto en el mapa y tocá <b>Enviar</b>.</li></ol>
    <div class="nota roja"><b>Nunca toques un cable caído.</b> Quedate a más de 10 metros y no dejes que nadie se acerque. Tratá todo cable en el suelo como si tuviera corriente.</div>
    <h3>¿Y si no hay señal?</h3><p>Reportá igual. Queda guardado en el celular y sale solo cuando vuelve la señal, con la app abierta. Arriba vas a ver cuántos faltan enviar.</p>
    <h3>¿Venís de apoyo?</h3><p>No hace falta ficha: al reportar por primera vez elegí tu institución y tocá «No tengo ficha».</p>`);
}

/* ---------- Conexión y arranque ---------- */
async function refrescar() { if (!con() || !navigator.onLine) return; try { const c = await api('config'), nuevo = JSON.stringify(c) !== JSON.stringify(CFG); Object.keys(CFG).forEach(k => delete CFG[k]); Object.assign(CFG, c); ls.set('cfg', c); if (nuevo && ($('#v').classList.contains('ini'))) pintar(); } catch (e) { if (e.invit) { ls.del('con'); pintar(); aviso(e.message, 1); } } }
const red = () => { const s = navigator.onLine; $('#red').className = 'red' + (s ? '' : ' no'); $('#red').textContent = s ? '' : 'Sin señal'; document.body.classList.toggle('sin', !s); };
addEventListener('hashchange', () => { const i = leerInvitacion(location.href); pintar(); if (i) refrescar(); });
addEventListener('online', () => { red(); enviar(); refrescar(); }); addEventListener('offline', red);
addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; instalar(); });
addEventListener('appinstalled', () => { prompt = null; const d = $('#inst'); if (d) d.innerHTML = ''; aviso('Instalada. Buscá el ícono en tu inicio'); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { enviar(); refrescar(); } });
$('#bAtras').onclick = () => ir(''); $('#bCola').onclick = verCola;
setInterval(enviar, 25000);
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').then(r => {
  const hay = w => { if (navigator.serviceWorker.controller) { const b = document.createElement('button'); b.className = 'act'; b.textContent = 'Hay una versión nueva. Tocá para actualizar'; b.onclick = () => { navigator.serviceWorker.addEventListener('controllerchange', () => location.reload()); w.postMessage('activar'); }; document.body.appendChild(b); } };
  if (r.waiting) hay(r.waiting);
  r.addEventListener('updatefound', () => { const w = r.installing; w.addEventListener('statechange', () => { if (w.state === 'installed') hay(w); }); });
}).catch(() => { });
red(); pintarCola(); pintar(); refrescar(); enviar();
