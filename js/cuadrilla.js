/* Cuadrilla: mis trabajos, avance con un solo botón, cierre con foto, "encontré otra falla" y stock */
import { $, $$, esc, ls, kv, uid, api, encolar, cola, alEnviar, aviso, hoja, cerrar, preguntar, ocupado, titulo, ubicar, pos, mapa, marca, comprimir, dictar, leer, dist, metros, lugar, fecha, hace, SEV, verFotos, comoLlegar } from './nucleo.js';
import { FALLAS, dibujo, corto, I } from './dibujos.js';
const ACT = ['Asignada', 'En camino', 'En reparación'], MOT = ['Falta material', 'Falta grúa / hidroelevador', 'Acceso bloqueado', 'Requiere corte programado', 'Peligro: esperar apoyo', 'Otro'];
export const selMat = (cat, id) => `<select id="${id}"><option value="">Agregar material…</option>${cat.map(m => `<option value="${esc(m.Codigo)}">${esc(m.Descripcion)}</option>`).join('')}</select>`;
/** Lista editable de materiales, compartida con Despacho */
export function editorMat(el, sel, lista, cat, info) {
  const p = () => { el.innerHTML = lista.map((m, i) => { const c = cat.find(x => x.Codigo === m.cod) || { Descripcion: m.cod, Unidad: '' }; return `<div class="mat"><div><b>${esc(c.Descripcion)}</b><small>${info ? esc(info(m.cod)) : esc(m.cod)}</small></div><button class="ib" data-m="${i}">−</button><input type="number" inputmode="decimal" min="0" step="any" value="${m.cant}" data-c="${i}" aria-label="Cantidad"><button class="ib" data-p="${i}">+</button></div>`; }).join('') || '<p class="sub">Sin materiales.</p>'; };
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.p) lista[b.dataset.p].cant++; else { const i = +b.dataset.m; if (--lista[i].cant <= 0) lista.splice(i, 1); } p(); };
  el.oninput = e => { if (e.target.dataset.c) lista[e.target.dataset.c].cant = Math.max(0, +e.target.value || 0); };
  sel.onchange = () => { const c = sel.value; sel.value = ''; if (!c) return; const x = lista.find(m => m.cod === c); x ? x.cant++ : lista.push({ cod: c, cant: 1 }); p(); }; p();
}
const campoFotos = (id, n) => `<label class="foto mini">${I.camara}<b>${n}</b><input type="file" accept="image/*" capture="environment" id="${id}"></label><div class="fotos" id="${id}L"></div>`;
function manejarFotos(id, l, firma) { const p = () => { const d = $('#' + id + 'L'); if (d) { d.innerHTML = l.map((f, i) => `<div><img src="${f}" alt=""><button data-x="${i}" aria-label="Quitar">✕</button></div>`).join(''); d.onclick = e => { const b = e.target.closest('[data-x]'); if (b) { l.splice(+b.dataset.x, 1); p(); } }; } }; $('#' + id).onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (l.length >= 4) return aviso('Hasta 4 fotos', 1); try { l.push(await comprimir(f, firma)); p(); } catch (x) { aviso(x.message, 1); } }; }

export async function abrir(v, ctx) {
  let S = ls.get('cuad'); const cod = ls.get('cuadCod');
  if (cod) { ls.del('cuadCod'); if (!S || S.cod !== cod) { S = null; } }
  if (!S) return entrar(v, ctx, cod);
  return trabajos(v, ctx, S);
}
function entrar(v, ctx, cod) {
  titulo('Soy cuadrilla'); v.className = 'cx';
  v.innerHTML = `<h1>Código de tu cuadrilla</h1><p>Te lo da Despacho por radio o WhatsApp. Se pide una sola vez en este celular.</p><input id="cod" class="cod" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(cod || '')}" aria-label="Código"><button class="btn pri" id="ok">Entrar</button>`;
  const f = () => ocupado($('#ok'), 'Verificando…', async () => { const c = $('#cod').value.trim(); if (c.length < 4) throw new Error('Escribí el código completo'); const r = await api('entrarCuadrilla', c); delete r.logo; ls.set('cuad', { cod: c.toUpperCase(), tok: r.token, cuadrilla: r.cuadrilla, permisos: r.permisos, tipos: r.tipos, mat: r.materiales, stock: r.stock }); await kv.del('trab'); limpiarYAbrir(v, ctx); });
  $('#ok').onclick = f; $('#cod').onkeydown = e => { if (e.key === 'Enter') f(); }; if (cod) f();
  return () => { if (fin) { fin(); fin = null; } };
}
let fin = null; const limpiarYAbrir = async (v, ctx) => { fin = await abrir(v, ctx); };

