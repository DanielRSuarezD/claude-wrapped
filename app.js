// Claude Wrapped — la página: elegir datos, ajustar y descargar las láminas.
const ENLACE = 'danielrsuarezd.github.io/claude-wrapped';   // lo que sale en «Haz el tuyo»

const $ = id => document.getElementById(id);
const guardado = JSON.parse(localStorage.getItem('claudeWrapped') || '{}');
const op = {
  lang: guardado.lang || ({ ru: 'ru', en: 'en' }[(navigator.language || 'es').slice(0, 2)] || 'es'),
  nombre: guardado.nombre || '',
  region: guardado.region || 'latam',
  conNombres: false,          // nunca se recuerda: cada vez hay que marcarlo a propósito
  enlace: ENLACE,
};
let D = null;                 // datos del análisis
const descripciones = guardado.descripciones || {};   // ruta → { idioma: texto } (o texto, de versiones viejas)
const disfraces = guardado.disfraces || {};           // ruta → disfraz elegido a mano
const quitados = guardado.quitados || {};             // "año|ruta" → true: proyectos que quitaste del top
const manuales = guardado.manuales || [];             // proyectos añadidos a mano: { anio, ruta, nombre, que, disfraz, preguntas, horas }
let base = [];                                        // proyectos que trajo el análisis (hasta 8)

function guardar() {
  localStorage.setItem('claudeWrapped', JSON.stringify({ lang: op.lang, nombre: op.nombre, region: op.region,
    descripciones, disfraces, quitados, manuales }));
}

// Lista final: los del análisis que no quitaste + los tuyos, ordenados por preguntas y horas.
const pesoProyecto = p => (Number(p.preguntas) || 0) + (Number(p.horas) || 0) * 10;
function recomponer() {
  const propios = manuales.filter(m => m.anio === D.anio && !quitados[`${D.anio}|${m.ruta}`]);
  D.proyectos = [...base.filter(p => !quitados[`${D.anio}|${p.ruta}`]), ...propios].sort((a, b) => pesoProyecto(b) - pesoProyecto(a));
}

// ── idioma ──
function traducir() {
  const T = TEXTOS[op.lang];
  document.documentElement.lang = op.lang;
  document.querySelectorAll('[data-t]').forEach(e => { e.textContent = T[e.dataset.t]; });
  $('idioma').value = op.lang;
  $('region').innerHTML = Object.entries(T.regionesMenu).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
  $('region').value = op.region;
  if (D) { pintarProyectos(); pintarGaleria(); }
}
$('idioma').onchange = e => { op.lang = e.target.value; guardar(); traducir(); };

// ── logo y desfile animado de la portada ──
(function () {
  const l = $('logo').getContext('2d');
  dibujarMascota(l, 0, 0, 2, {});
  const c = $('desfile').getContext('2d');
  const lista = [null, ...Object.keys(DISFRACES)], w = 5, paso = 24 * w;
  let x = 540, cuadro = 0;   // empieza con la fila ya en pantalla
  function frame() {
    cuadro++;
    x = (x + 1.5) % (lista.length * paso);
    c.fillStyle = '#141413'; c.fillRect(0, 0, 540, 150);
    lista.forEach((d, i) => {
      let px = 540 - x + i * paso;
      while (px < -paso) px += lista.length * paso;
      if (px > 540) return;
      const p = (Math.floor(cuadro / 8) + i) % 2 ? 1 : 2;
      dibujarMascota(c, Math.round(px), 60 - (p === 1 ? 2 : 0), w, { disfraz: d, ojos: 'izquierda', patas: p });
    });
    requestAnimationFrame(frame);
  }
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) frame();
  else { c.fillStyle = '#141413'; c.fillRect(0, 0, 540, 150); lista.slice(0, 7).forEach((d, i) => dibujarMascota(c, 10 + i * paso, 70, w, { disfraz: d })); }
})();

// ── años ──
const esteAnio = new Date().getFullYear();
$('anio').innerHTML = [esteAnio, esteAnio - 1, esteAnio - 2].map(a => `<option>${a}</option>`).join('');

function mostrar(seccion) {
  for (const s of ['inicio', 'cargando', 'resultado']) $(s).classList.toggle('oculto', s !== seccion);
  scrollTo(0, 0);
}
function error(msg) { mostrar('inicio'); $('error').textContent = msg; $('error').classList.remove('oculto'); }

