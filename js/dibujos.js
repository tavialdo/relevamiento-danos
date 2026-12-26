/* Pictogramas propios de cada falla: se entienden sin leer (para gente de apoyo que no conoce la jerga) */
const p = (d, x = '') => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/>${x}</svg>`;
const rayo = (x, y, s = 1) => `<path d="M${x + 5 * s} ${y}l${-6 * s} ${9 * s}h${6 * s}l${-3 * s} ${8 * s}" class="ry"/>`;
export const FALLAS = [
  ['Conductor cortado / en el suelo', 'Cable caído', p('M8 6v36M4 12h8M40 6v36M36 12h8M12 12q6 6 6 26', '<path d="M18 38q6 5 12 1"/>' + rayo(27, 18))],
  ['Poste caído', 'Poste caído', p('M4 43h40M7 43v-8M10 37L43 27M33 21l5 15M39 19l5 15')],
  ['Poste quebrado / inclinado', 'Poste inclinado', p('M6 42h36M18 42L30 8M22 9l16 6M20 28l5 1M27 30l-4 3')],
  ['Árbol sobre la red', 'Árbol sobre la red', p('M4 43h40M9 43L23 24M3 17q18 16 42 3', '<path fill="var(--sup)" d="M22 25c-5-3-5-10 1-12 0-6 8-9 12-5 6-1 9 5 6 9 2 5-3 9-7 8-3 4-9 4-12 0z"/>')],
  ['Transformador dañado', 'Transformador', p('M14 16h20v22H14zM19 16V8M29 16V8M10 38h28M19 6v2M29 6v2', rayo(20, 19))],
  ['Medidor dañado', 'Medidor', p('M12 8h24v32H12zM18 32h12', '<circle cx="24" cy="20" r="7"/><path d="M24 20l3-4"/>')],
  ['Acometida cortada', 'Bajada a la casa', p('M8 6v36M4 12h8M12 12l8 6M26 24l4 3M26 42V28l9-7 9 7v14zM33 42v-7h5v7')],
  ['Cruceta / aislador', 'Cruceta o aislador', p('M24 6v36M8 16h32M12 16V9M36 16V9M9 9h6M33 9h6M17 24l7-8 7 8')],
  ['Fusible / seccionador', 'Fusible', p('M8 24h7M33 24h7M15 17h18v14H15z', '<path d="M18 24c3-5 5 5 7 0s3 2 5 0"/>')],
  ['Alumbrado público', 'Luz de la calle', p('M12 42V12q0-6 8-6h10M26 6h14l-3 8h-8zM30 20l-2 5M37 20l2 5M33.500 20v6')],
  ['Otro', 'Otra cosa', p('M18 18c0-4 3-6 6-6s6 2 6 6c0 5-6 5-6 10M24 35v.5')]
];
export const dibujo = t => (FALLAS.find(f => f[0] === t) || FALLAS[FALLAS.length - 1])[2];
export const corto = t => (FALLAS.find(f => f[0] === t) || [0, t])[1] || t || 'Falla';
const i = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
export const I = {
  camara: i('M4 8h3l2-3h6l2 3h3v11H4zM12 16.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7z'),
  casco: i('M3 17h18M5 17v-2a7 7 0 0 1 14 0v2M10 8.500V5h4v3.500M10 12V9M14 12V9'),
  mapa: i('M9 4L3 6.500v13L9 17l6 3 6-2.500v-13L15 7zM9 4v13M15 7v13'),
  radio: i('M7 9h10v11H7zM10 9V3M10 13h4M12 16.500v.5'),
  pin: i('M12 21s7-6.500 7-12a7 7 0 0 0-14 0c0 5.500 7 12 7 12zM12 11.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z'),
  ir: i('M3 11l18-8-8 18-2-8z'), voz: i('M4 9v6h4l5 4V5L8 9zM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11'),
  mic: i('M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3'),
  barra: i('M4 6v12M8 6v12M11 6v12M15 6v12M20 6v12M18 6v12'), sol: i('M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.500 1.500M17.500 17.500L19 19M19 5l-1.500 1.500M6.500 17.500L5 19'),
  qr: i('M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2M20 14v6h-6M17 17h.01'), lista: i('M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01'),
  caja: i('M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8'), tel: i('M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A15 15 0 0 1 4 5a1 1 0 0 1 1-1z'),
  mas: i('M12 5v14M5 12h14'), wa: i('M4 20l1.300-4A8 8 0 1 1 8 18.700zM9 9c0 4 2 6 6 6l1-2-2-1-1 1c-1-.5-2-1.500-2.500-2.500l1-1L10.500 7.500z')
};
