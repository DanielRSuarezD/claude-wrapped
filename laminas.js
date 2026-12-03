// Claude Wrapped — las láminas de 1080 × 1920 (historias / reels).
// dibujarLamina(ctx, cual, D, op) pinta una; LAMINAS dice cuáles hay y en qué orden.
// D: datos del análisis (analisis.js / analizar.py). op: { lang, nombre, conNombres, region, enlace }.

const OSCURO = '#141413', CREMA = '#F4F0E6', GRIS = '#8F8B80', GRIS_OSCURO = '#5E5B53';
const SERIF = 'ui-serif, "New York", Georgia, "Times New Roman", serif';
const SANS = '-apple-system, "SF Pro Display", "Segoe UI", "Helvetica Neue", Arial, sans-serif';
const W = 1080, H = 1920;

const LAMINAS = ['portada', 'tiempo', 'preguntas', 'tokens', 'meses', 'top5', 'tambien', 'favorito', 'sueldo', 'cierre'];

function dibujarLamina(ctx, cual, D, op) {
  const T = TEXTOS[op.lang];
  const num = (n, dec = 0) => formatoNumero(op.lang, n, dec);
  const fecha = iso => iso ? formatoFecha(op.lang, iso, true) : '';

  function texto(t, x, y, { size = 40, font = SANS, peso = 400, color = CREMA, align = 'left', estilo = '', espaciado = 0, max = 0 } = {}) {
    ctx.font = `${estilo} ${peso} ${size}px ${font}`;
    while (max && size > 20 && ctx.measureText(t).width > max) {   // si no cabe, letra más pequeña
      size -= 2; ctx.font = `${estilo} ${peso} ${size}px ${font}`;
    }
    ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${espaciado}px`;
    ctx.fillText(t, x, y);
    const ancho = ctx.measureText(t).width;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    return ancho;
  }
  function fondo(c) { ctx.fillStyle = c; ctx.fillRect(0, 0, W, H); }
  function cabecera(color, acento = NARANJA) {
    ctx.fillStyle = acento;                                     // asterisco de píxeles, como el ✳︎ de la terminal
    const cx = 96, cy = 128, s = 7;
    for (const [a, b] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
      for (let i = -3; i <= 3; i++) ctx.fillRect(cx + i * a * s - s / 2, cy + i * b * s - s / 2, s, s);
    }
    texto('CLAUDE WRAPPED', 140, 140, { size: 32, peso: 700, color, espaciado: 6 });
    texto(String(D.anio), W - 80, 140, { size: 32, peso: 700, color: acento, align: 'right', espaciado: 6 });
  }
  function pie(color, t = T.pie) { texto(t, W / 2, H - 90, { size: 27, color, align: 'center', max: W - 120 }); }
  function confeti(semilla, z, n, tam) {
    let s = semilla;
    const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    const colores = [NARANJA, AMBAR, '#F4A98A', '#7FD6C8', '#F27CA8', CREMA];
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = colores[Math.floor(rnd() * colores.length)];
      const t = tam * (rnd() < 0.3 ? 1.6 : 1);
      ctx.fillRect(Math.round(z.x + rnd() * z.w), Math.round(z.y + rnd() * z.h), t, t);
    }
  }
  function ventanita(x, y, t, emoji) {
    ctx.fillStyle = OSCURO; ctx.fillRect(x, y, t, t * 0.8);
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(x + 6, y + t * 0.16, t - 12, t * 0.8 - t * 0.16 - 6);
    [NARANJA, AMBAR, '#7FB069'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(x + 10 + i * 16, y + 8, 10, 10); });
    texto(emoji, x + t / 2, y + t * 0.66, { size: t * 0.4, align: 'center', color: OSCURO });
  }
  // tokens en millones (o miles si son pocos)
  function cifraTokens(n) {
    if (n >= 1e6) {
      const m = n / 1e6;
      return { valor: num(m >= 100 ? Math.round(m / 10) * 10 : Math.round(m)), millones: true };
    }
    return { valor: num(Math.round(n / 1e3)), millones: false };
  }
  const tok = D.tokens || {};
  const aprox = tok.estimado ? '≈' : '';

  ({
    portada() {
      fondo(OSCURO); cabecera(CREMA);
      texto(op.nombre ? rellenar(T.esteFueNombre, { n: op.nombre }) : T.esteFue, 80, 380, { size: 56, color: GRIS, max: W - 160 });
      texto(rellenar(T.tuAnio, { a: D.anio }), 80, 530, { size: 150, font: SERIF, peso: 500, color: CREMA });
      texto(T.conClaude, 80, 690, { size: 150, font: SERIF, peso: 500, color: NARANJA, estilo: 'italic' });
      confeti(7, { x: 120, y: 760, w: 840, h: 520 }, 70, 14);
      const w = 28, ancho = 18 * w;
      dibujarMascota(ctx, (W - ancho) / 2, 900, w, { brazos: 3, ojos: 'cerrados' });
      ctx.fillStyle = 'rgba(217,119,87,0.18)';
      ctx.fillRect((W - ancho) / 2 + 2 * w, 900 + 10 * w + 24, ancho - 4 * w, 14);
      const datos = [[num(D.dias), T.diasJuntos], [num(D.preguntas), T.preguntasL(D.preguntas)], [T.horasCortas(num(D.horas)), T.enPantalla]];
      const col = (W - 160) / 3;
      ctx.fillStyle = '#2A2926'; ctx.fillRect(80, 1460, W - 160, 2);
      datos.forEach(([n, l], i) => {
        const x = 80 + col * i + col / 2;
        texto(n, x, 1600, { size: 84, font: SERIF, peso: 500, color: CREMA, align: 'center', max: col - 20 });
        texto(l, x, 1660, { size: 34, color: GRIS, align: 'center', max: col - 10 });
      });
    },

    tiempo() {
      fondo(CREMA); cabecera(OSCURO);
      texto(T.pasamos, 80, 360, { size: 52, color: GRIS_OSCURO });
      const wn = texto(num(D.horas), 80, 640, { size: 300, font: SERIF, peso: 500, color: NARANJA, max: 700 });
      texto(T.horasL(D.horas), 80 + wn + 24, 640, { size: 90, font: SERIF, estilo: 'italic', color: OSCURO, max: W - 140 - wn });
      texto(rellenar(T.diasSinParar, { d: num(D.horas / 24, 1) }), 80, 740, { size: 46, color: OSCURO, max: W - 160 });
      const cx = 330, cy = 1060, R = 150, p = 12;                 // reloj de píxeles
      ctx.fillStyle = OSCURO;
      for (let a = 0; a < 360; a += 4) {
        const r = a * Math.PI / 180;
        ctx.fillRect(Math.round((cx + Math.cos(r) * R) / p) * p, Math.round((cy + Math.sin(r) * R) / p) * p, p, p);
      }
      ctx.fillStyle = NARANJA;
      for (let i = 0; i < 9; i++) ctx.fillRect(cx - p / 2, cy - i * p - p / 2, p, p);
      for (let i = 0; i < 7; i++) ctx.fillRect(cx + i * p - p / 2, cy + i * p * 0.3 - p / 2, p, p);
      dibujarMascota(ctx, 560, cy - 70, 14, { ojos: 'izquierda', brazos: 1 });
      [[T.horasCortas(num(D.sesionMasLarga, 1)), T.sesionLarga], [T.rachaN(D.racha), T.racha], [T.hora(D.horaPunta), T.horaPunta]]
        .forEach(([n, l], i) => {
          const y = 1390 + i * 120;
          texto(n, 80, y, { size: 72, font: SERIF, peso: 500, color: NARANJA, max: 300 });
          texto(l, 400, y - 8, { size: 40, color: OSCURO, max: W - 480 });
        });
      pie(GRIS, T.notaTiempo);
    },

    preguntas() {
      fondo(OSCURO); cabecera(CREMA);
      texto(T.meHiciste, 80, 360, { size: 52, color: GRIS });
      texto(num(D.preguntas), 80, 620, { size: 280, font: SERIF, peso: 500, color: NARANJA, max: W - 160 });
      texto(T.preguntasL(D.preguntas), 80, 790, { size: 110, font: SERIF, estilo: 'italic', color: CREMA, max: W - 160 });
      dibujarMascota(ctx, 600, 990, 16, { ojos: 'izquierda', brazos: 1 });
      [[180, 960, 1.4], [380, 900, 1], [130, 1140, 0.8], [400, 1080, 0.7]].forEach(([x, y, k]) => {
        const b = 22 * k;
        ctx.fillStyle = '#2A2926'; ctx.fillRect(x - b * 2, y - b * 2.2, b * 4, b * 4.2);
        texto('?', x, y + b * 1.1, { size: b * 3.2, font: SERIF, peso: 700, color: NARANJA, align: 'center' });
      });
      const media = Math.round(D.preguntas / Math.max(1, D.dias));
      [[num(D.diaRecord.preguntas), rellenar(T.diaRecord, { f: formatoFecha(op.lang, D.diaRecord.fecha) })],
       [num(media), T.media], [num(D.despuesMedianoche), T.medianoche]].forEach(([n, l], i) => {
        const y = 1380 + i * 120;
        texto(n, 80, y, { size: 72, font: SERIF, peso: 500, color: CREMA, max: 180 });
        texto(l, 280, y - 8, { size: 40, color: GRIS, max: W - 360 });
      });
      pie(GRIS_OSCURO, rellenar(T.diaFav, { d: T.dias[D.diaFavorito] }));
    },

    tokens() {
      fondo(CREMA); cabecera(OSCURO);
      texto(T.procesamos, 80, 360, { size: 52, color: GRIS_OSCURO, max: W - 160 });
      const c = cifraTokens(tok.estimadoAnio || 0);
      const wA = aprox ? texto(aprox, 80, 620, { size: 150, font: SERIF, color: NARANJA }) + 16 : 0;
      texto(c.valor, 80 + wA, 620, { size: 250, font: SERIF, peso: 500, color: NARANJA, max: W - 160 - wA });
      texto(c.millones ? T.millonesTokens : T.milTokens, 80, 720, { size: 72, font: SERIF, peso: 500, color: OSCURO, max: W - 160 });
      const base = 1360, f = 34, filas = [9, 8, 7, 5, 3];         // montaña de fichas
      filas.forEach((n, i) => {
        const y = base - i * f, x0 = (W - n * f) / 2;
        for (let k = 0; k < n; k++) {
          ctx.fillStyle = (k + i) % 3 === 0 ? AMBAR : (k + i) % 3 === 1 ? NARANJA : '#E8956F';
          ctx.fillRect(x0 + k * f + 2, y + 2, f - 4, f - 4);
          ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x0 + k * f + 6, y + 6, 6, 6);
        }
      });
      confeti(3, { x: 250, y: 860, w: 580, h: 150 }, 18, 12);
      dibujarMascota(ctx, (W - 18 * 14) / 2, base - filas.length * f - 140 + 4, 14, { brazos: 2, ojos: 'derecha' });

      const salida = tok.salidaAnio || 0, pal = salida * 0.75;
      const enMillones = salida >= 1e6;
      texto(rellenar(enMillones ? T.escribio : T.escribioMil, { n: num(enMillones ? salida / 1e6 : salida / 1e3) }),
        80, 1520, { size: 46, peso: 600, color: OSCURO, max: W - 160 });
      texto(rellenar(pal >= 1e6 ? T.palabras : T.palabrasMil, { p: num(pal >= 1e6 ? pal / 1e6 : pal / 1e3) }),
        80, 1590, { size: 46, color: OSCURO, max: W - 160 });
      const veces = pal / T.libro.palabras;
      texto(veces >= 1 ? T.libroVeces(Math.round(veces)) : T.libroParte(Math.max(1, Math.round(veces * 100))),
        80, 1660, { size: 46, font: SERIF, estilo: 'italic', color: NARANJA, max: W - 160 });
      const m = num(Math.round((tok.medidos || 0) / 1e6));
      texto(rellenar(tok.estimado ? T.notaTokensEst : T.notaTokens, { m, desde: fecha(tok.desde), hasta: fecha(tok.hasta) }),
        W / 2, H - 90, { size: 25, color: GRIS, align: 'center', max: W - 120 });
    },

    meses() {
      fondo(NARANJA); cabecera(OSCURO, CREMA);
      const max = Math.max(...D.meses), top = D.meses.indexOf(max);
      texto(T.mesProductivo, 80, 360, { size: 52, color: OSCURO });
      texto(nombreMes(op.lang, top), 80, 520, { size: 170, font: SERIF, peso: 500, estilo: 'italic', color: CREMA, max: W - 160 });
      texto(T.nPreguntas(max, num(max)), 80, 600, { size: 46, peso: 600, color: OSCURO });
      const base = 1560, alto = 640, ancho = 60, gap = 16, x0 = (W - 12 * ancho - 11 * gap) / 2, p = 12;
      D.meses.forEach((n, i) => {
        const h = Math.round((n / max) * alto / p) * p, x = x0 + i * (ancho + gap);
        ctx.fillStyle = i === top ? CREMA : 'rgba(20,20,19,0.75)';
        ctx.fillRect(x, base - h, ancho, h);
        ctx.fillStyle = 'rgba(20,20,19,0.18)'; ctx.fillRect(x, base, ancho, 6);
        texto(T.letrasMes[i], x + ancho / 2, base + 60, { size: 34, peso: 700, color: i === top ? CREMA : OSCURO, align: 'center' });
        if (i === top) dibujarMascota(ctx, x + ancho / 2 - 63, base - h - 76, 7, { color: CREMA, brazos: 3, ojos: 'cerrados' });
      });
      pie(OSCURO, T.porMes);
    },

    top5() {
      fondo(OSCURO); cabecera(CREMA);
      const ps = (D.proyectos || []).slice(0, 5);
      texto(T.tusProyectos(ps.length), 80, 380, { size: 112, font: SERIF, peso: 500, color: CREMA, max: W - 160 });
      texto(T.delAnio, 80, 500, { size: 112, font: SERIF, peso: 500, color: NARANJA, estilo: 'italic' });
      const y0 = 640, paso = 236, w = 9, maxT = W - 400 - 70;
      ps.forEach((p, i) => {
        const y = y0 + i * paso, ag = AGENTES_I18N[p.disfraz] || AGENTES_I18N.general;
        const que = queDe(p, op.lang) || ag[op.lang][2];
        const dato = [p.cambios ? T.cambios(p.cambios, num(p.cambios)) : null,
          T.nPreguntas(p.preguntas, num(p.preguntas)), p.cambios ? null : T.horasCortas(num(p.horas, 1))].filter(Boolean).join(' · ');
        if (i === 0) { ctx.fillStyle = '#211F1C'; ctx.fillRect(56, y - 24, W - 112, paso - 20); }
        texto(String(i + 1), 110, y + 120, { size: 120, font: SERIF, peso: 500, color: i === 0 ? NARANJA : '#4A4740', align: 'center' });
        dibujarMascota(ctx, 190, y + 40, w, { disfraz: p.disfraz, ojos: 'derecha', brazos: i === 0 ? 2 : 0 });
        if (op.conNombres) {
          texto(p.nombre, 400, y + 70, { size: 58, peso: 700, color: CREMA, max: maxT });
          texto(que, 400, y + 122, { size: 34, color: GRIS, max: maxT });
        } else {
          texto(que, 400, y + 70, { size: 46, peso: 700, color: CREMA, max: maxT });
          texto(ag[op.lang][1], 400, y + 122, { size: 34, color: GRIS, max: maxT });
        }
        texto(dato, 400, y + 170, { size: 32, peso: 600, color: NARANJA, max: maxT });
      });
      pie(GRIS_OSCURO, T.piesTop);
    },

    tambien() {                                              // del 6.º al 13.º: los momentos que no entran en el top
      fondo(CREMA); cabecera(OSCURO);
      const ps = (D.proyectos || []).slice(5, 13);
      texto(T.yTambien, 80, 400, { size: 130, font: SERIF, peso: 500, estilo: 'italic', color: NARANJA, max: W - 160 });
      texto(T.yTambienSub, 80, 480, { size: 44, color: GRIS_OSCURO, max: W - 160 });
      const y0 = 600, paso = Math.min(200, 1180 / Math.max(1, ps.length)), maxT = W - 300 - 70;
      ps.forEach((p, i) => {
        const y = y0 + i * paso, ag = AGENTES_I18N[p.disfraz] || AGENTES_I18N.general;
        const que = queDe(p, op.lang) || ag[op.lang][2];
        if (i % 2 === 0) { ctx.fillStyle = '#ECE6D8'; ctx.fillRect(56, y - 10, W - 112, paso - 16); }
        dibujarMascota(ctx, 100, y + 40, 8, { disfraz: p.disfraz, ojos: 'derecha', brazos: i % 3 === 0 ? 2 : 0 });
        const titulo = op.conNombres && p.nombre ? p.nombre : que;
        texto(titulo, 300, y + 70, { size: 46, peso: 700, color: OSCURO, max: maxT });
        const sub = [op.conNombres && p.nombre ? que : ag[op.lang][1], T.nPreguntas(p.preguntas, num(p.preguntas))].join(' · ');
        texto(sub, 300, y + 122, { size: 32, color: GRIS_OSCURO, max: maxT });
      });
      pie(GRIS, T.piesTambien);
    },

    favorito() {
      fondo(CREMA); cabecera(OSCURO);
      const masUsado = o => Object.entries(o || {}).sort((a, b) => b[1] - a[1])[0];
      const ag = masUsado(D.agentes), sk = masUsado(D.skills);
      const veces = n => `${num(n)} ${T.veces(n)}`;
      const nomAg = k => (AGENTES_I18N[k] || AGENTES_I18N.general)[op.lang][0];
      const nomSk = k => SKILLS_I18N[k] ? [SKILLS_I18N[k][0][op.lang], SKILLS_I18N[k][1]] : [k.replace(/-/g, ' '), '✨'];

      if (ag && sk) {
        texto(T.equipoFav, 80, 360, { size: 52, color: GRIS_OSCURO });
        texto(T.agenteL, 80, 470, { size: 36, peso: 700, color: GRIS_OSCURO, espaciado: 2 });
        texto(T.elAgente(nomAg(ag[0])), 80, 590, { size: 110, font: SERIF, peso: 500, estilo: 'italic', color: NARANJA, max: 600 });
        texto(T.lo(veces(ag[1])), 80, 650, { size: 38, color: OSCURO, max: 600 });
        dibujarMascota(ctx, 700, 470, 16, { disfraz: ag[0], ojos: 'izquierda', brazos: 1 });
        ctx.fillStyle = '#E4DED0'; ctx.fillRect(80, 790, W - 160, 3);
        const [nombre, emoji] = nomSk(sk[0]);
        texto(T.skillL, 80, 900, { size: 36, peso: 700, color: GRIS_OSCURO, espaciado: 2 });
        texto(nombre, 80, 1020, { size: 110, font: SERIF, peso: 500, estilo: 'italic', color: NARANJA, max: W - 160 });
        texto(T.la(veces(sk[1])), 80, 1080, { size: 38, color: OSCURO });
        confeti(5, { x: 120, y: 1150, w: 840, h: 320 }, 26, 12);
        dibujarMascota(ctx, 250, 1240, 16, { ojos: 'derecha', brazos: 2 });
        ventanita(600, 1180, 230, emoji);
        const otras = Object.entries(D.skills).sort((a, b) => b[1] - a[1]).slice(1, 4)
          .map(([k, n]) => `${nomSk(k)[0]} (${num(n)})`).join(' · ');
        if (otras) texto(rellenar(T.tambien, { x: otras }), 80, 1600, { size: 34, color: GRIS_OSCURO, max: W - 160 });
      } else if (ag) {
        texto(T.agenteFav, 80, 360, { size: 52, color: GRIS_OSCURO });
        texto(T.elAgente(nomAg(ag[0])), 80, 520, { size: 150, font: SERIF, peso: 500, estilo: 'italic', color: NARANJA, max: W - 160 });
        confeti(11, { x: 160, y: 640, w: 760, h: 420 }, 40, 14);
        dibujarMascota(ctx, (W - 540) / 2, 780, 30, { disfraz: ag[0], ojos: 'derecha', brazos: 2 });
        texto(T.loLlamaste(veces(ag[1])), W / 2, 1210, { size: 44, color: OSCURO, align: 'center' });
        texto(T.restoEquipo, 80, 1380, { size: 36, peso: 700, color: GRIS_OSCURO, espaciado: 2 });
        const otros = Object.keys(DISFRACES).filter(d => d !== ag[0]), ww = 4.6, col = (W - 160) / 5;
        otros.forEach((d, i) => {
          const x = 80 + (i % 5) * col + (col - 18 * ww) / 2, y = 1450 + Math.floor(i / 5) * 150;
          dibujarMascota(ctx, x, y, ww, { disfraz: d, ojos: 'derecha' });
          texto(nomAg(d), x + 9 * ww, y + 10 * ww + 36, { size: 24, color: GRIS_OSCURO, align: 'center', max: col - 6 });
        });
      } else {
        const esSkill = !!sk;
        const par = sk || masUsado(D.herramientas) || ['terminal', 0];
        let nombre, emoji, unidad = '';
        if (esSkill) [nombre, emoji] = nomSk(par[0]);
        else { const h = HERRAMIENTAS_I18N[par[0]]; nombre = h[0][op.lang]; emoji = h[1]; unidad = h[2][op.lang]; }
        texto(esSkill ? T.skillFav : T.herrFav, 80, 360, { size: 52, color: GRIS_OSCURO });
        texto(nombre, 80, 520, { size: 140, font: SERIF, peso: 500, estilo: 'italic', color: NARANJA, max: W - 160 });
        confeti(9, { x: 120, y: 650, w: 840, h: 520 }, 40, 14);
        dibujarMascota(ctx, 150, 900, 22, { ojos: 'derecha', brazos: 2 });
        ventanita(620, 820, 320, emoji);
        texto(esSkill ? T.laUsaste(veces(par[1])) : `${num(par[1])} ${unidad}`, W / 2, 1380, { size: 52, peso: 600, color: OSCURO, align: 'center' });
      }
      pie(GRIS, rellenar(T.notaFav, { desde: fecha(tok.desde), hasta: fecha(tok.hasta) }));
    },

    sueldo() {
      fondo(OSCURO); cabecera(CREMA);
      const usd = n => '$' + num(n);
      const reg = op.region || 'latam';
      const eeuu = D.horas * TARIFAS.eeuu, suya = D.horas * TARIFAS[reg];
      texto(T.siPagaran, 80, 360, { size: 52, color: GRIS, max: W - 160 });
      texto(usd(eeuu), 80, 600, { size: 230, font: SERIF, peso: 500, color: NARANJA, max: W - 160 });
      texto(T.comoEEUU, 80, 690, { size: 46, color: CREMA, max: W - 160 });
      if (reg !== 'eeuu') texto(rellenar(T.conTarifa, { x: usd(suya), r: T.regiones[reg] }), 80, 760, { size: 40, color: GRIS, max: W - 160 });
      for (let i = 0; i < 6; i++) {                               // billetes
        const bx = 250 + (i % 3) * 200 + (i > 2 ? 100 : 0), by = 1140 - (i > 2 ? 40 : 0);
        ctx.fillStyle = '#7FB069'; ctx.fillRect(bx, by, 170, 80);
        ctx.fillStyle = '#5C8A4B'; ctx.fillRect(bx + 10, by + 10, 150, 60);
        texto('$', bx + 85, by + 60, { size: 48, font: SERIF, peso: 700, color: '#D8F0C8', align: 'center' });
      }
      dibujarMascota(ctx, (W - 288) / 2, 900, 16, { disfraz: 'negocios', ojos: 'cerrados', brazos: 3 });
      const disf = (D.proyectos || []).slice(0, 5).map(p => p.disfraz);
      const equipo = [...new Set(disf.length ? disf : ['general'])].map(d => (ROLES[d] || ROLES.general)[op.lang]);
      texto(T.equipoDe(equipo.length), 80, 1390, { size: 44, peso: 700, color: CREMA, max: W - 160 });
      equipo.forEach((r, i) => texto(`· ${r}`, 100, 1460 + i * 56, { size: 40, color: GRIS }));
      pie(GRIS_OSCURO, reg === 'eeuu'
        ? rellenar(T.notaSueldoUS, { h: num(D.horas), a: TARIFAS.eeuu })
        : rellenar(T.notaSueldo, { h: num(D.horas), a: TARIFAS.eeuu, b: TARIFAS[reg], r: T.regionesMenu[reg] }));
    },

    cierre() {
      fondo(OSCURO); cabecera(CREMA);
      texto(rellenar(T.miAnio, { a: D.anio }), 80, 380, { size: 150, font: SERIF, peso: 500, color: CREMA });
      texto(T.conClaude, 80, 530, { size: 150, font: SERIF, peso: 500, estilo: 'italic', color: NARANJA });
      const c = cifraTokens(tok.estimadoAnio || 0);
      const datos = [[`${aprox}${c.valor} ${c.millones ? 'M' : 'K'}`, T.tokensL], [T.horasCortas(num(D.horas)), T.enPantalla],
        [num(D.preguntas), T.preguntasL(D.preguntas)], [num(D.dias), T.diasJuntos]];
      datos.forEach(([n, l], i) => {
        const x = 80 + (i % 2) * 470, y = 720 + Math.floor(i / 2) * 200;
        ctx.fillStyle = '#211F1C'; ctx.fillRect(x, y - 110, 450, 170);
        texto(n, x + 30, y, { size: 80, font: SERIF, peso: 500, color: CREMA, max: 400 });
        texto(l, x + 30, y + 46, { size: 32, color: GRIS, max: 400 });
      });
      const lista = [null, ...Object.keys(DISFRACES)], w = 5.2, sepF = (W - 160) / 6;   // desfile
      lista.forEach((d, i) => {
        const fila = i < 6 ? 0 : 1, k = fila ? i - 6 : i;
        dibujarMascota(ctx, 80 + k * sepF + (sepF - 18 * w) / 2, 1180 + fila * 130, w, { disfraz: d, ojos: 'izquierda', patas: (i % 2) + 1 });
      });
      texto(T.hazElTuyo, W / 2, 1560, { size: 44, color: GRIS, align: 'center' });
      texto(op.enlace, W / 2, 1640, { size: 46, peso: 700, color: NARANJA, align: 'center', max: W - 120 });
      pie(GRIS_OSCURO);
    },
  })[cual]();
}

// Qué láminas tiene sentido mostrar con estos datos
// Descripción de un proyecto en un idioma: la que escribiste en la página, la que dejó Claude
// en ese idioma o, si solo hay una versión (sin idiomas), esa misma.
function queDe(p, lang) {
  const m = p.queMano || {}, i = p.queIdiomas;
  return String(m[lang] ?? m['*'] ?? (i ? i[lang] : p.que) ?? '').trim();
}

function laminasPara(D) {
  const n = (D.proyectos || []).length;
  return LAMINAS.filter(l => (l !== 'top5' || n) && (l !== 'tambien' || n > 5));
}
