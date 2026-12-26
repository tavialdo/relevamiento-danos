/* Reportar una falla en 3 pasos, y "Mis reportes" */
import { $, $$, esc, ls, kv, uid, api, encolar, cola, descartar, alEnviar, aviso, hoja, cerrar, preguntar, ocupado, titulo, ubicar, pos, mapa, comprimir, dictar, escanear, alimentador, metros, lugar, hace, fecha, SEV, verFotos, whatsapp } from './nucleo.js';
import { FALLAS, dibujo, corto, I } from './dibujos.js';

const INST = ['ANDE', 'Itaipú', 'Fuerzas Armadas', 'Policía Nacional', 'Bomberos', 'Municipalidad / Gobernación', 'Voluntario / Otra'];
const NECESITA = ['Cuadrilla de línea', 'Poda de árboles', 'Grúa / hidroelevador', 'Poste nuevo', 'Transformador nuevo', 'Cambio de medidor', 'Bomberos / Municipalidad'];
const AUTO = { 'Conductor cortado / en el suelo': ['Crítica', 'Sí', 'Sin energía'], 'Poste caído': ['Crítica', 'Sí', 'Sin energía'], 'Poste quebrado / inclinado': ['Moderada', 'Sí', ''], 'Transformador dañado': ['Crítica', 'No', 'Sin energía'], 'Árbol sobre la red': ['Moderada', 'No', ''], 'Acometida cortada': ['Moderada', 'No', 'Sin energía'], 'Medidor dañado': ['Leve', 'No', ''], 'Cruceta / aislador': ['Moderada', 'No', ''], 'Fusible / seccionador': ['Moderada', 'No', 'Sin energía'], 'Alumbrado público': ['Leve', 'No', 'Normal'] };

