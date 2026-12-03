// Claude Wrapped — análisis en el navegador de la carpeta .claude.
// Hace lo mismo que analizar.py (si cambias uno, cambia el otro). Nada sale del navegador.

const PAUSA = 30 * 60, COLA = 5 * 60;

const PISTAS = [
  ['finanzas', ['pago', 'concilia', 'factura', 'financ', 'profit', 'rentabil', 'costo', 'cobro', 'deposito',
    'liquidac', 'comprobante', 'iva', 'flete', 'debito', 'credito', 'presupuesto', 'dinero',
    'precio', 'ingreso', 'gasto', 'contab', 'cod', 'saldo', 'income', 'expense', 'payment', 'invoice',
    'budget', 'accounting', 'money', 'price', 'finance', 'tax', 'платеж', 'счет', 'финанс',
    'бюджет', 'деньг', 'налог', 'бухгалт']],
  ['operaciones', ['operacion', 'inventario', 'bodega', 'stock', 'mensajeria', 'courier', 'logistic', 'pedido',
    'entrega', 'buyout', 'cobertura', 'devolucion', 'guia', 'almacen', 'envio', 'movimiento',
    'gestor', 'producto', 'orden', 'inventory', 'warehouse', 'shipping', 'delivery', 'order',
    'operations', 'склад', 'заказ', 'доставк', 'логист', 'товар']],
  ['tecnico', ['pc', 'gpu', 'ollama', 'tv', 'adb', 'impresora', 'esp32', 'router', 'ipad', 'touch', 'hardware',
    'windows', 'ssh', 'wifi', 'firmware', 'arduino', 'raspberry', 'server', 'servidor', 'docker',
    'linux', 'network', 'red', 'printer', 'сервер', 'компьютер', 'роутер', 'принтер', 'железо']],
  ['campo', ['godot', 'juego', 'granja', 'cultivo', 'campesino', 'game', 'unity', 'farm', 'игр', 'ферм']],
  ['disenador', ['diseno', 'css', 'interfaz', 'mascota', 'icono', 'colores', 'logo', 'ui', 'pantalla', 'maqueta',
    'design', 'figma', 'layout', 'дизайн', 'макет', 'иконк']],
  ['detective', ['internet', 'web', 'investiga', 'research', 'documentacion', 'noticia', 'url', 'pagina',
    'search', 'исследов', 'поиск', 'новост']],
  ['seguridad', ['seguridad', 'vulnerab', 'secreto', 'malware', 'contrasena', 'credencial', 'kaspersky', 'virus',
    'security', 'password', 'безопасн', 'парол', 'вирус']],
  ['explorador', ['busca', 'encuentra', 'localiza', 'explora', 'donde', 'find', 'where', 'найди', 'где']],
  ['planificador', ['plan', 'planifica', 'arquitectura', 'estrategia', 'propuesta', 'architecture', 'strategy',
    'план', 'стратег', 'архитектур']],
];

