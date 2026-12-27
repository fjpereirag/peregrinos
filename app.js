// Peregrinos: camino de 31 días, vídeo del día, pregunta y puzle de la Cruz de San Damián.
(function () {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const E = window.ETAPAS, VIDEOS = window.VIDEOS || [], reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const URL_WEB = 'https://fjpereirag.github.io/peregrinos/';
  const dos = (n) => String(n).padStart(2, '0');

  // ---------- lo que lleva hecho cada peregrino (se guarda solo en su móvil) ----------
  // Para revisar cualquier día: ?previa=12 (la página se comporta como si fuera el día 12 del camino)
  const pedida = parseInt(new URLSearchParams(location.search).get('previa'), 10) || 0, previa = Math.min(31, pedida);   // ?previa=32: camino terminado, para ver el certificado
  const CLAVE = previa ? 'peregrinos-previa' : 'peregrinos';
  const dosc = (f) => `${f.getFullYear()}-${dos(f.getMonth() + 1)}-${dos(f.getDate())}`;
  const iso = /^\d{4}-\d\d-\d\d$/, limpia = (l) => (Array.isArray(l) ? [...new Set(l.filter((n) => Number.isInteger(n) && n >= 0 && n <= 31))] : []);
  let yo = { inicio: '', vistos: [], piezas: [] };
  try { const g = JSON.parse(localStorage.getItem(CLAVE)); if (g) yo = { inicio: iso.test(g.inicio) ? g.inicio : '', fin: iso.test(g.fin) ? g.fin : '', vistos: limpia(g.vistos), piezas: limpia(g.piezas) }; } catch (e) { /* sin memoria: se juega igual */ }
  if (previa) { const f = new Date(); f.setDate(f.getDate() - previa + 1); yo.inicio = dosc(f); }
  if (pedida === 32) yo.piezas = Array.from({ length: 31 }, (_, i) => i + 1);
  const guarda = () => { try { localStorage.setItem(CLAVE, JSON.stringify(yo)); } catch (e) { /* idem */ } };
  const anota = (l, d) => { if (!yo[l].includes(d)) { yo[l].push(d); guarda(); } };

  // ---------- cada uno a su ritmo: acertar la pregunta abre la etapa siguiente al momento; los días que pasan también abren etapas ----------
  const fecha = (d) => { const [y, m, n] = yo.inicio.split('-').map(Number); return new Date(y, m - 1, n + d - 1); };
  const medianoche = () => { const f = new Date(); return new Date(f.getFullYear(), f.getMonth(), f.getDate()); };
  const porFecha = () => (yo.inicio ? Math.max(1, Math.min(31, Math.round((medianoche() - fecha(1)) / 864e5) + 1)) : 0);
  const tope = () => (yo.inicio ? Math.min(31, Math.max(porFecha(), 1 + Math.max(0, ...yo.piezas))) : 0);
  const abierta = (d) => d <= tope();
  // por dónde va: la primera etapa abierta que aún no tiene su pieza
  const diaActual = () => { const n = tope(); for (let d = previa || 1; d <= n; d++) if (!yo.piezas.includes(d)) return d; return n; };
  const cuando = (d) => `al acabar el día ${d - 1}`;

  let tAviso; const aviso = (t) => { const a = $('#aviso'); ([...document.querySelectorAll('dialog[open]')].pop() || document.body).append(a); void a.offsetWidth; a.textContent = t;   /* dentro de la ventana abierta: si no, queda detrás */ a.classList.add('ver'); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('ver'), 2600); };
  const nodo = (tag, cls, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; };
  const nombre = (e) => e.d ? `Día ${e.d} · ${e.lugar}` : 'Antes de salir';

  // ---------- cartas ----------
  const tira = $('#tira'); let lis = [], fin = null, elegida = -1;
  function pintaCartas() {
    const act = diaActual(); tira.textContent = '';
    lis = E.map((e) => {
      const li = nodo('li'), b = nodo('button', 'carta'), ab = abierta(e.d), v = VIDEOS.includes(e.d), hecha = yo.piezas.includes(e.d); b.type = 'button';
      if (!ab) b.classList.add('cerrada'); if (hecha) b.classList.add('hecha'); else if (ab) b.classList.add('lista'); if (e.d && e.d === act) b.classList.add('hoy');
      if (ab) { const im = nodo('img'); im.src = `img/${dos(e.d)}.webp`; im.alt = ''; im.loading = 'lazy'; im.decoding = 'async'; b.append(im); }
      else if (e.d) b.append(nodo('span', 'grande', e.d)), b.lastChild.setAttribute('aria-hidden', 'true');
      const t = nodo('span', 'texto'), q = nodo('span', 'que');
      q.append(!ab ? `Se abre ${cuando(e.d)}` : hecha ? 'Pieza conseguida' : v && yo.vistos.includes(e.d) ? 'Responder' : 'Entrar');
      t.append(nodo('span', 'num', e.d && e.d === act ? `Tu etapa · Día ${e.d}` : nombre(e)), nodo('span', 'tit', e.titulo), q); b.append(t);
      b.addEventListener('click', () => { centra(e.d); ficha(e.d); });
      li.append(b); if (e.d) tira.append(li); return li;   // la invitación (0) va en la portada, no en el camino
    });
    // al final del camino, el certificado
    const n = yo.piezas.length, b = nodo('button', 'carta final' + (n === 31 ? ' hoy lista' : ' cerrada')), t = nodo('span', 'texto'); b.type = 'button';
    t.append(nodo('span', 'num', 'Al final del camino'), nodo('span', 'tit', 'Certificado del peregrino'), nodo('span', 'que', n === 31 ? 'Recoger' : n === 30 ? 'Te falta 1 pieza' : `Te faltan ${31 - n} piezas`)); b.append(t);
    b.addEventListener('click', certificado); fin = nodo('li'); fin.append(b); tira.append(fin);
    $('#cuenta').textContent = n;
    $('#empezar').textContent = act ? `Seguir: día ${act}` : 'Empezar hoy';
  }
  // ---------- el camino: una senda vertical y fray Tomás andando por ella ----------
  const camino = $('#camino'), ruta = $('#ruta'), senda = $('#senda'), fray = $('#fray'), irHoy = $('#ir-hoy');
  const medio = (li) => li.offsetTop + li.offsetHeight / 2;
  function centra(d, yaMismo) { camino.scrollTo({ top: tira.offsetTop + medio(lis[d]) - camino.clientHeight * .5, behavior: yaMismo || reduce ? 'auto' : 'smooth' }); }
  let P = [];
  const xEn = (y) => { let i = 0; while (i < P.length - 2 && y > P[i + 1].y) i++; const a = P[i], b = P[i + 1], u = Math.max(0, Math.min(1, (y - a.y) / (b.y - a.y))); return a.x + (b.x - a.x) * u * u * (3 - 2 * u); };
  const OLIVO = '<ellipse cx="0" cy="1" rx="17" ry="4" fill="#5E4E3B" opacity=".13"/><path d="M-3 0C-2-9-6-13-9-19M2 0C1-10 5-14 9-20M-3 0H3L2-14H-2Z" fill="#8A6F4D" stroke="#8A6F4D" stroke-width="2.4" stroke-linecap="round"/><g fill="#8C9A6A"><circle cx="-11" cy="-24" r="10"/><circle cx="11" cy="-25" r="10"/><circle cx="0" cy="-33" r="12"/></g><g fill="#A9B585"><circle cx="-13" cy="-28" r="6"/><circle cx="8" cy="-31" r="6"/><circle cx="-2" cy="-39" r="7"/></g>';
  const PIEDRAS = '<path d="M-9 2C-10-5-3-8 1-5 4-9 11-5 10 2Z" fill="#D9C7A2"/><path d="M-9 2C-10-5-3-8 1-5-1-3-3 0-2 2Z" fill="#C6B189"/>';
  function pintaSenda() {
    const top = tira.offsetTop, carril = lis[1].firstChild.offsetLeft + lis[1].offsetLeft, act = diaActual(), al = ruta.offsetHeight, an = ruta.offsetWidth;
    P = lis.slice(1).map((li, i) => ({ x: carril * (i % 2 ? .71 : .29), y: top + medio(li) })); P.unshift({ x: carril * .6, y: P[0].y - 150 });   // P[d] es la marca del día d
    P.push({ x: carril * .71, y: top + medio(fin) });
    let d = `M${P[0].x} ${P[0].y}`; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], m = (a.y + b.y) / 2; d += `C${a.x} ${m} ${b.x} ${m} ${b.x} ${b.y}`; }
    let h = `<path d="${d}" class="borde"/><path d="${d}" class="tierra"/><path d="${d}" class="huellas"/>`;
    const libre = carril * .71 - 23, k = Math.min(1.25, libre / 46);
    E.forEach((e, i) => { if (!e.d) return; const p = P[i], izq = p.x > carril / 2;
      h += `<g class="monumento${abierta(e.d) ? '' : ' lejos'}" transform="translate(${izq ? libre / 2 + 1 : carril - libre / 2 - 1} ${p.y + 22})scale(${k.toFixed(3)})">${window.MONUMENTOS[e.d]}</g>`;
      const pm = p.y + 74; if (i % 3 === 1) h += `<g transform="translate(${xEn(pm) > carril / 2 ? 13 : carril - 13} ${pm + 12})scale(.62)">${OLIVO}</g>`; else if (i % 3 === 2) h += `<g transform="translate(${xEn(pm) > carril / 2 ? 12 : carril - 12} ${pm + 6})scale(.8)">${PIEDRAS}</g>`;
      const c = yo.piezas.includes(e.d) ? 'hecha' : abierta(e.d) ? 'abierta' : 'cerrada';
      h += `<circle cx="${p.x}" cy="${p.y}" r="${e.d === act ? 11 : 8}" class="hito ${c}"/>${c === 'hecha' ? `<path d="M${p.x - 4} ${p.y}l3 3.4 5.4-6.6" class="visto"/>` : ''}`; });
    const pf = P[32], ya = yo.piezas.length === 31;
    h += `<g class="monumento${ya ? '' : ' lejos'}" transform="translate(${libre / 2 + 1} ${pf.y + 22})scale(${k.toFixed(3)})">${window.MONUMENTOS[32]}</g><circle cx="${pf.x}" cy="${pf.y}" r="11" class="hito ${ya ? 'abierta' : 'cerrada'}"/>`;
    senda.setAttribute('viewBox', `0 0 ${an} ${al}`); senda.style.height = al + 'px'; senda.innerHTML = h;
  }
  let pend = 0, para = 0, antesY = -1;
  function gira() {
    pend = 0; if (document.body.classList.contains('en-portada') || !P.length) return;
    const alto = camino.clientHeight, c = camino.scrollTop + alto * .5, top = tira.offsetTop; let cerca = 1, md = 1e9;
    lis.concat(fin).forEach((li, i) => {
      if (!i) return;
      const o = top + medio(li) - c, a = Math.abs(o); if (a < md && i < 32) { md = a; cerca = i; }
      if (a > alto) return; const k = Math.max(-1, Math.min(1, o / (alto * .62)));
      li.firstChild.style.transform = reduce ? '' : `rotateX(${(-k * 22).toFixed(2)}deg) scale(${(1 - Math.abs(k) * .13).toFixed(3)})`;
    });
    elegida = cerca;
    const y = Math.max(P[1].y, Math.min(P[P.length - 2].y, c)); fray.style.transform = `translate(${xEn(y).toFixed(1)}px,${y.toFixed(1)}px)`;
    if (antesY >= 0 && Math.abs(y - antesY) > .5) { fray.classList.add('anda'); clearTimeout(para); para = setTimeout(() => fray.classList.remove('anda'), 260); } antesY = y;
    const hoy = Math.abs(top + medio(lis[diaActual()]) - c) > alto * .55; irHoy.hidden = !hoy;
  }
  const pideGiro = () => { if (!pend) pend = requestAnimationFrame(gira); };
  const recoloca = () => { pintaSenda(); pideGiro(); };
  camino.addEventListener('scroll', pideGiro, { passive: true });
  addEventListener('resize', () => { const d = elegida; recoloca(); if (d >= 0) centra(d, true); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { const d = elegida; recoloca(); if (d >= 0) centra(d, true); });
  irHoy.addEventListener('click', () => centra(diaActual()));

  function entra(d) {
    document.body.classList.remove('en-portada'); $('#camino').inert = false; $('#portada').inert = true;
    pintaSenda(); const desde = Math.max(1, d - 1); centra(desde, true); gira(); setTimeout(() => centra(d), 350);   // llega andando desde la etapa anterior
  }
  // volver a la pantalla inicial; lo recorrido se conserva
  $('#inicio').addEventListener('click', () => {
    pintaCartas(); document.body.classList.add('en-portada'); $('#camino').inert = true; $('#portada').inert = false; antesY = -1; $('#empezar').focus({ preventScroll: true });
  });
  $('#empezar').addEventListener('click', () => {
    if (!yo.inicio) { yo.inicio = dosc(new Date()); guarda(); pintaCartas(); }
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    entra(diaActual());
  });

  $('#te-vienes').addEventListener('click', () => abre(0));

  // ---------- ventanas ----------
  function muestra(dlg) { if (!dlg.open) dlg.showModal(); }
  document.querySelectorAll('dialog').forEach((dlg) => {
    dlg.querySelector('[data-cerrar]').addEventListener('click', () => dlg.close());
    dlg.addEventListener('close', () => { const v = dlg.querySelector('video'); if (v) v.pause(); if (dlg.id !== 'dia' && $('#dia').open) ficha(enFicha); if (!document.querySelector('dialog[open]')) { pintaCartas(); recoloca(); } });
  });

  // ---------- la pantalla del día: mensaje, vídeo y oración, sin tener que deslizar ----------
  const hojaDia = $('#ficha'); let enFicha = 0;
  function ficha(d) {
    if (!abierta(d)) { aviso(`Esta etapa se abre ${cuando(d)}`); return; }
    const e = E[d], x = window.TEXTOS[d], visto = yo.vistos.includes(d), hecha = yo.piezas.includes(d), hay = VIDEOS.includes(d); enFicha = d;
    $('#dia-num').textContent = nombre(e); $('#dia-titulo').textContent = e.titulo; $('#dia-dibujo').innerHTML = window.MONUMENTOS[d]; hojaDia.textContent = '';
    // la primera pregunta abre y la última cierra: se destacan sin cambiar el texto
    const m = nodo('p', 'mensaje'), [, abre1, medio1, cierre] = x.t.match(/^(¿[^?]*\?)?([\s\S]*?)(¿[^?]*\?)?$/);
    if (abre1) m.append(nodo('strong', '', abre1)); m.append(medio1.trim()); if (cierre) m.append(nodo('em', '', cierre));
    const acc = nodo('div', 'acciones');
    if (hay) {
      const b = boton('', 'ver' + (visto && !hecha ? ' claro' : ''), () => abre(d)), im = nodo('img'); im.src = `img/${dos(d)}.webp`; im.alt = '';
      b.append(im, nodo('span', '', visto || hecha ? 'Volver a ver el vídeo' : 'Ver el vídeo')); b.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>'); acc.append(b);
      if (visto && !hecha) acc.append(boton('Responder a la pregunta', 'boton', () => abre(d, true)));
    } else acc.append(nodo('p', 'pronto', 'El vídeo de esta etapa llegará muy pronto.'));
    const o = nodo('section', 'oracion'); o.append(nodo('h2', '', 'Oración'), nodo('p', '', x.o));
    hojaDia.append(m, acc, o); muestra($('#dia')); cabe();
  }
  // fray Tomás camina hasta la etapa y se abre su pantalla
  const sigue = (d) => setTimeout(() => { centra(d); setTimeout(() => { if (!document.querySelector('dialog[open]')) ficha(d); }, reduce ? 0 : 1100); }, 60);
  function cabe() { if (!$('#dia').open) return; let n = 23; do { hojaDia.style.fontSize = n + 'px'; n -= .5; } while (hojaDia.scrollHeight > hojaDia.clientHeight + 1 && n >= 15); hojaDia.scrollTop = 0; }
  addEventListener('resize', cabe); if (document.fonts && document.fonts.ready) document.fonts.ready.then(cabe);

  // ---------- certificado ----------
  let papel = null;
  function certificado() {
    if (yo.piezas.length < 31) { aviso('Te espera cuando completes la cruz'); return; }
    if (!yo.fin) { yo.fin = dosc(new Date()); if (!previa) guarda(); }
    $('#ce-datos').hidden = false; $('#ce-listo').hidden = true; muestra($('#certificado'));
  }
  $('#ce-datos').addEventListener('submit', async (ev) => {
    ev.preventDefault(); const quien = $('#ce-nombre').value.trim().replace(/\s+/g, ' '); if (!quien) { aviso('Escribe tu nombre'); return; }
    const [y, m, n] = yo.fin.split('-').map(Number), c = await window.CERTIFICADO(quien, new Date(y, m - 1, n).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }));
    const b = await new Promise((ok) => c.toBlob(ok, 'image/png')); papel = new File([b], 'certificado-peregrino.png', { type: 'image/png' });
    const im = $('#ce-imagen'); URL.revokeObjectURL(im.src); im.src = URL.createObjectURL(papel); im.alt = `Certificado del peregrino a nombre de ${quien}`;
    $('#ce-nombre').blur(); $('#ce-datos').hidden = true; $('#ce-listo').hidden = false;
  });
  $('#ce-otro').addEventListener('click', () => { $('#ce-datos').hidden = false; $('#ce-listo').hidden = true; });
  $('#ce-guardar').addEventListener('click', async () => {
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [papel] })) { try { await navigator.share({ files: [papel] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const a = nodo('a'); a.href = $('#ce-imagen').src; a.download = papel.name; document.body.append(a); a.click(); a.remove(); aviso('Certificado guardado en Descargas');
  });

  // ---------- etapa: primero el vídeo, después la pregunta ----------
  const hoja = $('#hoja'), delante = $('#delante'), detras = $('#detras'), pie = $('#et-pie');
  function vuelta(si) { hoja.classList.toggle('vuelta', si); delante.inert = si; detras.inert = !si; if (si) { const v = delante.querySelector('video'); if (v) v.pause(); } }
  const boton = (txt, cls, fn) => { const b = nodo('button', cls, txt); b.type = 'button'; b.addEventListener('click', fn); return b; };

  function abre(d, preguntar) {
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
    delante.append(v); pieEtapa(d); muestra($('#etapa')); if (preguntar) pregunta(d); else v.play().catch(() => {});
  }
  function pieEtapa(d) {
    pie.textContent = '';
    if (d === 0) { pie.append(boton('Invitar a alguien', 'boton', () => comparte('Peregrinos: Tierra Santa en 31 días con fray Tomás. Empiezas el día que quieras. ¿Te vienes?', URL_WEB))); return; }
    if (yo.piezas.includes(d)) { pie.append(boton('Ver la cruz', 'boton', () => { $('#etapa').close(); $('#dia').close(); cruz(); })); return; }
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
      const b = boton('Colocar mi pieza', 'boton', () => { $('#etapa').close(); $('#dia').close(); cruz(nueva ? d : 0); }); pie.append(b); b.focus({ preventScroll: true });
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
      if (n === 31) pc.append(nodo('p', '', 'Ante esta cruz rezaba san Francisco en San Damián. Buen camino de regreso: paz y bien.'), boton('Recoger mi certificado', 'boton', () => { $('#cruz').close(); certificado(); }), boton('Compartir la peregrinación', 'enlace', () => comparte('He completado la Cruz de San Damián peregrinando por Tierra Santa con fray Tomás.', URL_WEB)));
      else if (n === 0) pc.append(nodo('p', '', 'Cada número es un día. Responde a su pregunta y la pieza será tuya.'));
      else if (nueva && nueva < 31) pc.append(boton(`Seguir: ${E[nueva + 1].titulo}`, 'boton', () => { dlg.close(); sigue(nueva + 1); }), boton('Compartir esta etapa', 'enlace', () => comparte(`Hoy he estado en ${E[nueva].titulo} con fray Tomás. ¿Te vienes?`, URL_WEB)));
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
  pintaCartas();
  if (previa) entra(previa);
  let dia = diaActual(); document.addEventListener('visibilitychange', () => { if (!document.hidden && diaActual() !== dia && !document.querySelector('dialog[open]')) { dia = diaActual(); pintaCartas(); recoloca(); } });

  // ---------- ayuda y empezar de nuevo ----------
  document.querySelectorAll('[data-abre]').forEach((b) => b.addEventListener('click', () => muestra($('#' + b.dataset.abre))));
  const otra = $('#otra-vez'), seguro = $('#seguro');
  otra.addEventListener('click', () => { otra.hidden = true; seguro.hidden = false; });
  $('#no-borrar').addEventListener('click', () => { otra.hidden = false; seguro.hidden = true; });
  $('#si-borrar').addEventListener('click', () => { yo = { inicio: '', vistos: [], piezas: [] }; guarda(); location.href = location.pathname; });

  $('#copiar').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(URL_WEB); aviso('Enlace copiado'); } catch (e) { aviso('Mantén pulsada la dirección para copiarla'); }
  });
  // La versión anterior se podía instalar: se retira lo que dejó guardado
  if ('serviceWorker' in navigator) navigator.serviceWorker.getRegistrations().then((l) => l.forEach((r) => { if (r.scope.includes('/peregrinos/')) r.unregister(); })).catch(() => {});
  if (window.caches) caches.keys().then((l) => l.filter((n) => n.startsWith('peregrinos-')).forEach((n) => caches.delete(n))).catch(() => {});
})();