async function trabajos(v, { ir }, S) {
  const N = S.cuadrilla.Nombre; titulo(N, S.cuadrilla.Empresa || ''); v.className = 'cua'; let T = (await kv.get('trab')) || [], ver = 'hacer', mp, vivo = true;
  const act = () => T.filter(t => ACT.includes(t.Estado)).sort((a, b) => a.Orden - b.Orden);
  const salir = () => { ls.del('cuad'); kv.del('trab'); location.reload(); };
  const traer = async ruido => {
    if ((await cola()).some(x => x.tok)) return;            // primero sale lo pendiente, para no pisar lo que ya marcaste
    try { const r = await api('misTrabajos', N, S.tok); if ((await cola()).some(x => x.tok) || !vivo) return; const n = r.trabajos.filter(t => t.Estado === 'Asignada' && !T.some(x => x.OT === t.OT)).length; T = r.trabajos; kv.set('trab', T); if ($('#hoja').hidden) pinta(); if (n && !ruido) { aviso(n === 1 ? 'Llegó un trabajo nuevo' : `Llegaron ${n} trabajos nuevos`); if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } if (ruido) aviso('Lista al día'); }
    catch (e) { if (e.acceso) { aviso(e.message, 1); setTimeout(salir, 2500); } else if (ruido) aviso(e.message, 1); }
  };
  const ping = () => { if (document.hidden || !navigator.onLine) return; ubicar({ timeout: 9000, maximumAge: 60000 }).then(p => { api('ubicacionCuadrilla', { cuadrilla: N, tok: S.tok, lat: p.Lat, lng: p.Lng, precision: p.acc, dispositivo: 'App' }).catch(() => { }); if (vivo && $('#hoja').hidden && !mp) pinta(); }).catch(() => { }); };

  function pinta() {
    if (mp) { mp.remove(); mp = null; } const A = act(), H = T.filter(t => !ACT.includes(t.Estado));
    v.innerHTML = `<div class="seg tabs"><button data-t="hacer" class="${ver === 'hacer' ? 'on' : ''}">Por hacer (${A.length})</button><button data-t="mapa" class="${ver === 'mapa' ? 'on' : ''}">Mapa</button><button data-t="hechos" class="${ver === 'hechos' ? 'on' : ''}">Cerrados</button></div>
      ${ver === 'mapa' ? '<div id="mc" class="mgr"></div>' : ver === 'hechos' ? (H.map(t => `<button class="it" data-h="${esc(t.OT)}"><span>${dibujo((t.averia || {}).TipoFalla)}</span><div><b>${esc(corto((t.averia || {}).TipoFalla))}</b><small>${esc(lugar(t.averia || {}))} · ${fecha(t.Fin || t.Actualizada)}</small></div><em class="${t.Estado === 'Resuelta' ? 'e-Re' : 'e-Pe'}">${esc(t.Estado)}</em></button>`).join('') || '<p class="vacio">Acá aparece lo que cerraste en los últimos 2 días.</p>') : A.length ? tarjeta(A[0], 1) + (A.length > 1 ? `<div class="lbl">Después sigue</div>` + A.slice(1).map((t, i) => `<button class="it" data-o="${esc(t.OT)}" style="--c:${SEV[(t.averia || {}).Severidad]}"><span>${dibujo((t.averia || {}).TipoFalla)}</span><div><b>${i + 2}. ${esc(corto((t.averia || {}).TipoFalla))}</b><small>${esc(lugar(t.averia || {}))}${d(t)}</small></div><em>${esc(t.Prioridad)}</em></button>`).join('') : '') : '<p class="vacio">No tenés trabajos pendientes. Cuando Despacho te asigne uno, aparece solo acá.</p>'}
      <div class="acc2">${S.permisos && S.permisos.puedeRelevar ? `<button class="btn" id="otra">${I.mas} Encontré otra falla</button>` : ''}<button class="btn" id="stk">${I.caja} Mi stock</button><button class="btn" id="act">Actualizar</button><button class="btn" id="sal">Salir</button></div>`;
    $$('[data-t]', v).forEach(b => b.onclick = () => { ver = b.dataset.t; pinta(); });
    $$('[data-o]', v).forEach(b => b.onclick = () => { const t = T.find(x => x.OT === b.dataset.o); hoja(tarjeta(t)); cablear(t, $('#panel')); });
    $$('[data-h]', v).forEach(b => b.onclick = () => { const t = T.find(x => x.OT === b.dataset.h); const p = hoja(`<h2>${esc(corto((t.averia || {}).TipoFalla))}</h2><p class="sub">${esc(t.OT)}</p><p><b>${esc(t.Estado)}</b> ${esc(t.ObsCierre || '')}</p><p>${(t.MaterialesUsados || []).map(m => `${m.cant} × ${esc((S.mat.find(x => x.Codigo === m.cod) || {}).Descripcion || m.cod)}`).join('<br>') || 'Sin materiales cargados'}</p><div class="gal" id="g"></div>`); verFotos(t.FotosCierre, p.querySelector('#g')); });
    if (ver === 'hacer' && A[0]) cablear(A[0], v);
    if ($('#otra')) $('#otra').onclick = hallazgo; $('#stk').onclick = stock; $('#act').onclick = () => traer(1); $('#sal').onclick = async () => { if (await preguntar('¿Salir de esta cuadrilla en este celular?', 'Sí, salir')) salir(); };
    if (ver === 'mapa') { const P = A.filter(t => (t.averia || {}).Lat); mp = mapa('mc', P[0] && [P[0].averia.Lat, P[0].averia.Lng]); P.forEach((t, i) => L.marker([t.averia.Lat, t.averia.Lng], { icon: L.divIcon({ className: '', html: `<div class="num" style="--c:${SEV[t.averia.Severidad]}">${i + 1}</div>`, iconSize: [30, 30] }) }).addTo(mp).on('click', () => { hoja(tarjeta(t)); cablear(t, $('#panel')); })); const pts = P.map(t => [t.averia.Lat, t.averia.Lng]); if (pos.Lat) { L.circleMarker([pos.Lat, pos.Lng], { radius: 8, color: '#fff', weight: 3, fillColor: '#2f7bf0', fillOpacity: 1 }).addTo(mp); pts.unshift([pos.Lat, pos.Lng]); } if (pts.length > 1) { L.polyline(pts, { color: '#2f7bf0', weight: 3, dashArray: '6 8' }).addTo(mp); mp.fitBounds(pts, { padding: [40, 40], maxZoom: 16 }); } }
  }
  const d = t => pos.Lat && (t.averia || {}).Lat ? ' · a ' + metros(dist(pos, t.averia)) : '';
  function tarjeta(t, prin) {
    const a = t.averia || {}, est = t.Estado;
    return `<article class="ot" style="--c:${SEV[a.Severidad] || 'var(--nar)'}"><div class="ot1"><span>${dibujo(a.TipoFalla)}</span><div><small>${prin ? 'Ahora' : esc(t.Prioridad)} · ${esc(t.Prioridad)}${d(t)}</small><h2>${esc(corto(a.TipoFalla))}</h2><p>${esc(a.Direccion || lugar(a))}</p></div></div>
      ${a.Riesgo === 'Sí' ? '<div class="nota roja"><b>Peligro para la gente.</b> Señalizá la zona antes de empezar.</div>' : ''}${t.Instrucciones ? `<div class="nota"><b>Despacho dice:</b> ${esc(t.Instrucciones)}</div>` : ''}
      <p class="dat">${[a.Referencia, a.Descripcion, a.Servicio, a.Clientes ? a.Clientes + ' clientes' : '', a.NIS ? 'NIS ' + a.NIS : '', a.Medidor ? 'Medidor ' + a.Medidor : ''].filter(Boolean).map(esc).join('<br>')}</p>
      ${(t.Materiales || []).length ? `<p class="dat"><b>Llevar:</b> ${t.Materiales.map(m => `${m.cant} × ${esc((S.mat.find(x => x.Codigo === m.cod) || {}).Descripcion || m.cod)}`).join(', ')}</p>` : ''}
      <div class="tres"><button class="btn" data-a="ir">${I.ir}Cómo llegar</button><button class="btn" data-a="fotos">${I.camara}Fotos</button><button class="btn" data-a="voz">${I.voz}Escuchar</button></div><div class="gal" data-g></div>
      <button class="btn pri gra" data-a="${est === 'Asignada' ? 'camino' : est === 'En camino' ? 'llegue' : 'fin'}">${est === 'Asignada' ? 'Voy en camino' : est === 'En camino' ? 'Llegué, empiezo' : 'Terminé el trabajo'}</button>${est === 'En reparación' ? '<button class="btn" data-a="no">No lo pude resolver</button>' : ''}</article>`;
  }
  function cablear(t, r) {
    $$('.ot [data-a]', r).forEach(b => b.onclick = () => { const a = t.averia || {}, k = b.dataset.a;
      if (k === 'ir') a.Lat ? comoLlegar(a) : aviso('Este trabajo no tiene ubicación', 1); else if (k === 'fotos') verFotos(a.Fotos, r.querySelector('[data-g]'));
      else if (k === 'voz') leer(`${corto(a.TipoFalla)}. ${a.Riesgo === 'Sí' ? 'Atención: hay peligro para la gente. ' : ''}En ${a.Direccion || lugar(a)}. ${a.Referencia || ''}. ${a.Descripcion || ''}. ${t.Instrucciones ? 'Despacho dice: ' + t.Instrucciones : ''}`);
      else if (k === 'camino') avanzar(t, 'En camino'); else if (k === 'llegue') avanzar(t, 'En reparación'); else cierre(t, k === 'fin'); });
  }
  async function avanzar(t, e, x = {}) {
    const u = Object.assign({ UID: uid('T-'), OT: t.OT, Estado: e, Cuadrilla: N, FechaLocal: new Date().toISOString(), Lat: pos.Lat || '', Lng: pos.Lng || '' }, x);
    t.Estado = e; if (e.includes('esuelta')) { t.Fin = u.FechaLocal; t.ObsCierre = u.Obs; t.MaterialesUsados = u.usados; } await encolar({ UID: u.UID, f: 'actualizarTrabajo', tok: 1, tit: `${e}: ${corto((t.averia || {}).TipoFalla)}`, a: u }); await kv.set('trab', T); cerrar(); pinta(); aviso(navigator.onLine ? 'Despacho ya lo sabe' : 'Guardado. Se avisa a Despacho cuando haya señal'); if (e === 'En camino' && (t.averia || {}).Lat) comoLlegar(t.averia);
  }
  function cierre(t, ok) {
    const us = ok ? (t.Materiales || []).map(m => ({ ...m })) : [], fo = []; let mot = '';
    const p = hoja(`<h2>${ok ? 'Cerrar el trabajo' : '¿Por qué no se pudo?'}</h2>${ok ? '' : `<div class="chips" id="mo">${MOT.map(m => `<button data-m="${esc(m)}">${esc(m)}</button>`).join('')}</div>`}
      ${campoFotos('cf', ok ? 'Foto del trabajo terminado' : 'Foto del problema')}${ok ? `<div class="lbl">Materiales que usaron</div><div id="cm"></div>${selMat(S.mat, 'cs')}` : ''}
      <label class="lbl" for="co">Observaciones</label><div class="con"><textarea id="co" rows="2"></textarea><button class="ib" id="cd" aria-label="Dictar">${I.mic}</button></div><button class="btn pri" id="ce">${ok ? 'Cerrar trabajo' : 'Avisar a Despacho'}</button>`);
    manejarFotos('cf', fo, N); if (ok) editorMat($('#cm'), $('#cs'), us, S.mat); $('#cd').onclick = e => dictar($('#co'), e.currentTarget);
    if (!ok) $('#mo').onclick = e => { const b = e.target.closest('button'); if (b) { mot = b.dataset.m; $$('button', $('#mo')).forEach(x => x.classList.toggle('on', x === b)); } };
    p.querySelector('#ce').onclick = () => { const o = $('#co').value.trim(); if (ok && !fo.length) return aviso('Sacá una foto del trabajo terminado', 1); if (!ok && !mot && !o) return aviso('Elegí el motivo', 1); ocupado($('#ce'), 'Guardando…', () => avanzar(t, ok ? 'Resuelta' : 'No resuelta', { Obs: [mot, o].filter(Boolean).join(' · '), usados: us.filter(m => m.cant > 0), fotos: fo })); };
  }
  function hallazgo() {
    const F = { fotos: [], fc: [], us: [], tipo: '', rie: 'No', sev: 'Moderada', res: false, UID: uid('H-') };
    hoja(`<h2>Encontré otra falla</h2><p class="gps" id="hg">Buscando el GPS…</p>${campoFotos('hf', 'Foto de la falla')}<div class="grilla ch">${FALLAS.map(f => `<button data-t="${esc(f[0])}">${f[2]}<b>${esc(f[1])}</b></button>`).join('')}</div>
      <div class="lbl">¿Hay peligro para la gente?</div><div class="seg" id="hr"><button data-v="No" class="on" style="--c:var(--ver)">No</button><button data-v="Sí" style="--c:var(--rojo)">Sí</button></div>
      <label class="lbl" for="hd">Descripción</label><textarea id="hd" rows="2"></textarea><div id="hx"></div><button class="btn pri" id="he">Avisar a Despacho</button>`);
    manejarFotos('hf', F.fotos, N); ubicar().then(p => { F.p = { ...p }; if ($('#hg')) $('#hg').textContent = `Ubicación con ± ${p.acc} m`; }).catch(e => { if ($('#hg')) $('#hg').textContent = e.message; });
    const extra = () => { const P = S.permisos || {}, ok = P.puedeAuto && (P.autoTipos || []).includes(F.tipo) && F.rie !== 'Sí'; if (!ok) { F.res = false; $('#hx').innerHTML = ''; return; } $('#hx').innerHTML = `<div class="lbl">¿Ya la resolviste?</div><div class="seg" id="hs"><button data-v="0" class="${F.res ? '' : 'on'}" style="--c:var(--azul)">Todavía no</button><button data-v="1" class="${F.res ? 'on' : ''}" style="--c:var(--ver)">Sí, ya está</button></div>${F.res ? campoFotos('hc', 'Foto del trabajo terminado') + `<div id="hm"></div>${selMat(S.mat, 'hq')}` : ''}`; $('#hs').onclick = e => { const b = e.target.closest('button'); if (b) { F.res = b.dataset.v === '1'; extra(); } }; if (F.res) { manejarFotos('hc', F.fc, N); editorMat($('#hm'), $('#hq'), F.us, S.mat); } };
    $$('[data-t]', $('#panel')).forEach(b => b.onclick = () => { F.tipo = b.dataset.t; $$('.grilla [data-t]', $('#panel')).forEach(x => x.classList.toggle('on', x === b)); if (/Conductor|caído|Transf/.test(F.tipo)) F.sev = 'Crítica'; extra(); });
    $('#hr').onclick = e => { const b = e.target.closest('button'); if (b) { F.rie = b.dataset.v; $$('button', $('#hr')).forEach(x => x.classList.toggle('on', x === b)); extra(); } };
    $('#he').onclick = () => { if (!F.p) return aviso('Falta la ubicación. Activá el GPS', 1); if (!F.fotos.length) return aviso('Sacá una foto de la falla', 1); if (!F.tipo) return aviso('Tocá el dibujo de la falla', 1); if (F.res && !F.fc.length) return aviso('Falta la foto del trabajo terminado', 1);
      ocupado($('#he'), 'Guardando…', async () => { await encolar({ UID: F.UID, f: 'hallazgoCuadrilla', tok: 1, tit: corto(F.tipo), a: { UID: F.UID, cuadrilla: N, Lat: F.p.Lat, Lng: F.p.Lng, Precision: F.p.acc, TipoFalla: F.tipo, Severidad: F.sev, Riesgo: F.rie, Descripcion: $('#hd').value.trim(), fotos: F.fotos, resolver: F.res, usados: F.us, fotosCierre: F.fc, FechaLocal: new Date().toISOString() } }); cerrar(); aviso('Listo. Despacho la va a ver en el mapa'); }); };
  }
  function stock() {
    const l = (S.stock || []).map(m => ({ ...m })); hoja(`<h2>Lo que llevás en el móvil</h2><p class="sub">Al cerrar un trabajo, el material se descuenta de acá.</p><div id="sm"></div>${selMat(S.mat, 'ss')}<button class="btn pri" id="sg">Guardar</button>`); editorMat($('#sm'), $('#ss'), l, S.mat);
    $('#sg').onclick = e => ocupado(e.target, 'Guardando…', async () => { const r = await api('guardarMiStock', { cuadrilla: N, tok: S.tok, items: l }); S.stock = r.stock; ls.set('cuad', S); cerrar(); aviso('Stock guardado'); });
  }
  pinta(); traer(); ping(); const t1 = setInterval(() => { if (!document.hidden) traer(); }, 45000), t2 = setInterval(ping, 180000), q = alEnviar((it, r) => { if (it.tok) { if (r && r.ignorado) aviso('Despacho ya había cambiado esa orden: ' + r.estadoActual, 1); else if (r && r.motivo) aviso(r.motivo); traer(); } });
  api('miPerfil', { cuadrilla: N, tok: S.tok }).then(r => { Object.assign(S, { cuadrilla: r.cuadrilla, permisos: r.permisos, tipos: r.tipos, mat: r.materiales, stock: r.stock }); ls.set('cuad', S); }).catch(() => { });
  return () => { vivo = false; clearInterval(t1); clearInterval(t2); q(); if (mp) mp.remove(); };
}