/* ---------- Quién sos (una sola vez por celular) ---------- */
export function identificar(cfg) {
  return new Promise(ok => {
    let r = null; const u = ls.get('yo') || {}, l = (cfg.instituciones && cfg.instituciones.length) ? cfg.instituciones : INST;
    const p = hoja(`<h2>¿Quién reporta?</h2><p class="sub">Se pide una sola vez en este celular.</p>
      <label class="lbl" for="yN">Nombre y apellido</label><input id="yN" autocomplete="name" value="${esc(u.Nombre || '')}">
      <label class="lbl" for="yI">Institución</label><select id="yI">${l.map(x => `<option ${x === u.Institucion ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>
      <label class="lbl" for="yL">N.º de ficha o cédula</label><input id="yL" value="${esc(u.Legajo || '')}"><button class="lnk" id="yS">No tengo ficha, vengo de apoyo</button>
      <label class="lbl" for="yT">Celular (opcional)</label><input id="yT" type="tel" autocomplete="tel" value="${esc(u.Telefono || '')}">
      <button class="btn pri" id="yO">Listo</button>`, { alCerrar: () => ok(r) });
    p.querySelector('#yS').onclick = () => { $('#yL').value = ls.get('inv') || 'INV-' + Math.random().toString(36).slice(2, 8).toUpperCase(); ls.set('inv', $('#yL').value); if ($('#yI').value === 'ANDE' && $('#yI').options.length > 1) $('#yI').selectedIndex = $('#yI').options.length - 1; aviso('Listo. Elegí tu institución'); };
    p.querySelector('#yO').onclick = () => {
      const n = $('#yN').value.trim(), le = $('#yL').value.trim(); if (n.length < 3) return aviso('Escribí tu nombre', 1); if (!le) return aviso('Poné tu ficha o tocá «No tengo ficha»', 1);
      r = { Nombre: n, Legajo: le, Institucion: $('#yI').value, Telefono: $('#yT').value.trim() }; ls.set('yo', r);
      encolar({ UID: uid('ing-'), f: 'registrarIngreso', tit: 'Ingreso de ' + n, a: Object.assign({ FechaLocal: new Date().toISOString(), Dispositivo: 'App · ' + navigator.userAgent, Lat: pos.Lat, Lng: pos.Lng }, r) }); cerrar();
    };
  });
}

let R, mp, mk, quitar;
const nuevoR = () => ({ UID: uid('app-'), fotos: [], tipo: '', sev: '', riesgo: 'No', serv: '', Lat: null, Lng: null, acc: null, paso: 1, nec: [], d: {} });
const guardarB = () => R && kv.set('borrador', R);

export async function nuevo(v, { cfg, ir }) {
  titulo('Vi una falla'); R = (await kv.get('borrador')) || nuevoR(); if (R.paso > 1 || R.fotos.length) aviso('Seguís con el reporte que empezaste');
  if (!ls.get('yo') && !(await identificar(cfg))) { ir(''); return; }
  v.className = 'rep'; let vivo = true;
  const gps = () => ubicar().then(p => { if (!vivo || R.manual) return; R.Lat = p.Lat; R.Lng = p.Lng; R.acc = p.acc; guardarB(); if (R.paso === 3) ponerMapa(); }).catch(e => { if (vivo && !R.Lat) aviso(e.message, 1); });
  if (!R.Lat) gps(); const t = setInterval(() => { if (!R.manual && (!R.acc || R.acc > 20)) gps(); }, 12000);
  quitar = alEnviar((it, r) => { if (it.f === 'guardarRelevamiento' && $('#idR')) $('#idR').innerHTML = `Ya está en Despacho<br><b>${esc(r.id)}</b>`; });

  const paso = n => { R.paso = n; guardarB(); dibujar(); scrollTo(0, 0); };
  const cab = t => `<div class="prog" aria-label="Paso ${R.paso} de 3"><i class="on"></i><i class="${R.paso > 1 ? 'on' : ''}"></i><i class="${R.paso > 2 ? 'on' : ''}"></i></div><h1>${t}</h1>`;
  const fotosH = () => `<div class="fotos">${R.fotos.map((f, i) => `<div><img src="${f}" alt="Foto ${i + 1}"><button data-x="${i}" aria-label="Quitar foto">✕</button></div>`).join('')}</div>`;
  const alFoto = async e => { const l = [...e.target.files]; e.target.value = ''; for (const f of l) { if (R.fotos.length >= (cfg.maxFotos || 6)) { aviso('Ya llegaste al máximo de fotos', 1); break; } try { R.fotos.push(await comprimir(f, (ls.get('yo') || {}).Institucion)); } catch (x) { aviso(x.message, 1); } } guardarB(); dibujar(); };

  function dibujar() {
    if (mp) { mp.remove(); mp = null; }
    if (R.paso === 1) {
      v.innerHTML = cab('Sacá una foto de lo que ves') + `<label class="foto ${R.fotos.length ? 'mini' : ''}">${I.camara}<b>${R.fotos.length ? 'Otra foto' : 'Tocá para sacar la foto'}</b><small>De lejos, sin acercarte a los cables</small><input type="file" accept="image/*" capture="environment" id="f1"></label>${fotosH()}
        <label class="lnk">Elegir de la galería<input type="file" accept="image/*" multiple id="f2"></label>
        <div class="pie"><button class="btn pri" id="sig" ${R.fotos.length ? '' : 'disabled'}>Siguiente</button></div>`;
      $('#f1').onchange = $('#f2').onchange = alFoto; $('#sig').onclick = () => paso(2);
      $$('[data-x]', v).forEach(b => b.onclick = () => { R.fotos.splice(+b.dataset.x, 1); guardarB(); dibujar(); });
    } else if (R.paso === 2) {
      v.innerHTML = cab('¿Qué se rompió?') + `<div class="grilla">${FALLAS.map(f => `<button data-t="${esc(f[0])}" class="${R.tipo === f[0] ? 'on' : ''}">${f[2]}<b>${esc(f[1])}</b></button>`).join('')}</div><div class="pie"><button class="btn" id="ant">Atrás</button></div>`;
      $$('[data-t]', v).forEach(b => b.onclick = () => { R.tipo = b.dataset.t; const a = AUTO[R.tipo] || ['Moderada', 'No', '']; R.sev = a[0]; R.riesgo = a[1]; R.serv = a[2]; if (['Acometida cortada', 'Medidor dañado'].includes(R.tipo) && !R.d.Clientes) R.d.Clientes = 1; paso(3); });
      $('#ant').onclick = () => paso(1);
    } else {
      const seg = (k, l) => `<div class="seg" data-k="${k}">${l.map(x => `<button data-v="${esc(x[0])}" class="${R[k] === x[0] ? 'on' : ''}" style="--c:${x[2]}">${esc(x[1] || x[0])}</button>`).join('')}</div>`, d = R.d;
      v.innerHTML = cab('Revisá y enviá') + `<div class="res"><span>${dibujo(R.tipo)}</span><b>${esc(corto(R.tipo))}</b><button class="lnk" id="camb">Cambiar</button></div>
        <div id="mp" class="mp"></div><p class="gps" id="gps"></p><div id="dup"></div>
        <div class="lbl">¿Hay peligro para la gente?</div>${seg('riesgo', [['No', 'No', 'var(--ver)'], ['Sí', 'Sí, hay peligro', 'var(--rojo)']])}
        <div class="lbl">Gravedad</div>${seg('sev', [['Leve', 0, 'var(--azul)'], ['Moderada', 0, 'var(--nar)'], ['Crítica', 0, 'var(--rojo)']])}
        <details ${Object.keys(d).some(k => k !== 'Clientes' && d[k]) || R.nec.length ? 'open' : ''}><summary>Agregar más datos <small>(opcional)</small></summary>
          <div class="lbl">¿Hay luz en la zona?</div>${seg('serv', [['Sin energía', 'No hay', 'var(--rojo)'], ['Parcial', 'En partes', 'var(--nar)'], ['Normal', 'Sí hay', 'var(--ver)']])}
          <label class="lbl" for="dDes">Contá lo que ves</label><div class="con"><textarea id="dDes" rows="2" data-d="Descripcion">${esc(d.Descripcion)}</textarea><button class="ib" id="mic" aria-label="Dictar">${I.mic}</button></div>
          <label class="lbl" for="dRef">Referencia del lugar</label><input id="dRef" data-d="Referencia" placeholder="Ej.: frente a la escuela" value="${esc(d.Referencia)}">
          <label class="lbl" for="dMed">Número de medidor</label><div class="con"><input id="dMed" data-d="Medidor" value="${esc(d.Medidor)}"><button class="ib" id="esc" aria-label="Leer código de barras">${I.barra}</button></div>
          <div class="dos2"><div><label class="lbl" for="dNis">NIS</label><input id="dNis" data-d="NIS" inputmode="numeric" value="${esc(d.NIS)}"></div><div><label class="lbl" for="dCli">Clientes sin luz</label><input id="dCli" data-d="Clientes" type="number" min="0" inputmode="numeric" value="${esc(d.Clientes)}"></div></div>
          <div class="lbl">¿Qué se necesita?</div><div class="chips">${NECESITA.map(n => `<button data-n="${esc(n)}" class="${R.nec.includes(n) ? 'on' : ''}">${esc(n)}</button>`).join('')}</div></details>
        <div class="pie"><button class="btn" id="ant">Atrás</button><button class="btn pri" id="env">Enviar</button></div>`;
      $('#camb').onclick = $('#ant').onclick = () => paso(2);
      $$('.seg', v).forEach(s => s.onclick = e => { const b = e.target.closest('button'); if (!b) return; R[s.dataset.k] = b.dataset.v; $$('button', s).forEach(x => x.classList.toggle('on', x === b)); if (s.dataset.k === 'riesgo' && R.riesgo === 'Sí' && R.sev === 'Leve') aviso('Con peligro para la gente conviene marcar Crítica'); guardarB(); });
      $$('[data-d]', v).forEach(i => i.oninput = () => { d[i.dataset.d] = i.value; guardarB(); });
      $$('[data-n]', v).forEach(b => b.onclick = () => { const n = b.dataset.n; R.nec = R.nec.includes(n) ? R.nec.filter(x => x !== n) : R.nec.concat(n); b.classList.toggle('on'); guardarB(); });
      $('#mic').onclick = e => dictar($('#dDes'), e.currentTarget); $('#esc').onclick = () => escanear(t => { $('#dMed').value = d.Medidor = t; guardarB(); });
      $('#env').onclick = mandar; ponerMapa();
    }
  }
  function ponerMapa() {
    const g = $('#gps'); if (!g) return;
    if (!R.Lat) { g.innerHTML = 'Buscando el GPS… Si demora, salí a cielo abierto.'; if (!mp) { mp = mapa('mp'); mp.on('click', e => { R.manual = 1; R.Lat = +e.latlng.lat.toFixed(6); R.Lng = +e.latlng.lng.toFixed(6); R.acc = 'manual'; guardarB(); ponerMapa(); }); } return; }
    const c = [R.Lat, R.Lng]; if (!mp) mp = mapa('mp', c, 17);
    if (!mk || !mp.hasLayer(mk)) { mk = L.marker(c, { draggable: true, icon: L.divIcon({ className: '', html: '<div class="pinr"></div>', iconSize: [34, 44], iconAnchor: [17, 42] }) }).addTo(mp); mk.on('dragend', () => { const p = mk.getLatLng(); R.manual = 1; R.Lat = +p.lat.toFixed(6); R.Lng = +p.lng.toFixed(6); R.acc = 'manual'; guardarB(); ponerMapa(); }); mp.setView(c, 17); } else mk.setLatLng(c);
    if (!R.manual) mp.setView(c);
    const base = R.manual ? 'Punto puesto a mano' : `Ubicación con ± ${R.acc} m. Si no es exacto, arrastrá el pin`; g.textContent = base;
    clearTimeout(ponerMapa.t); ponerMapa.t = setTimeout(async () => {
      const Lat = R.Lat, Lng = R.Lng, a = await alimentador(Lat, Lng, cfg); if (!vivo || R.Lat !== Lat) return; R.al = a && a.dentro ? a : null; if (a && $('#gps')) $('#gps').innerHTML = `${esc(base)}<br>${a.dentro ? `Alimentador <b>${esc(a.n)}</b>${a.s ? ' · SE ' + esc(a.s) : ''}, a ${a.d} m` : `Alimentador más cercano: ${esc(a.n)}, a ${metros(a.d)}`}`;
      if (!navigator.onLine) return;
      try { const l = await api('cercanos', Lat, Lng); if (vivo && $('#dup')) $('#dup').innerHTML = l.length ? `<div class="nota"><b>Ya hay ${l.length === 1 ? 'una falla reportada' : l.length + ' fallas reportadas'} acá cerca:</b> ${l.map(x => `${esc(corto(x.TipoFalla))} a ${x.dist} m, ${hace(x.Fecha)}`).join('; ')}. Si es la misma, no hace falta repetirla.</div>` : ''; } catch { }
    }, 500);
  }
  async function mandar() {
    if (!R.Lat) return aviso('Falta la ubicación: tocá el lugar en el mapa', 1); if (!R.fotos.length) return paso(1);
    const u = ls.get('yo'), d = R.d;
    const a = { UID: R.UID, FechaLocal: new Date().toISOString(), Relevador: u.Nombre, Legajo: u.Legajo, Telefono: u.Telefono, Institucion: u.Institucion, Cuadrilla: '', Lat: R.Lat, Lng: R.Lng, Precision: R.acc, TipoFalla: R.tipo, Severidad: R.sev, Riesgo: R.riesgo, Servicio: R.serv, Clientes: Math.max(0, +d.Clientes || 0), Recursos: R.nec.join(', '), Descripcion: d.Descripcion || '', Referencia: d.Referencia || '', NIS: d.NIS || '', Medidor: d.Medidor || '', fotos: R.fotos };
    if (R.al) { a.Alimentador = R.al.n; a.Subestacion = R.al.s; a.DistAlim = R.al.d; }
    await ocupado($('#env'), 'Guardando…', async () => {
      await encolar({ UID: R.UID, f: 'guardarRelevamiento', tit: corto(R.tipo), a }); await kv.del('borrador'); if (navigator.vibrate) navigator.vibrate([60, 40, 60]);
      const pel = R.riesgo === 'Sí'; R = nuevoR(); if (mp) { mp.remove(); mp = null; }
      v.innerHTML = `<div class="listo"><div class="ok">✓</div><h1>${navigator.onLine ? 'Falla reportada' : 'Guardada en el celular'}</h1><p id="idR">${navigator.onLine ? 'Enviando a Despacho…' : 'Sale sola cuando vuelva la señal. Mantené la app abierta un momento.'}</p>${pel ? '<div class="nota roja"><b>Hay peligro para la gente.</b> No dejes que nadie se acerque a menos de 10 metros hasta que llegue la cuadrilla.</div>' : ''}
        <button class="btn pri" id="otra">Reportar otra</button><button class="btn" id="fin">Volver al inicio</button></div>`;
      $('#otra').onclick = () => { dibujar(); gps(); }; $('#fin').onclick = () => ir('');
    });
  }
  dibujar();
  return () => { vivo = false; clearInterval(t); quitar && quitar(); if (mp) { mp.remove(); mp = null; } mk = null; };
}

/* ---------- Mis reportes ---------- */
export async function mis(v, { cfg, ir }) {
  titulo('Mis reportes'); v.className = 'lis'; if (!ls.get('yo') && !(await identificar(cfg))) { ir(''); return; }
  const u = ls.get('yo'); let L = (await kv.get('mis')) || [];
  const pinta = async () => {
    const p = (await cola()).filter(x => x.f === 'guardarRelevamiento');
    v.innerHTML = `<div class="quien"><div><b>${esc(u.Nombre)}</b><small>${esc(u.Institucion)} · ${esc(u.Legajo)}</small></div><button class="btn chico" id="cu">Cambiar</button></div>
      ${p.map(x => `<div class="it pend"><span>${dibujo(x.a.TipoFalla)}</span><div><b>${esc(x.tit)}</b><small>Sin enviar · ${fecha(x.t)}</small></div></div>`).join('')}
      ${L.map(x => `<button class="it" data-i="${esc(x.ID)}" style="--c:${SEV[x.Severidad]}"><span>${dibujo(x.TipoFalla)}</span><div><b>${esc(corto(x.TipoFalla))}</b><small>${esc(lugar(x))} · ${hace(x.Fecha)}</small></div><em class="e-${esc(x.Estado.slice(0, 2))}">${esc(x.Estado)}</em></button>`).join('') || (p.length ? '' : '<p class="vacio">Todavía no reportaste fallas. Cuando lo hagas, acá vas a ver si ya las repararon.</p>')}`;
    $('#cu').onclick = async () => { if (await identificar(cfg)) { await kv.del('mis'); ir('reportar'); } };
    $$('[data-i]', v).forEach(b => b.onclick = () => ver(L.find(x => x.ID === b.dataset.i)));
  };
  const traer = async () => { try { L = await api('misRelevamientos', { Legajo: u.Legajo }); kv.set('mis', L); if (v.classList.contains('lis')) pinta(); } catch (e) { if (!e.red) aviso(e.message, 1); } };
  function ver(x) {
    const p = hoja(`<h2>${esc(corto(x.TipoFalla))}</h2><p class="sub">${esc(x.ID)} · ${fecha(x.Fecha)}</p><p><b>${esc(x.Estado)}</b>${x.Observacion ? ': ' + esc(x.Observacion) : ''}</p><p>${esc([x.Direccion || lugar(x), x.Referencia].filter(Boolean).join(' · '))}</p>${x.Descripcion ? `<p>${esc(x.Descripcion)}</p>` : ''}<div class="gal" id="g"></div>
      <button class="btn" id="mW">${I.wa} Compartir por WhatsApp</button>${['Pendiente', 'Descartado'].includes(x.Estado) ? '<button class="btn rojo" id="mE">Eliminar este reporte</button>' : ''}`);
    verFotos(x.Fotos, p.querySelector('#g'), 6);
    p.querySelector('#mW').onclick = () => whatsapp('', `*${x.TipoFalla}* (${x.Severidad})${x.Riesgo === 'Sí' ? '\n⚠️ Riesgo para personas' : ''}\n${[x.Direccion || lugar(x), x.Referencia].filter(Boolean).join(' · ')}\nhttps://www.google.com/maps?q=${x.Lat},${x.Lng}${x.Descripcion ? '\n' + x.Descripcion : ''}\n${x.ID}`);
    if (p.querySelector('#mE')) p.querySelector('#mE').onclick = async () => { if (await preguntar('¿Eliminar el reporte y sus fotos? No se puede deshacer.', 'Sí, eliminar', 1)) { try { await api('eliminarRelevamiento', { ID: x.ID, Legajo: u.Legajo }); aviso('Reporte eliminado'); traer(); } catch (e) { aviso(e.message, 1); } } };
  }
  await pinta(); traer(); const q = alEnviar(traer); return q;
}
