// Mapa 3D de Tierra Santa a pleno día. Relieve y vuelo de cámara: de «Una buena noticia para ti»; ruta de luz: de «El paso».
window.Mapa = (function () {
  'use strict';
  const LON0 = 34.2, DLON = 1.8, LAT1 = 33.4, DLAT = 2.4, K = 0.00055;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, u) => a + (b - a) * u;
  const suave = (x) => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  let renderer, scene, camera, luces = [], pos = [], curva, activo = false, raf = 0, ultimo = 0, tocar = () => {};
  let ahora = { x: 1, z: 1.5, dist: 30, el: 58, az: 0, alza: .2 }, desde = null, hasta = null, t0 = 0, dur = 1, sel = -1;

  function alturaEn(x, z) {
    const H = window.HGT, j = clamp((x + 9) / 18) * (H.w - 1), i = clamp((z + 12) / 24) * (H.h - 1);
    const j0 = Math.min(H.w - 2, j | 0), i0 = Math.min(H.h - 2, i | 0), u = j - j0, v = i - i0, d = H.d, k = i0 * H.w + j0;
    return lerp(lerp(d[k], d[k + 1], u), lerp(d[k + H.w], d[k + H.w + 1], u), v) * K;
  }
  // chinchetas: roja con número = abierta, verde = pieza conseguida, blanca pequeña = todavía cerrada
  function chincheta(tipo, n) {
    const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'), cerrada = tipo === 'cerrada';
    g.beginPath(); g.arc(48, 48, cerrada ? 24 : 38, 0, 6.2832); g.fillStyle = cerrada ? '#fffaf0' : tipo === 'hecha' ? '#2f6b34' : '#9b2a1c'; g.fill();
    g.lineWidth = cerrada ? 7 : 8; g.strokeStyle = cerrada ? '#8a6f4d' : '#fffaf0'; g.stroke();
    if (!cerrada) { g.fillStyle = '#fffaf0'; g.font = '700 42px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 48, 51); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  function borde() {   // el mapa se funde con el cielo en los bordes
    const c = document.createElement('canvas'); c.width = 180; c.height = 240; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 180, 240);
    g.filter = 'blur(9px)'; g.fillStyle = '#fff'; g.fillRect(20, 20, 140, 200); return new THREE.CanvasTexture(c);
  }
  function grano() {   // rugosidad fina para que el relieve no se vea borroso de cerca
    const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), im = g.createImageData(n, n);
    const r = new Float32Array(n * n); let s = 7;
    for (const [paso, a] of [[16, 60], [8, 46], [4, 34], [2, 22]]) {
      const m = n / paso, b = Array.from({ length: m * m }, () => (s = (s * 16807) % 2147483647) / 2147483647 - .5);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const X = x / paso, Y = y / paso, x0 = X | 0, y0 = Y | 0, u = X - x0, v = Y - y0, x1 = (x0 + 1) % m, y1 = (y0 + 1) % m;
        r[y * n + x] += a * lerp(lerp(b[y0 * m + x0], b[y0 * m + x1], u), lerp(b[y1 * m + x0], b[y1 * m + x1], u), v);
      }
    }
    for (let i = 0; i < n * n; i++) { im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = 128 + r[i]; im.data[i * 4 + 3] = 255; }
    g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(12, 16); return t;
  }

  function crea(lienzo, etapas, alTocar) {      // sin 3D (o si un archivo no carga) queda el mapa plano y todo lo demás funciona
    try { return monta(lienzo, etapas, alTocar); }
    catch (e) { renderer = null; activo = false; document.body.classList.add('sin-3d'); return false; }
  }
  function monta(lienzo, etapas, alTocar) {
    tocar = alTocar; if (!window.HGT) throw new Error('falta el relieve');
    renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75)); renderer.setClearColor(0x000000, 0);
    scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xe4f0ee, 24, 60);
    camera = new THREE.PerspectiveCamera(46, 1, .05, 120);
    const luna = new THREE.DirectionalLight(0xfff2d8, 2.1); luna.position.set(-7, 7, -5); scene.add(luna);
    scene.add(new THREE.HemisphereLight(0xffffff, 0xe6d3ae, 2.1));
    const H = window.HGT, geo = new THREE.PlaneGeometry(18, 24, H.w - 1, H.h - 1).rotateX(-Math.PI / 2), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, H.d[i] * K);
    geo.computeVertexNormals();
    const tex = new THREE.TextureLoader().load('assets/terreno-dia.jpg'); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    scene.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex, bumpMap: grano(), bumpScale: 2, alphaMap: borde(), transparent: true })));

    // cada etapa en su sitio; las que casi coinciden (Jerusalén, Nazaret, el lago) se separan un poco para verse
    pos = etapas.map((e) => ({ x: (e.c[1] - LON0) / DLON * 18 - 9, z: (LAT1 - e.c[0]) / DLAT * 24 - 12 }));
    const MIN = .56;
    for (let k = 0; k < 60; k++) for (let a = 1; a < pos.length; a++) for (let b = a + 1; b < pos.length; b++) {
      let dx = pos[b].x - pos[a].x, dz = pos[b].z - pos[a].z, q = Math.hypot(dx, dz);
      if (q >= MIN) continue; if (q < .001) { dx = Math.cos(b * 2.4); dz = Math.sin(b * 2.4); q = 1; }
      const f = (MIN - Math.min(q, MIN)) / 2 / q || .05; pos[a].x -= dx * f; pos[a].z -= dz * f; pos[b].x += dx * f; pos[b].z += dz * f;
    }
    pos.forEach((q) => { q.y = alturaEn(q.x, q.z); });
    luces = pos.map((q, i) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ depthWrite: false, depthTest: false, fog: false, transparent: true }));
      s.position.set(q.x, q.y + .09, q.z); s.visible = i > 0; scene.add(s); return s;
    });
    const pts = []; const cr = new THREE.CatmullRomCurve3(pos.slice(1).map((q) => new THREE.Vector3(q.x, 0, q.z)), false, 'centripetal');
    for (let i = 0; i <= 900; i++) { const v = cr.getPoint(i / 900); v.y = alturaEn(v.x, v.z) + .05; pts.push(v); }
    const g2 = new THREE.BufferGeometry().setFromPoints(pts);
    curva = new THREE.Line(g2, new THREE.LineBasicMaterial({ color: 0x9b2a1c, transparent: true, opacity: .95, depthTest: false }));
    const falta = new THREE.Line(g2.clone(), new THREE.LineBasicMaterial({ color: 0x7a4a2a, transparent: true, opacity: .22, depthTest: false }));
    scene.add(falta, curva);

    medida(); addEventListener('resize', medida);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) sigue(); });
    let px = 0, py = 0;
    lienzo.addEventListener('pointerdown', (e) => { px = e.clientX; py = e.clientY; });
    lienzo.addEventListener('pointerup', (e) => {
      if (Math.hypot(e.clientX - px, e.clientY - py) > 12) return;
      let mejor = -1, md = 34; const v = new THREE.Vector3();
      luces.forEach((s, i) => { if (!i) return; v.copy(s.position).project(camera); const q = Math.hypot((v.x * .5 + .5) * innerWidth - e.clientX, (-v.y * .5 + .5) * innerHeight - e.clientY); if (q < md) { md = q; mejor = i; } });
      if (mejor > 0) tocar(mejor);
    });
    activo = true; sigue(); return true;
  }
  function medida() {
    const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < .8 ? 48 : 36;
    camera.setViewOffset(w, h, 0, h * ahora.alza, w, h); camera.updateProjectionMatrix(); sigue();
  }
  let estados = [];
  function estado(lista) {      // 'cerrada' | 'abierta' | 'hecha' para cada etapa
    estados = lista; if (!renderer) return;
    const ult = lista.lastIndexOf('abierta') > lista.lastIndexOf('hecha') ? lista.lastIndexOf('abierta') : lista.lastIndexOf('hecha');
    curva.geometry.setDrawRange(0, ult < 1 ? 0 : Math.round((ult - 1) / 30 * 900) + 1);
    luces.forEach((s, i) => { if (!i || s.userData.e === lista[i]) return; s.userData.e = lista[i]; if (s.material.map) s.material.map.dispose(); s.material.map = chincheta(lista[i], i); s.material.needsUpdate = true; });
    sigue();
  }
  function vuela(a, ms) {
    if (!renderer) return;
    desde = { ...ahora }; hasta = { ...ahora, ...a }; dur = reduce ? 1 : ms; t0 = performance.now(); sigue();
  }
  const general = () => { sel = -1; vuela({ x: .9, z: -.6, dist: innerWidth / innerHeight < .8 ? 28 : 28, el: 54, az: -6, alza: .34 }, 3200); };
  function lugar(i) {
    if (!renderer || sel === i) return; sel = i;
    if (i < 1) { vuela({ x: .9, z: 0, dist: 21, el: 50, az: -6, alza: .22 }, 1600); return; }
    vuela({ x: pos[i].x, z: pos[i].z, dist: 10.5, el: 42, az: i % 2 ? 11 : -11, alza: .22 }, 1700);
  }
  function pausa(si) { activo = !si; if (activo) sigue(); }
  function sigue() { if (activo && !raf && renderer) raf = requestAnimationFrame(bucle); }
  function bucle(t) {
    raf = 0; if (!activo || document.hidden) return;
    const mueve = !!hasta;
    if (!mueve && t - ultimo < 45) { raf = requestAnimationFrame(bucle); return; }   // en reposo, menos fotogramas: cuida la batería
    ultimo = t;
    if (hasta) {
      const u = clamp((t - t0) / dur), e = suave(u); for (const k in ahora) ahora[k] = lerp(desde[k], hasta[k], e);
      ahora.sube = Math.sin(Math.PI * e) * Math.min(3.2, Math.hypot(hasta.x - desde.x, hasta.z - desde.z) * .5);
      camera.setViewOffset(innerWidth, innerHeight, 0, innerHeight * ahora.alza, innerWidth, innerHeight); if (u >= 1) hasta = null;
    }
    const s = t / 1000, az = (ahora.az + (reduce ? 0 : Math.sin(s * .16) * 5)) * Math.PI / 180, el = ahora.el * Math.PI / 180, D = ahora.dist + (ahora.sube || 0);
    const y = sel > 0 ? pos[sel].y : .2;
    camera.position.set(ahora.x + D * Math.cos(el) * Math.sin(az), y + D * Math.sin(el), ahora.z + D * Math.cos(el) * Math.cos(az)); camera.lookAt(ahora.x, y, ahora.z);
    const f = clamp(D / 9, .8, 1.9);
    luces.forEach((l, i) => {
      const e = estados[i], este = i === sel, late = este && !reduce ? 1 + .06 * Math.sin(s * 2.2) : 1;
      l.scale.setScalar((e === 'cerrada' ? .34 : .5) * f * (este ? 1.55 : 1) * late); l.renderOrder = este ? 9 : e === 'cerrada' ? 3 : 5;
    });
    renderer.render(scene, camera);
    if (!reduce || hasta || t - t0 < 1500) raf = requestAnimationFrame(bucle);
  }
  return { crea, estado, lugar, general, pausa };
})();
