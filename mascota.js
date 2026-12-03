// El muñequito de Claude Code (▐▛███▜▌) en píxeles, con los disfraces de los agentes.
// Pasado a JavaScript desde Barra Claude (Fuentes/Mascota.swift y Agentes.swift): mismas coordenadas.
// Coordenadas en "cuartos": x en columnas de ancho w; y en unidades de w desde arriba del cuerpo.

const NARANJA = '#D97757';
const TINTA = '#141413';
const AMBAR = '#FFC233';

const CUERPO = [
  '...XXXXXXXXXXXX...',
  '...XXoXXXXXXoXX...',
  '.XXXXXXXXXXXXXXXX.',
  '...XXXXXXXXXXXX...',
];

const DISFRACES = {
  general:      { nombre: { es: 'Agente', en: 'Agent', ru: 'Агент' }, prenda: 'antena' },
  explorador:   { nombre: { es: 'Explorador', en: 'Explorer', ru: 'Разведчик' }, prenda: 'lupa' },
  planificador: { nombre: { es: 'Planificador', en: 'Planner', ru: 'Планировщик' }, prenda: 'birrete' },
  finanzas:     { nombre: { es: 'Finanzas', en: 'Finance', ru: 'Финансы' }, prenda: 'gafas' },
  operaciones:  { nombre: { es: 'Operaciones', en: 'Operations', ru: 'Операции' }, prenda: 'casco' },
  tecnico:      { nombre: { es: 'Técnico', en: 'Tech', ru: 'Техник' }, prenda: 'auriculares' },
  campo:        { nombre: { es: 'Campo', en: 'Farm', ru: 'Деревня' }, prenda: 'sombrero vueltiao' },
  disenador:    { nombre: { es: 'Diseño', en: 'Design', ru: 'Дизайн' }, prenda: 'boina' },
  detective:    { nombre: { es: 'Investigador', en: 'Researcher', ru: 'Сыщик' }, prenda: 'gorro de detective' },
  seguridad:    { nombre: { es: 'Seguridad', en: 'Security', ru: 'Охрана' }, prenda: 'gorra' },
  negocios:     { nombre: { es: 'Negocios', en: 'Business', ru: 'Бизнес' }, prenda: 'corbata' },
};

/**
 * Dibuja el muñequito con la esquina superior izquierda en (ox, oy).
 * opts: color, ojos ('abiertos'|'cerrados'|'izquierda'|'derecha'), brazos (0 abajo, 1 izq, 2 der, 3 ambos),
 *       patas (0, 1, 2), disfraz (clave de DISFRACES o null), cuadro (para animaciones fijas).
 * Mide 18w de ancho y 10w de alto (más el sombrero, que sube hasta ~2.3w por encima).
 */
function dibujarMascota(ctx, ox, oy, w, opts = {}) {
  const { color = NARANJA, ojos = 'abiertos', brazos = 0, patas = 0, disfraz = null, cuadro = 0 } = opts;
  const h = w * 2;
  const celda = (c, f, col, alto = 1, desde = 0) => {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(ox + c * w), Math.round(oy + f * h + desde * h), Math.ceil(w), Math.ceil(h * alto));
  };
  const dx = ojos === 'izquierda' ? -1 : ojos === 'derecha' ? 1 : 0;
  CUERPO.forEach((linea, f) => {
    [...linea].forEach((ch, c) => {
      if (ch === '.') return;
      if ((c === 1 || c === 16) && f === 2) {
        const arriba = (c === 1 && (brazos & 1)) || (c === 16 && (brazos & 2));
        celda(c, arriba ? 1 : 2, color);
        return;
      }
      celda(c, f, color);
    });
  });
  if (disfraz) prenda(ctx, disfraz, ox, oy, w, 0, cuadro);
  for (const e of [5 + dx, 12 + dx]) {
    if (ojos === 'cerrados') celda(e, 1, TINTA, 0.25, 0.6);
    else celda(e, 1, TINTA);
  }
  for (const [c, grupo] of [[4, 1], [6, 1], [11, 2], [13, 2]]) {
    celda(c, 4, color, patas === grupo ? 0.5 : 1);
  }
  if (disfraz) prenda(ctx, disfraz, ox, oy, w, 1, cuadro);
}

