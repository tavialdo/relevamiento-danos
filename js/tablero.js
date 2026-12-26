/* Mapa en vivo: números, mapa y repetición de la emergencia hora por hora. Sin datos personales. */
import { $, $$, esc, kv, api, aviso, hoja, titulo, mapa, marca, SEV, ABIERTO, nf, hace, lugar, fecha, comoLlegar } from './nucleo.js';
import { dibujo, corto, I } from './dibujos.js';
export async function abrir(v) {
  titulo('Mapa en vivo'); v.className = 'tab'; let D = (await kv.get('tab')) || { lista: [] }, fil = '', mp, gr, vivo = true, encuadre = true, T = null, play = 0;
  v.innerHTML = `<div class="nums" id="n"></div><div id="m" class="mgr"></div><div class="rep2"><button class="ib" id="pl" aria-label="Reproducir la emergencia">▶</button><input type="range" id="ti" min="0" max="1000" value="1000" aria-label="Momento"><b id="tt">Ahora</b></div><div id="b"></div>`;
  mp = mapa('m'); gr = L.markerClusterGroup({ maxClusterRadius: 44, showCoverageOnHover: false }); mp.addLayer(gr); const vivoM = L.layerGroup().addTo(mp);
  const F = { criticas: ['Críticas', x => ABIERTO(x) && x.Severidad === 'Crítica', 'var(--rojo)'], peligro: ['Con peligro', x => ABIERTO(x) && x.Riesgo === 'Sí', 'var(--nar)'], abiertas: ['Abiertas', ABIERTO, 'var(--tx)'], resueltas: ['Resueltas', x => x.Estado === 'Resuelto', 'var(--ver)'] };
  const en = () => { if (T == null) return D.lista; return D.lista.filter(x => new Date(x.Fecha) <= T).map(x => x.Estado === 'Resuelto' && new Date(x.Fin) > T ? Object.assign({}, x, { Estado: 'Pendiente' }) : x); };
  function pinta() {
    const l = en(), cl = l.filter(ABIERTO).reduce((s, x) => s + x.Clientes, 0);
    $('#n').innerHTML = `<div class="gran"><b>${nf(cl)}</b><span>clientes afectados en fallas abiertas</span></div>` + Object.entries(F).map(([k, f]) => `<button data-k="${k}" class="${fil === k ? 'on' : ''}" style="--c:${f[2]}"><b>${l.filter(f[1]).length}</b><span>${f[0]}</span></button>`).join('');
    $$('[data-k]', $('#n')).forEach(b => b.onclick = () => { fil = fil === b.dataset.k ? '' : b.dataset.k; pinta(); });
    const s = fil ? l.filter(F[fil][1]) : l; gr.clearLayers(); vivoM.clearLayers(); const capa = T == null ? gr : vivoM;
    const ms = s.map(x => L.marker([x.Lat, x.Lng], { icon: marca(x), title: corto(x.TipoFalla) }).on('click', () => ver(x))); if (T == null) gr.addLayers(ms); else ms.forEach(m => m.addTo(capa));
    if (encuadre && s.length) { mp.fitBounds(s.map(x => [x.Lat, x.Lng]), { padding: [30, 30], maxZoom: 15 }); encuadre = false; }
    const barras = (t, k, f = x => x) => { const m = {}; s.forEach(x => { if (x[k]) { const o = m[x[k]] = m[x[k]] || [0, 0]; o[0]++; if (x.Estado === 'Resuelto') o[1]++; } }); const e = Object.entries(m).sort((a, b) => b[1][0] - a[1][0]).slice(0, 7), mx = e.length ? e[0][1][0] : 1; return e.length ? `<section><h2>${t}</h2>${e.map(([n, c]) => `<div class="br"><span>${esc(f(n))}</span><i style="--w:${c[0] / mx * 100}%"><u style="width:${c[1] / c[0] * 100}%"></u></i><b>${c[0]}</b></div>`).join('')}</section>` : ''; };
    if (!play) $('#b').innerHTML = s.length ? `<p class="sub">En verde, lo ya resuelto.${D.ahora ? ' Actualizado ' + hace(D.ahora) + '.' : ''}</p>` + barras('Qué se rompió', 'TipoFalla', corto) + barras('Dónde', 'Ciudad') + barras('Alimentadores más golpeados', 'Alimentador') + barras('Quiénes relevaron', 'Institucion') : '<p class="vacio">No hay fallas con este filtro.</p>';
  }
  const ver = x => { hoja(`<div class="res"><span style="color:${SEV[x.Severidad]}">${dibujo(x.TipoFalla)}</span><b>${esc(corto(x.TipoFalla))}</b></div><p><b>${esc(x.Estado)}</b> · ${esc(x.Severidad)}${x.Riesgo === 'Sí' ? ' · peligro para la gente' : ''}</p><p>${esc(lugar(x))}<br>${fecha(x.Fecha)}, ${hace(x.Fecha)}${x.Alimentador ? '<br>Alimentador ' + esc(x.Alimentador) : ''}${x.Clientes ? '<br>' + nf(x.Clientes) + ' clientes afectados' : ''}</p><button class="btn pri" id="cl">${I.ir} Cómo llegar</button>`); $('#cl').onclick = () => comoLlegar(x); };
  const rango = () => { const f = D.lista.map(x => +new Date(x.Fecha)).filter(Boolean); return [Math.min(...f) - 18e5, Date.now()]; };
  const mover = p => { if (p >= 1000) { T = null; $('#tt').textContent = 'Ahora'; } else { const [a, b] = rango(); T = new Date(a + (b - a) * p / 1000); $('#tt').textContent = fecha(T); } pinta(); };
  $('#ti').oninput = e => { parar(); mover(+e.target.value); };
  const parar = () => { clearInterval(play); play = 0; if ($('#pl')) $('#pl').textContent = '▶'; };
  $('#pl').onclick = () => { if (play) { parar(); return pinta(); } if (!D.lista.length) return aviso('Todavía no hay fallas para mostrar'); let p = 0; $('#pl').textContent = '❚❚'; play = setInterval(() => { p += 8; $('#ti').value = p; if (p >= 1000) parar(); mover(p); }, 90); };
  const traer = async () => { try { const d = await api('tablero'); if (!vivo) return; D = d; kv.set('tab', d); if (!play && T == null) pinta(); } catch (e) { if (!D.lista.length) $('#b').innerHTML = `<p class="vacio">${esc(e.message)}. El mapa se carga con señal.</p>`; } };
  pinta(); if (!D.lista.length) $('#b').innerHTML = '<p class="vacio">Cargando…</p>'; traer(); const t = setInterval(() => { if (!document.hidden) traer(); }, 45000);
  return () => { vivo = false; parar(); clearInterval(t); mp.stop(); mp.remove(); };
}
