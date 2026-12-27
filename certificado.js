// Certificado del peregrino: se dibuja en el propio móvil, sin enviar el nombre a ningún sitio.
window.CERTIFICADO = async (nombre, fecha) => {
  const W = 1080, H = 1528, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = H;
  const D = '"Cormorant Garamond",Georgia,serif', T = '"Source Serif 4",Georgia,serif', vino = '#8E2417', tinta = '#2A1F15', oro = '#C39A5C';
  const img = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  const dibujo = (s) => img('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-25 -52 50 56" width="250" height="280">${s}</svg>`));
  const fuentes = document.fonts ? Promise.all([`700 90px ${D}`, `600 40px ${D}`, `400 36px ${T}`, `600 36px ${T}`].map((f) => document.fonts.load(f))).catch(() => {}) : 0;
  const [logo, cruz, p2, p1, cu, ...lugares] = await Promise.all([img('img/logo_revista.png'), img('img/cruz.webp'), img('img/fray-pie2.webp'), img('img/fray-pie1.webp'), img('img/fray-cuerpo.webp'), ...[1, 8, 14, 19, 25, 28, 31].map((d) => dibujo(window.MONUMENTOS[d]))]); await fuentes;
  const linea = (t, y, f, col, max = 860) => { let n = parseInt(f.match(/(\d+)px/)[1], 10); do { g.font = f.replace(/\d+px/, n + 'px'); n -= 2; } while (g.measureText(t).width > max && n > 20); g.fillStyle = col; g.fillText(t, W / 2, y); };
  g.fillStyle = '#FBF6EA'; g.fillRect(0, 0, W, H); g.textAlign = 'center';
  g.strokeStyle = vino; g.lineWidth = 8; g.strokeRect(34, 34, W - 68, H - 68); g.strokeStyle = oro; g.lineWidth = 2; g.strokeRect(52, 52, W - 104, H - 104);
  if (logo) g.drawImage(logo, W / 2 - 125, 92, 250, 250 * logo.height / logo.width);
  linea('Certificado del peregrino', 312, `700 92px ${D}`, tinta);
  linea('Fray Tomás da fe de que', 388, `400 36px ${T}`, '#5E4E3B');
  linea(nombre, 492, `700 96px ${D}`, vino, 840); g.fillStyle = oro; g.fillRect(W / 2 - 300, 522, 600, 2);
  linea('ha recorrido Tierra Santa en 31 etapas,', 586, `400 38px ${T}`, tinta); linea('de Belén a Jerusalén, y ha completado', 638, `400 38px ${T}`, tinta); linea('la Cruz de San Damián.', 690, `400 38px ${T}`, tinta);
  // la cruz entera, recortada por sus piezas
  const C = window.CRUZ, h = 440, k = h / C.h, x = 560, y = 736;
  if (cruz) { const P = new Path2D(); C.piezas.forEach((p) => P.addPath(new Path2D(p.d))); g.save(); g.translate(x, y); g.scale(k, k); g.shadowColor = 'rgba(58,44,28,.35)'; g.shadowBlur = 18; g.shadowOffsetY = 8; g.fillStyle = '#5A1A12'; g.fill(P); g.shadowColor = 'transparent'; g.clip(P); g.drawImage(cruz, 0, 0, C.w, C.h); g.restore(); }
  // fray Tomás, señalando la cruz
  g.fillStyle = 'rgba(94,78,59,.18)'; g.beginPath(); g.ellipse(400, 1172, 110, 14, 0, 0, 7); g.fill();
  g.save(); g.translate(516, 748); g.scale(-1, 1); [p2, p1, cu].forEach((i) => i && g.drawImage(i, 0, 0, 220, 220 * 730 / 380)); g.restore();
  g.fillStyle = '#EAD9B4'; g.fillRect(110, 1318, W - 220, 5); lugares.forEach((i, n) => i && g.drawImage(i, 122 + n * 121, 1200, 110, 123));
  linea('«Tierra Santa es también el suelo que pisas cada mañana»', 1374, `600 40px ${D}`, tinta, 880);
  linea(`${fecha} · Paz y bien`, 1422, `600 30px ${T}`, vino);
  linea('Recuerdo de la peregrinación digital «Peregrinos» · Revista Tierra Santa', 1460, `400 24px ${T}`, '#5E4E3B', 900);
  return c;
};