function prenda(ctx, d, ox, oy, w, pasada, cuadro) {
  const r = (x, y, x2, y2, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(ox + x * w, oy + y * w, (x2 - x) * w, (y2 - y) * w);
  };
  const negro = '#141416';
  if (pasada === 0) {
    if (d === 'finanzas') {
      r(3.6, 1.3, 7.4, 4.6, 'rgba(179,224,255,0.55)');
      r(10.6, 1.3, 14.4, 4.6, 'rgba(179,224,255,0.55)');
    }
    return;
  }
  switch (d) {
    case 'general':
      r(8.7, -1.4, 9.3, 0, '#BFBFC7');
      r(8.3, -2.0, 9.7, -1.2, '#59F273');
      break;
    case 'explorador': {
      const cx = ox + 18.2 * w, cy = oy + 2.6 * w, rad = 1.6 * w;
      ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(166,235,255,0.35)'; ctx.fill();
      ctx.lineWidth = Math.max(1.1, w * 0.45); ctx.strokeStyle = '#fff'; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - rad * 0.7, cy + rad * 0.7); ctx.lineTo(ox + 16.2 * w, oy + 5.6 * w);
      ctx.lineWidth = Math.max(1.6, w * 0.65); ctx.strokeStyle = '#8C6138'; ctx.stroke();
      break;
    }
    case 'planificador':
      r(3, -1.4, 15, -0.6, negro);
      r(5, -0.6, 13, 0.5, '#29292E');
      r(8.5, -1.9, 9.5, -1.4, negro);
      r(14.4, -0.6, 14.9, 2.4, AMBAR);
      r(14.0, 2.4, 15.3, 3.2, AMBAR);
      break;
    case 'finanzas': {
      const m = 0.45;
      for (const [a, b] of [[3.6, 7.4], [10.6, 14.4]]) {
        r(a, 1.3, b, 1.3 + m, negro); r(a, 4.6 - m, b, 4.6, negro);
        r(a, 1.3, a + m, 4.6, negro); r(b - m, 1.3, b, 4.6, negro);
      }
      r(7.4, 2.2, 10.6, 2.65, negro);
      r(3.0, 2.2, 3.6, 2.65, negro); r(14.4, 2.2, 15.0, 2.65, negro);
      r(4.0, 1.75, 4.6, 2.2, 'rgba(255,255,255,0.8)');
      r(11.0, 1.75, 11.6, 2.2, 'rgba(255,255,255,0.8)');
      break;
    }
    case 'operaciones':
      r(5, -2.1, 13, -1.1, '#FFCC1A');
      r(4, -1.1, 14, 0.4, '#FFCC1A');
      r(8.5, -2.1, 9.5, 0.2, '#FFEB80');
      r(2.4, 0.2, 15.6, 1.0, '#DB9900');
      break;
    case 'tecnico': {
      const gris = '#38383F';
      r(3.4, -1.8, 14.6, -1.0, gris);
      r(2.6, -1.8, 3.4, 1.0, gris); r(14.6, -1.8, 15.4, 1.0, gris);
      r(1.6, 0.8, 3.6, 3.8, gris); r(14.4, 0.8, 16.4, 3.8, gris);
      r(2.2, 1.6, 3.0, 2.4, '#4DFF73'); r(15.0, 1.6, 15.8, 2.4, '#4DFF73');
      break;
    }
    case 'campo': {
      const crema = '#F7E8BD';
      r(5.5, -2.3, 12.5, 0, crema);
      r(5.5, -1.7, 12.5, -1.35, negro); r(5.5, -0.8, 12.5, -0.45, negro);
      r(1.0, -0.2, 17.0, 0.7, crema);
      for (let x = 1.5; x < 16.5; x += 2) r(x, 0.1, x + 0.8, 0.45, negro);
      break;
    }
    case 'disenador':
      r(4.5, -1.3, 13.5, 0.3, '#D92938');
      r(3.0, -0.4, 6.0, 0.7, '#D92938');
      r(8.6, -2.0, 9.6, -1.3, '#D92938');
      break;
    case 'detective': {
      const cafe = '#94663D', oscuro = '#664224';
      r(4.5, -2.0, 13.5, 0.4, cafe);
      [5, 7, 9, 11].forEach((x, i) => r(x + (i % 2 ? 1 : 0), -1.5, x + (i % 2 ? 2 : 1), -0.7, oscuro));
      r(3.0, 0.1, 15.0, 0.8, oscuro);
      break;
    }
    case 'seguridad':
      r(3.0, -1.9, 15.0, -1.0, '#294594');
      r(4.5, -1.0, 13.5, 0.4, '#1A2E6B');
      r(8.3, -1.5, 9.7, -0.3, AMBAR);
      r(4.0, 0.3, 14.0, 0.95, negro);
      break;
    case 'negocios':
      r(7.0, 4.0, 8.4, 4.6, '#fff'); r(9.6, 4.0, 11.0, 4.6, '#fff');
      r(8.4, 4.0, 9.6, 4.7, '#3861CC');
      r(8.2, 4.7, 9.8, 7.2, '#3861CC');
      r(8.6, 7.2, 9.4, 7.8, '#3861CC');
      break;
  }
}