const palabras = s => (s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
  .split(/[^\p{L}\p{N}_]+/u).filter(Boolean);

function puntos(lista, ps) {
  let n = 0;
  for (const p of ps) for (const k of lista) {
    if (k.length <= 3 ? p === k : p.startsWith(k)) { n++; break; }
  }
  return n;
}

function disfrazDeTextos(fuerte, debil = '') {
  const f = palabras(fuerte), d = palabras(debil);
  let mejor = 'general', max = 0;
  for (const [nombre, lista] of PISTAS) {
    const n = 3 * puntos(lista, f) + puntos(lista, d);
    if (n > max) { mejor = nombre; max = n; }
  }
  return mejor;
}

function disfrazDeAgente(tipo, descripcion, encargo) {
  const t = (tipo || '').toLowerCase();
  const fijos = { explore: 'explorador', plan: 'planificador', 'claude-code-guide': 'planificador',
    'web-fetch': 'detective', 'frontend-design': 'disenador' };
  if (fijos[t]) return fijos[t];
  if (t.startsWith('claude-security')) return 'seguridad';
  if (t.startsWith('operations:')) return 'operaciones';
  if (['sales:', 'marketing:', 'law-student:', 'ip-legal:', 'product-management:'].some(p => t.startsWith(p))) return 'negocios';
  return disfrazDeTextos(descripcion || '', (encargo || '').slice(0, 600));
}

const ALIAS_SKILL = { 'claude-in-chrome': 'chrome', 'chrome-browser': 'chrome', 'built-in-browser': 'navegador' };
const claveSkill = n => { const k = (n || '').split(':').pop().trim().toLowerCase(); return ALIAS_SKILL[k] || k; };

const NO_PREGUNTA = ['<', 'This session is being continued', 'Caveat:', '[Request interrupted'];
const esPregunta = c => typeof c === 'string' && c.trim() && !NO_PREGUNTA.some(p => c.trimStart().startsWith(p));

function bloques(ts) {
  ts = [...ts].sort((a, b) => a - b);
  if (!ts.length) return [];
  const out = []; let ini = ts[0], prev = ts[0];
  for (const t of ts.slice(1)) {
    if (t - prev >= PAUSA) { out.push([ini, prev]); ini = t; }
    prev = t;
  }
  out.push([ini, prev]);
  return out;
}
const horasDe = ts => bloques(ts).reduce((s, [a, b]) => s + b - a + COLA, 0) / 3600;
const fechaLocal = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const masComun = m => [...m.entries()].sort((a, b) => b[1] - a[1])[0];
const cuenta = (m, k, n = 1) => m.set(k, (m.get(k) || 0) + n);

// Lee un archivo .jsonl línea a línea sin cargarlo entero de golpe.
async function* lineas(archivo) {
  const lector = archivo.stream().pipeThrough(new TextDecoderStream()).getReader();
  let resto = '';
  for (;;) {
    const { value, done } = await lector.read();
    if (done) break;
    resto += value;
    const partes = resto.split('\n');
    resto = partes.pop();
    for (const l of partes) if (l.trim()) yield l;
  }
  if (resto.trim()) yield resto;
}
async function* jsonl(archivo) {
  for await (const l of lineas(archivo)) {
    try { yield JSON.parse(l); } catch { /* línea rota: se ignora */ }
  }
}

function detectarHome(rutas) {
  const c = new Map();
  for (const r of rutas) {
    const m = /^(\/Users\/[^/]+|\/home\/[^/]+|[A-Za-z]:[\\/]Users[\\/][^\\/]+)/.exec(r || '');
    if (m) cuenta(c, m[1]);
  }
  return c.size ? masComun(c)[0] : '';
}

/**
 * archivos: los File de la carpeta .claude (de <input webkitdirectory>).
 * progreso(hechos, total): para la barra de carga.
 */
async function analizar(archivos, anio, progreso = () => {}) {
  const rel = f => (f.webkitRelativePath || f.name).replace(/\\/g, '/');
  const historia = archivos.find(f => /(^|\/)history\.jsonl$/.test(rel(f)) && rel(f).split('/').length <= 2);
  const convs = archivos.filter(f => /\/projects\/.+\.jsonl$/.test(rel(f)) || /^projects\/.+\.jsonl$/.test(rel(f)));
  const total = (historia ? historia.size : 0) + convs.reduce((s, f) => s + f.size, 0);
  let hecho = 0;
  const enAnio = t => t != null && !isNaN(t) && new Date(t * 1000).getFullYear() === anio;

  // 1) preguntas de todo el año
  let preguntas = [];
  if (historia) {
    for await (const d of jsonl(historia)) {
      const txt = (d.display || '').trim(), t = d.timestamp;
      if (!txt || txt.startsWith('/') || typeof t !== 'number') continue;
      if (enAnio(t / 1000)) preguntas.push([t / 1000, d.project || '', txt]);
    }
    hecho += historia.size; progreso(hecho, total);
  }

  // 2) conversaciones guardadas
  const uso = new Map(), vistos = new Set();
  let tMin = Infinity, tMax = -Infinity; const promptsConv = [];
  const agentes = new Map(), skills = new Map(), herr = new Map();
  convs.sort((a, b) => rel(a).localeCompare(rel(b)));
  for (const f of convs) {
    for await (const d of jsonl(f)) {
      const t = Date.parse(d.timestamp) / 1000;
      if (!enAnio(t)) continue;
      const msg = d.message || {};
      if (d.type === 'assistant') {
        const u = msg.usage, id = msg.id || d.uuid;
        if (u && id) {
          const prev = uso.get(id) || {};
          for (const k of ['input_tokens', 'cache_creation_input_tokens', 'cache_read_input_tokens', 'output_tokens']) {
            if (Number.isInteger(u[k])) prev[k] = Math.max(prev[k] || 0, u[k]);
          }
          uso.set(id, prev); if (t < tMin) tMin = t; if (t > tMax) tMax = t;
        }
        for (const c of Array.isArray(msg.content) ? msg.content : []) {
          if (!c || c.type !== 'tool_use' || vistos.has(c.id)) continue;
          vistos.add(c.id);
          const i = c.input || {};
          if (c.name === 'Agent' || c.name === 'Task') cuenta(agentes, disfrazDeAgente(i.subagent_type, i.description, i.prompt));
          else if (c.name === 'Skill' && i.skill && claveSkill(i.skill) !== 'claude-wrapped') cuenta(skills, claveSkill(i.skill));   // él mismo no cuenta
          else if (c.name === 'Bash') cuenta(herr, 'terminal');
          else if (c.name === 'Read') cuenta(herr, 'leer');
          else if (['Edit', 'Write', 'MultiEdit', 'NotebookEdit'].includes(c.name)) cuenta(herr, 'editar');
        }
      } else if (d.type === 'user' && !d.isSidechain && esPregunta(msg.content)) {
        promptsConv.push([t, d.cwd || '', msg.content.slice(0, 600)]);
      }
    }
    hecho += f.size; progreso(hecho, total);
  }

  if (!preguntas.length) preguntas = promptsConv.slice();
  if (!preguntas.length) return null;

  const ts = preguntas.map(p => p[0]).sort((a, b) => a - b);
  const fechas = ts.map(t => new Date(t * 1000));
  const porDia = new Map(), horasDia = new Map(), semana = new Map();
  for (const f of fechas) { cuenta(porDia, fechaLocal(f)); cuenta(horasDia, f.getHours()); cuenta(semana, (f.getDay() + 6) % 7); }
  const dias = [...porDia.keys()].sort();
  let racha = 1, cur = 1;
  for (let i = 1; i < dias.length; i++) {
    const salto = Math.round((Date.parse(dias[i]) - Date.parse(dias[i - 1])) / 86400000);
    cur = salto === 1 ? cur + 1 : 1; racha = Math.max(racha, cur);
  }
  const record = masComun(porDia);
  const blq = bloques(ts);

  // tokens (cada respuesta se guarda en varias líneas con el mismo id: se cuenta una vez)
  let medidos = 0, salida = 0;
  for (const u of uso.values()) { for (const v of Object.values(u)) medidos += v; salida += u.output_tokens || 0; }
  const tok = { medidos, salidaMedida: salida, estimado: false, estimadoAnio: medidos, salidaAnio: salida, desde: null, hasta: null };
  if (tMax >= tMin) {   // sin Math.min(...lista): con años de historial la lista sería enorme
    const a = tMin, b = tMax;
    tok.desde = fechaLocal(new Date(a * 1000)); tok.hasta = fechaLocal(new Date(b * 1000));
    const enVentana = ts.filter(t => t >= a - 3600 && t <= b + 3600).length;
    if (enVentana && ts.length > enVentana * 1.05) {
      const k = ts.length / enVentana;
      Object.assign(tok, { estimado: true, estimadoAnio: Math.round(medidos * k), salidaAnio: Math.round(salida * k) });
    }
  }

  // proyectos
  const home = detectarHome([...preguntas.map(p => p[1]), ...promptsConv.map(p => p[1])]);
  const sep = home.includes('\\') ? '\\' : '/';
  const claudeDir = home + sep + '.claude';
  const valida = r => r && r.replace(/[\\/]+$/, '') !== home && !r.startsWith(claudeDir);
  const hist = new Map(), conv = new Map(), textos = new Map();
  const meter = (m, r, t, txt) => {
    if (!m.has(r)) m.set(r, []);
    m.get(r).push(t);
    if (!textos.has(r)) textos.set(r, []);
    textos.get(r).push(txt.slice(0, 300));
  };
  for (const [t, r, txt] of preguntas) if (valida(r)) meter(hist, r, t, txt);
  for (const [t, r, txt] of promptsConv) if (valida(r)) meter(conv, r, t, txt);
  let proyectos = [...new Set([...hist.keys(), ...conv.keys()])].map(r => {
    const th = hist.get(r) || [], tc = conv.get(r) || [];
    const n = Math.max(th.length, tc.length);
    const h = Math.max(th.length ? horasDe(th) : 0, tc.length ? horasDe(tc) : 0);
    const nombre = r.replace(/[\\/]+$/, '').split(/[\\/]/).pop();
    return { ruta: r, nombre, que: null, preguntas: n, horas: Math.round(h * 10) / 10, cambios: null,
      disfraz: disfrazDeTextos(nombre.replace(/[-_]/g, ' '), textos.get(r).join(' ').slice(0, 20000)), _p: n + h * 10 };
  });
  proyectos.sort((a, b) => b._p - a._p);
  proyectos = proyectos.slice(0, 13).map(({ _p, ...p }) => p);

  const meses = Array(12).fill(0);
  for (const f of fechas) meses[f.getMonth()]++;
  let despues = 0;
  for (let hh = 0; hh < 5; hh++) despues += horasDia.get(hh) || 0;

  return {
    formato: 1, anio, fuente: 'pagina',
    preguntas: ts.length, dias: dias.length, horas: Math.round(horasDe(ts)), meses,
    horaPunta: masComun(horasDia)[0], despuesMedianoche: despues,
    diaRecord: { fecha: record[0], preguntas: record[1] },
    sesionMasLarga: Math.round(Math.max(...blq.map(([a, b]) => b - a)) / 360) / 10,
    racha, diaFavorito: masComun(semana)[0],
    tokens: tok, proyectos,
    agentes: Object.fromEntries(agentes), skills: Object.fromEntries(skills), herramientas: Object.fromEntries(herr),
    sinCarpeta: Math.round(preguntas.filter(p => !valida(p[1])).length / preguntas.length * 100) / 100,
  };
}