// ── elegir carpeta .claude ──
$('elegir').onclick = () => $('carpeta').click();
$('carpeta').onchange = async e => {
  const archivos = [...e.target.files];
  e.target.value = '';
  if (!archivos.length) return;
  $('error').classList.add('oculto');
  mostrar('cargando');
  const anio = Number($('anio').value);
  try {
    const datos = await analizar(archivos, anio, (h, t) => {
      const p = t ? Math.round(h / t * 100) : 100;
      $('progreso').style.width = p + '%';
      $('progresoTxt').textContent = `${p} % · ${formatoNumero(op.lang, h / 1e6, 0)} / ${formatoNumero(op.lang, t / 1e6, 0)} MB`;
    });
    if (!datos) return error(rellenar(TEXTOS[op.lang].sinDatos, { anio }));
    usarDatos(datos);
  } catch (err) {
    console.error(err);
    error(String(err.message || err));
  }
};

// ── o cargar datos.json (lo prepara el skill con analizar.py) ──
$('elegirJson').onclick = () => $('json').click();
$('json').onchange = async e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  try {
    const d = JSON.parse(await f.text());
    if (d.formato !== 1 || !Array.isArray(d.meses)) throw new Error('datos.json?');
    usarDatos(d);
  } catch (err) { error(String(err.message || err)); }
};

function usarDatos(datos) {
  D = datos;
  base = (D.proyectos || []).slice();
  for (const p of base) {                            // lo que escribiste antes para la misma carpeta
    const d = descripciones[p.ruta];
    if (d) p.queMano = typeof d === 'string' ? { '*': d } : d;
    if (disfraces[p.ruta]) p.disfraz = disfraces[p.ruta];
  }
  recomponer();
  $('nombre').value = op.nombre;
  $('conNombres').checked = op.conNombres;
  pintarProyectos();
  mostrar('resultado');
  pintarGaleria();
}

// ── ajustes ──
$('nombre').oninput = e => { op.nombre = e.target.value.trim(); guardar(); repintar(); };
$('region').onchange = e => { op.region = e.target.value; guardar(); repintar(); };
$('conNombres').onchange = e => { op.conNombres = e.target.checked; pintarProyectos(); repintar(); };
$('otraVez').onclick = () => { D = null; mostrar('inicio'); };

function pintarProyectos() {
  const caja = $('proyectos'), T = TEXTOS[op.lang];
  caja.innerHTML = '';
  const opciones = Object.keys(AGENTES_I18N).map(k => `<option value="${k}">${AGENTES_I18N[k][op.lang][0]}</option>`).join('');
  D.proyectos.forEach((p, i) => {
    const div = document.createElement('div');
    div.className = 'proyecto' + (i >= 13 ? ' reserva' : '');
    div.innerHTML = `<div class="cabeza"><span class="num">${i + 1}</span><span class="carpeta"></span>
        <button class="quitar" title="${T.quitar}">✕</button></div>
      <div class="dos"><input type="text" class="que" maxlength="48"><select title="${T.agente}">${opciones}</select></div>`;
    // el nombre de la carpeta solo se ve aquí, en tu pantalla, y en las láminas solo si marcas la casilla
    div.querySelector('.carpeta').textContent = (p.manual ? `${p.nombre || '—'} · ${T.manual}` : p.nombre)
      + (i >= 5 && i < 13 ? ` · ${T.reserva}` : '');
    const inp = div.querySelector('.que'), sel = div.querySelector('select');
    inp.placeholder = AGENTES_I18N[p.disfraz][op.lang][2];
    inp.value = queDe(p, op.lang);
    sel.value = p.disfraz;
    inp.oninput = () => {                             // se guarda por idioma: cada idioma tiene su texto
      const m = p.queMano = Object.assign({}, p.queMano);
      if (m['*'] !== undefined) { for (const k of ['es', 'en', 'ru']) if (m[k] === undefined) m[k] = m['*']; delete m['*']; }
      m[op.lang] = inp.value;
      if (!p.manual) descripciones[p.ruta] = m;
      guardar(); repintar();
    };
    sel.onchange = () => {
      p.disfraz = sel.value; if (!p.manual) disfraces[p.ruta] = sel.value; guardar();
      inp.placeholder = AGENTES_I18N[p.disfraz][op.lang][2]; repintar();
    };
    div.querySelector('.quitar').onclick = () => {
      if (p.manual) manuales.splice(manuales.indexOf(p), 1);
      else quitados[`${D.anio}|${p.ruta}`] = true;
      guardar(); recomponer(); pintarProyectos(); repintar();
    };
    if (p.manual) {                                   // los tuyos: nombre y cifras a mano
      const extra = document.createElement('div');
      extra.className = 'tres';
      extra.innerHTML = `<input type="text" class="nom" maxlength="40" placeholder="${T.nombreProyecto}">
        <input type="number" class="pre" min="0" max="99999" title="${T.preguntasCampo}" placeholder="${T.preguntasCampo}">
        <input type="number" class="hor" min="0" max="9999" step="0.5" title="${T.horasCampo}" placeholder="${T.horasCampo}">`;
      const [nom, pre, hor] = extra.querySelectorAll('input');
      nom.value = p.nombre || ''; pre.value = p.preguntas || ''; hor.value = p.horas || '';
      nom.oninput = () => { p.nombre = nom.value; guardar(); repintar(); };
      const cifras = () => {
        p.preguntas = Math.max(0, Math.round(Number(pre.value) || 0));
        p.horas = Math.max(0, Number(hor.value) || 0);
        guardar(); recomponer(); repintar();
      };
      pre.onchange = hor.onchange = () => { cifras(); pintarProyectos(); };
      div.appendChild(extra);
    }
    caja.appendChild(div);
  });
  const pie = document.createElement('div');
  pie.className = 'fila';
  const mas = document.createElement('button');
  mas.className = 'secundario'; mas.textContent = T.anadir;
  mas.onclick = () => {
    manuales.push({ anio: D.anio, ruta: 'manual:' + Date.now(), manual: true, nombre: '', que: '', disfraz: 'general', preguntas: 0, horas: 0 });
    guardar(); recomponer(); pintarProyectos(); repintar();
  };
  pie.appendChild(mas);
  if (Object.keys(quitados).some(k => k.startsWith(D.anio + '|'))) {
    const vuelve = document.createElement('button');
    vuelve.className = 'secundario'; vuelve.textContent = T.restaurar;
    vuelve.onclick = () => {
      for (const k of Object.keys(quitados)) if (k.startsWith(D.anio + '|')) delete quitados[k];
      guardar(); recomponer(); pintarProyectos(); repintar();
    };
    pie.appendChild(vuelve);
  }
  caja.appendChild(pie);
}

