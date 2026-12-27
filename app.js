// Peregrinos: camino de 31 días, vídeo del día, pregunta y puzle de la Cruz de San Damián.
(function () {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const E = window.ETAPAS, VIDEOS = window.VIDEOS || [], reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const URL_WEB = 'https://fjpereirag.github.io/peregrinos/';
  const dos = (n) => String(n).padStart(2, '0');

  // ---------- lo que lleva hecho cada peregrino (se guarda solo en su móvil) ----------
  // Para revisar cualquier día: ?previa=12 (la página se comporta como si fuera el día 12 del camino)
  const previa = Math.min(31, parseInt(new URLSearchParams(location.search).get('previa'), 10) || 0);
  const CLAVE = previa ? 'peregrinos-previa' : 'peregrinos';
  const dosc = (f) => `${f.getFullYear()}-${dos(f.getMonth() + 1)}-${dos(f.getDate())}`;
  const iso = /^\d{4}-\d\d-\d\d$/, limpia = (l) => (Array.isArray(l) ? [...new Set(l.filter((n) => Number.isInteger(n) && n >= 0 && n <= 31))] : []);
  let yo = { inicio: '', vistos: [], piezas: [] }, habia = false;
  try { const g = JSON.parse(localStorage.getItem(CLAVE)); if (g) { habia = true; yo = { inicio: iso.test(g.inicio) ? g.inicio : '', vistos: limpia(g.vistos), piezas: limpia(g.piezas) }; } } catch (e) { /* sin memoria: se juega igual */ }
  // En iPhone, el icono de la pantalla de inicio estrena memoria: lo ya hecho viaja en la dirección (?g=)
  const traido = /^(\d{4}-\d\d-\d\d)_([\d.]*)$/.exec(new URLSearchParams(location.search).get('g') || '');
  if (traido && !habia && !previa) { const p = limpia(traido[2].split('.').filter(Boolean).map(Number)); yo = { inicio: traido[1], vistos: [...p], piezas: p }; }
  if (previa) { const f = new Date(); f.setDate(f.getDate() - previa + 1); yo.inicio = dosc(f); }
  const guarda = () => { try { localStorage.setItem(CLAVE, JSON.stringify(yo)); } catch (e) { /* idem */ } };
  const anota = (l, d) => { if (!yo[l].includes(d)) { yo[l].push(d); guarda(); } };
  if (traido && !habia) guarda();

  // ---------- calendario propio: el día 1 es el día en que cada uno empieza ----------
  const fecha = (d) => { const [y, m, n] = yo.inicio.split('-').map(Number); return new Date(y, m - 1, n + d - 1); };
  const medianoche = () => { const f = new Date(); return new Date(f.getFullYear(), f.getMonth(), f.getDate()); };
  const diaActual = () => (yo.inicio ? Math.max(1, Math.min(31, Math.round((medianoche() - fecha(1)) / 864e5) + 1)) : 0);
  const abierta = (d) => d <= diaActual();
  const cuando = (d) => { if (!yo.inicio) return `el día ${d}`; const n = d - diaActual(); return n === 1 ? 'mañana' : 'el ' + fecha(d).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', ''); };

  let tAviso; const aviso = (t) => { const a = $('#aviso'); ([...document.querySelectorAll('dialog[open]')].pop() || document.body).append(a); void a.offsetWidth; a.textContent = t;   /* dentro de la ventana abierta: si no, queda detrás */ a.classList.add('ver'); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('ver'), 2600); };
  const nodo = (tag, cls, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; };
  const nombre = (e) => e.d ? `Día ${e.d} · ${e.lugar}` : 'Antes de salir';

  // ---------- cartas ----------
  const tira = $('#tira'); let lis = [], elegida = -1;
  function pintaCartas() {
    const act = diaActual(); tira.textContent = '';
    lis = E.map((e) => {
      const li = nodo('li'), b = nodo('button', 'carta'), ab = abierta(e.d), v = VIDEOS.includes(e.d), hecha = yo.piezas.includes(e.d); b.type = 'button';
      if (!ab) b.classList.add('cerrada'); if (hecha) b.classList.add('hecha'); else if (ab && v) b.classList.add('lista'); if (e.d && e.d === act) b.classList.add('hoy');
      if (ab && v) { const im = nodo('img'); im.src = `img/${dos(e.d)}.webp`; im.alt = ''; im.loading = 'lazy'; im.decoding = 'async'; b.append(im); }
      else if (e.d) b.append(nodo('span', 'grande', e.d)), b.lastChild.setAttribute('aria-hidden', 'true');
      const t = nodo('span', 'texto'), q = nodo('span', 'que');
      q.append(nodo('i'), !ab ? `Se abre ${cuando(e.d)}` : hecha ? 'Pieza conseguida' : !v ? 'Vídeo en camino' : yo.vistos.includes(e.d) && e.d ? 'Responder' : 'Ver el vídeo');
      t.append(nodo('span', 'num', nombre(e)), nodo('span', 'tit', e.titulo), q); b.append(t);
      b.addEventListener('click', () => { if (elegida !== e.d) centra(e.d); else abre(e.d); });
      li.append(b); tira.append(li); return li;
    });
    $('#cuenta').textContent = yo.piezas.length;
    Mapa.estado(E.map((e) => !abierta(e.d) ? 'cerrada' : yo.piezas.includes(e.d) ? 'hecha' : 'abierta'));
    $('#estado').textContent = act === 31 ? 'El camino entero está abierto' : act ? `Hoy es tu día ${act}` : '';
    $('#empezar').textContent = act ? `Seguir: día ${act}` : 'Empezar hoy';
  }
  function centra(d, yaMismo) { const li = lis[d]; tira.scrollTo({ left: li.offsetLeft - (tira.clientWidth - li.offsetWidth) / 2, behavior: yaMismo || reduce ? 'auto' : 'smooth' }); }
  let pend = 0;
  function gira() {
    pend = 0; const c = tira.scrollLeft + tira.clientWidth / 2, paso = lis[1].offsetLeft - lis[0].offsetLeft; let cerca = 0, md = 1e9;
    lis.forEach((li, i) => {
      const o = (li.offsetLeft + li.offsetWidth / 2 - c) / paso, a = Math.abs(o); if (a < md) { md = a; cerca = i; }
      if (a > 4) return; const k = Math.max(-1.6, Math.min(1.6, o));
      li.firstChild.style.transform = reduce ? '' : `translateZ(${-Math.abs(k) * 70}px) rotateY(${-k * 30}deg)`;
    });
    if (cerca !== elegida && !document.body.classList.contains('en-portada')) {
      elegida = cerca; Mapa.lugar(cerca); $('#antes').disabled = cerca === 0; $('#despues').disabled = cerca === 31; $('#ir-hoy').disabled = cerca === diaActual();
    }
  }
  const pideGiro = () => { if (!pend) pend = requestAnimationFrame(gira); };
  tira.addEventListener('scroll', pideGiro, { passive: true }); addEventListener('resize', () => { if (elegida >= 0) centra(elegida, true); pideGiro(); });
  tira.addEventListener('focusin', (ev) => { if (!ev.target.matches(':focus-visible')) return; const i = lis.findIndex((l) => l.contains(ev.target)); if (i >= 0) centra(i); });
  $('#ir-hoy').addEventListener('click', () => centra(diaActual()));
  $('#antes').addEventListener('click', () => centra(Math.max(0, elegida - 1)));
  $('#despues').addEventListener('click', () => centra(Math.min(31, elegida + 1)));

  function entra(d) {
    document.body.classList.remove('en-portada'); $('#camino').inert = false; $('#portada').inert = true;
    centra(d, true); elegida = -1; gira();
  }
  $('#empezar').addEventListener('click', () => {
    if (!yo.inicio) { yo.inicio = dosc(new Date()); guarda(); pintaCartas(); }
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    entra(diaActual());
  });

  // ---------- ventanas ----------
  function muestra(dlg) { if (!dlg.open) dlg.showModal(); Mapa.pausa(true); }
  document.querySelectorAll('dialog').forEach((dlg) => {
    dlg.querySelector('[data-cerrar]').addEventListener('click', () => dlg.close());
    dlg.addEventListener('close', () => { const v = dlg.querySelector('video'); if (v) v.pause(); if (!document.querySelector('dialog[open]')) { pintaCartas(); Mapa.pausa(false); pideGiro(); } });
  });

  // ---------- etapa: primero el vídeo, después la pregunta ----------
  const hoja = $('#hoja'), delante = $('#delante'), detras = $('#detras'), pie = $('#et-pie');
  function vuelta(si) { hoja.classList.toggle('vuelta', si); delante.inert = si; detras.inert = !si; if (si) { const v = delante.querySelector('video'); if (v) v.pause(); } }
  const boton = (txt, cls, fn) => { const b = nodo('button', cls, txt); b.type = 'button'; b.addEventListener('click', fn); return b; };

  function abre(d) {
    const e = E[d];
    if (!abierta(d)) { aviso(`Esta etapa se abre ${cuando(d)}`); return; }
    $('#et-dia').textContent = nombre(e); $('#et-titulo').textContent = e.titulo;
    hoja.style.transition = 'none'; vuelta(false); void hoja.offsetWidth; hoja.style.transition = '';
    delante.textContent = ''; detras.textContent = '';
    if (!VIDEOS.includes(d)) {
      const c = nodo('div', 'vacio'); c.append(nodo('p', '', 'Fray Tomás viene de camino. El vídeo de esta etapa estará aquí muy pronto.')); delante.append(c); pie.textContent = ''; muestra($('#etapa')); return;
    }
    const v = nodo('video'); v.src = `video/${dos(d)}.mp4`; v.poster = `img/${dos(d)}.webp`; v.controls = true; v.playsInline = true; v.preload = 'metadata';
    v.addEventListener('ended', () => {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); if (v.webkitDisplayingFullscreen) v.webkitExitFullscreen();
      anota('vistos', d); pieEtapa(d); if (d && !yo.piezas.includes(d)) setTimeout(() => { if ($('#etapa').open && v.ended) pregunta(d); }, 700);
    });
    v.addEventListener('error', () => aviso('No se ha podido cargar el vídeo. Comprueba la conexión.'));
    delante.append(v); pieEtapa(d); muestra($('#etapa')); v.play().catch(() => {});
  }
  function pieEtapa(d) {
    pie.textContent = '';
    if (d === 0) { pie.append(boton('Invitar a alguien', 'boton', () => comparte('Peregrinos: Tierra Santa en 31 días con fray Tomás. Empiezas el día que quieras. ¿Te vienes?', URL_WEB))); return; }
    if (yo.piezas.includes(d)) { pie.append(boton('Ver la cruz', 'boton', () => { $('#etapa').close(); cruz(); })); return; }
    if (yo.vistos.includes(d)) { pie.append(boton('Ir a la pregunta', 'boton', () => pregunta(d))); return; }
    pie.append(nodo('p', '', 'Al terminar, una pregunta te dará la pieza.'), boton('Ya he visto el vídeo', 'enlace', () => { anota('vistos', d); pregunta(d); }));
  }
  function pregunta(d) {
    const e = E[d]; detras.textContent = ''; pie.textContent = '';
    detras.append(nodo('h2', '', e.p));
    const nota = nodo('p', 'nota'); nota.setAttribute('role', 'status');
    const orden = [0, 1, 2]; for (let i = 2; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[orden[i], orden[j]] = [orden[j], orden[i]]; }
    const ops = orden.map((k) => boton(e.r[k], 'opcion', (ev) => {
      if (k) { ev.currentTarget.classList.add('no'); ev.currentTarget.disabled = true; nota.textContent = ''; nota.append(nodo('span', 'casi', 'Casi. '), e.pista); return; }
      ops.forEach((o) => { o.disabled = true; }); ev.currentTarget.classList.add('si'); nota.textContent = ''; nota.append(nodo('b', '', 'Eso es. '), e.dato);
      const nueva = !yo.piezas.includes(d); anota('piezas', d); pie.textContent = '';
      const b = boton('Colocar mi pieza', 'boton', () => { $('#etapa').close(); cruz(nueva ? d : 0); }); pie.append(b); b.focus({ preventScroll: true });
    }));
    detras.append(...ops, nota);
    pie.append(boton('Volver a ver el vídeo', 'enlace', () => { vuelta(false); pieEtapa(d); const v = delante.querySelector('video'); v.currentTime = 0; v.play().catch(() => {}); }));
    vuelta(true);
  }

  // ---------- la cruz ----------
  const C = window.CRUZ, retablo = $('#retablo'); let imagen = null;
  const cargaCruz = () => imagen || (imagen = new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = 'img/cruz.webp'; }));
  function pintaPieza(im, p, grande) {
    const [x0, y0, x1, y1] = p.caja, f = grande ? 2 : Math.min(1, im.width / C.w), c = nodo('canvas', 'pieza'); c.width = Math.round((x1 - x0) * f); c.height = Math.round((y1 - y0) * f);
    Object.assign(c.style, { left: x0 / C.w * 100 + '%', top: y0 / C.h * 100 + '%', width: (x1 - x0) / C.w * 100 + '%', height: (y1 - y0) / C.h * 100 + '%' });
    const g = c.getContext('2d'), P = new Path2D(p.d); g.scale(f, f); g.translate(-x0, -y0); g.save(); g.clip(P); g.drawImage(im, 0, 0, C.w, C.h);
    g.globalCompositeOperation = 'source-atop'; g.lineWidth = 3; g.strokeStyle = 'rgba(11,10,8,.5)'; g.stroke(P); g.restore(); return c;
  }
  async function cruz(nueva) {
    if (!C) { aviso('No se ha podido cargar la cruz. Vuelve a abrir la página.'); return; }
    const n = yo.piezas.length, dlg = $('#cruz'), pc = $('#cr-pie'); retablo.textContent = ''; pc.textContent = '';
    retablo.classList.toggle('completa', n === 31 && !nueva); retablo.classList.toggle('mece', !nueva);
    $('#cr-titulo').textContent = n === 31 ? 'La cruz está completa' : n === 1 ? 'Tienes 1 pieza de 31' : `Tienes ${n} piezas de 31`;
    const N = 'http://www.w3.org/2000/svg', svg = document.createElementNS(N, 'svg'); svg.setAttribute('viewBox', `0 0 ${C.w} ${C.h}`); svg.setAttribute('aria-hidden', 'true');
    C.piezas.forEach((p) => {
      const h = document.createElementNS(N, 'path'); h.setAttribute('d', p.d); svg.append(h);
      if (!yo.piezas.includes(p.dia) || p.dia === nueva) { const t = document.createElementNS(N, 'text'); t.setAttribute('x', (p.caja[0] + p.caja[2]) / 2); t.setAttribute('y', (p.caja[1] + p.caja[3]) / 2); t.textContent = p.dia; svg.append(t); }
    });
    retablo.append(svg); muestra(dlg);
    let im; try { im = await cargaCruz(); } catch (e) { imagen = null; aviso('No se ha podido cargar la cruz. Comprueba la conexión.'); return; }
    let ficha = null;
    C.piezas.forEach((p) => { if (!yo.piezas.includes(p.dia)) return; const c = pintaPieza(im, p, p.dia === nueva); retablo.append(c); if (p.dia === nueva) ficha = c; });
    const acaba = () => {
      if (ficha) ficha.classList.remove('nueva'); retablo.classList.add('mece'); if (n === 31) retablo.classList.add('completa'); pc.textContent = '';
      if (n === 31) pc.append(nodo('p', '', 'Ante esta cruz rezaba san Francisco en San Damián. Buen camino de regreso: paz y bien.'), boton('Compartir la peregrinación', 'boton', () => comparte('He completado la Cruz de San Damián peregrinando por Tierra Santa con fray Tomás.', URL_WEB)));
      else if (n === 0) pc.append(nodo('p', '', 'Cada número es un día. Responde a su pregunta y la pieza será tuya.'));
      else if (nueva && nueva < 31) pc.append(nodo('p', '', abierta(nueva + 1) ? `Sigue el camino: ${E[nueva + 1].titulo}.` : `La próxima etapa, ${E[nueva + 1].titulo}, se abre ${cuando(nueva + 1)}.`), boton('Compartir esta etapa', 'enlace', () => comparte(`Hoy he estado en ${E[nueva].titulo} con fray Tomás. ¿Te vienes?`, URL_WEB)));
      else pc.append(nodo('p', '', 'Cada número que falta es un día del camino.'));
    };
    if (!ficha || reduce || !ficha.animate) { acaba(); return; }
    ficha.classList.add('nueva'); const R = retablo.getBoundingClientRect(), f = ficha.getBoundingClientRect();
    const dx = R.left + R.width / 2 - f.left - f.width / 2, dy = R.top + R.height / 2 - f.top - f.height / 2, s = Math.min(3, R.width * .6 / f.width), z = 'translateZ(60px) ';
    ficha.animate([
      { transform: `${z}translate(${dx}px,${dy}px) rotateY(-200deg) scale(${s * .4})`, opacity: 0, easing: 'cubic-bezier(.22,1,.36,1)' },
      { transform: `${z}translate(${dx}px,${dy}px) rotateY(0deg) scale(${s})`, opacity: 1, offset: .38, easing: 'linear' },
      { transform: `${z}translate(${dx}px,${dy}px) rotateY(14deg) scale(${s})`, opacity: 1, offset: .62, easing: 'cubic-bezier(.65,0,.35,1)' },
      { transform: 'translateZ(10px) translate(0,0) rotateY(0deg) scale(1)', opacity: 1 }
    ], { duration: 3800 }).finished.then(acaba, () => {});
  }
  $('#ver-cruz').addEventListener('click', () => cruz());

  async function comparte(texto, url) {
    if (navigator.share) { try { await navigator.share({ text: texto, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    open('https://wa.me/?text=' + encodeURIComponent(texto + ' ' + url), '_blank', 'noopener');
  }

  // ---------- arranque ----------
  Mapa.crea($('#mapa'), E, (i) => { if (!document.body.classList.contains('en-portada')) centra(i); });
  pintaCartas(); Mapa.general(); pideGiro();
  if (previa) entra(previa);
  let dia = diaActual(); document.addEventListener('visibilitychange', () => { if (!document.hidden && diaActual() !== dia && !document.querySelector('dialog[open]')) { dia = diaActual(); pintaCartas(); pideGiro(); } });

  // ---------- ayuda y empezar de nuevo ----------
  document.querySelectorAll('[data-abre]').forEach((b) => b.addEventListener('click', () => { if (b.dataset.abre === 'guardar') prepara(); muestra($('#' + b.dataset.abre)); }));
  const otra = $('#otra-vez'), seguro = $('#seguro');
  otra.addEventListener('click', () => { otra.hidden = true; seguro.hidden = false; });
  $('#no-borrar').addEventListener('click', () => { otra.hidden = false; seguro.hidden = true; });
  $('#si-borrar').addEventListener('click', () => { yo = { inicio: '', vistos: [], piezas: [] }; guarda(); location.href = location.pathname; });

  // ---------- guardar en el móvil ----------
  const ua = navigator.userAgent, iphone = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), android = /Android/.test(ua);
  const dentro = /FBAN|FBAV|Instagram|musical_ly|TikTok|Bytedance|Line\/|; wv\)/i.test(ua) || (iphone && !/Safari\//.test(ua));   // navegador de otra aplicación
  const instalada = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  let ofrece = null;
  if (instalada) document.querySelectorAll('[data-abre="guardar"]').forEach((b) => { b.hidden = true; });
  if (iphone) { const m = $('link[rel=manifest]'); if (m) m.remove(); }     // así el icono conserva la dirección con lo ya hecho
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); ofrece = e; if ($('#guardar').open) prepara(); });
  addEventListener('appinstalled', () => { ofrece = null; document.querySelectorAll('dialog[open]').forEach((d) => d.close()); aviso('Guardado. Busca la cara de fray Tomás entre tus aplicaciones.'); });
  function prepara() {
    const caso = dentro ? 'dentro' : ofrece ? 'boton' : iphone ? 'iphone' : android ? 'android' : 'ordenador';
    document.querySelectorAll('#guardar [data-caso]').forEach((n) => { n.hidden = n.dataset.caso !== caso; });
    document.querySelectorAll('.navegador').forEach((n) => { n.textContent = iphone ? 'Safari' : 'Chrome'; });
    if (iphone && !dentro && yo.inicio && !previa) history.replaceState(null, '', `?g=${yo.inicio}_${yo.piezas.join('.')}`);
  }
  $('#guardar').addEventListener('close', () => { if (traido || /[?&]g=/.test(location.search)) history.replaceState(null, '', location.pathname); });
  $('#instalar').addEventListener('click', async () => { if (!ofrece) return; const o = ofrece; ofrece = null; o.prompt(); await o.userChoice; prepara(); });
  document.querySelectorAll('.copiar').forEach((b) => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(URL_WEB); aviso('Dirección copiada'); } catch (e) { aviso('Mantén pulsada la dirección para copiarla'); }
  }));
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