// ── galería ──
let lienzos = [];
function pintarGaleria() {
  const g = $('galeria'), T = TEXTOS[op.lang];
  g.innerHTML = '';
  lienzos = laminasPara(D).map((cual, i) => {
    const fig = document.createElement('figure');
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const cap = document.createElement('figcaption');
    cap.innerHTML = `<span>${i + 1} / ${laminasPara(D).length}</span>`;
    const b = document.createElement('button');
    b.className = 'secundario'; b.textContent = T.descargar;
    b.onclick = () => descargarUna(cv, i, cual);
    cap.appendChild(b);
    fig.append(cv, cap);
    g.appendChild(fig);
    return { cv, cual };
  });
  repintarYa();
}
function repintarYa() { for (const { cv, cual } of lienzos) dibujarLamina(cv.getContext('2d'), cual, D, op); }
let espera;
function repintar() {
  clearTimeout(espera);
  espera = setTimeout(() => {
    const ahora = lienzos.map(l => l.cual).join(), debe = laminasPara(D).join();
    if (ahora !== debe) pintarGaleria(); else repintarYa();
  }, 120);
}

// ── descargar / compartir ──
const nombreArchivo = (i, cual) => `claude-wrapped-${D.anio}-${String(i + 1).padStart(2, '0')}-${cual}.png`;
const aBlob = cv => new Promise(r => cv.toBlob(r, 'image/png'));

async function descargarUna(cv, i, cual) { bajar(await aBlob(cv), nombreArchivo(i, cual)); }
function bajar(blob, nombre) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = nombre;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
async function archivosPng() {
  return Promise.all(lienzos.map(async ({ cv, cual }, i) => {
    const b = await aBlob(cv);
    return new File([b], nombreArchivo(i, cual), { type: 'image/png' });
  }));
}
$('zip').onclick = async () => {
  const fs = await archivosPng();
  const zip = hacerZip(await Promise.all(fs.map(async f => ({ nombre: f.name, datos: new Uint8Array(await f.arrayBuffer()) }))));
  bajar(zip, `claude-wrapped-${D.anio}.zip`);
};
// Compartir (Mac: AirDrop al iPhone; móvil: directo a Instagram) si el navegador lo permite
if (navigator.canShare) {
  try {
    if (navigator.canShare({ files: [new File([new Blob(['x'])], 'x.png', { type: 'image/png' })] })) $('compartir').classList.remove('oculto');
  } catch { /* sin compartir */ }
}
$('compartir').onclick = async () => {
  try { await navigator.share({ files: await archivosPng(), title: 'Claude Wrapped' }); } catch { /* cancelado */ }
};

// ── datos preparados por el skill: analizar.py deja datos-local.js junto a esta página ──
// (en GitHub Pages no existe y no pasa nada; ese archivo nunca se sube al repositorio)
traducir();
if (location.protocol === 'file:' || new URLSearchParams(location.search).has('local')) {
  const s = document.createElement('script');
  s.src = 'datos-local.js?' + Date.now();
  s.onload = () => {
    const d = window.DATOS_WRAPPED;
    if (!d) return;
    if (!guardado.lang && TEXTOS[d.idioma]) { op.lang = d.idioma; traducir(); }
    usarDatos(d);
  };
  s.onerror = () => {};
  document.body.appendChild(s);
}
