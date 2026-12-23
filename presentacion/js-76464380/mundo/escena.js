// Dirige la escena 3D única que vive detrás de la página: lee el scroll, decide qué se ve y dibuja solo si algo cambió.
import * as THREE from '../vendor/three.module.min.js';
import { crearBotella, ALTO } from './botella.js';
import { crearPaisaje, PALETAS } from './paisaje.js';
import { crearPelicula } from './pelicula.js';
import { crearCaja, crearPallet, W as CW, D as CD, H as CH } from './caja.js';
import { crearGuanaco } from './guanaco.js';
import { crearFrutas } from './frutas.js';
import { limitar, tramo, suave, mezcla, rebote, CHICO } from './recursos.js';

const FRUTAS = ['durazno', 'frutos', 'naranja'];
// Cada vino se demora un poco en el centro, pero el viaje nunca se detiene del todo.
export const sostener = (p, n) => { const x = limitar(p) * (n - 1), a = Math.min(n - 2, Math.floor(x)); if (n < 2) return 0; const f = x - a; return a + f * .34 + suave(tramo(f, .14, .86)) * .66; };

export async function crearMundo({ canvas, secciones, metas, lineas, nombre3d, dorso, pallet, alPaso, quieto, topeTexto, entrada, lienzoPelicula, nivelFijo }) {
  // ¿Hay placa de video? Sin ella el navegador dibuja con el procesador: se usa directamente la versión más liviana.
  const sinPlaca = (() => { try { const g = document.createElement('canvas').getContext('webgl2'); if (!g) return false; const e = g.getExtension('WEBGL_debug_renderer_info'), n = e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; g.getExtension('WEBGL_lose_context')?.loseContext(); return /swiftshader|llvmpipe|software|basic render/i.test(n) || !document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true }); } catch { return false; } })();
  const conVina = entrada === '3d'; let nivel = nivelFijo ?? (sinPlaca ? 3 : 0);   // 0 todo · 1 y 2 menos detalle · 3 viñedo filmado
  const R = new THREE.WebGLRenderer({ canvas, antialias: nivel < 3, powerPreference: 'high-performance' });
  R.outputColorSpace = THREE.SRGBColorSpace; R.autoClear = false;
  let sucio = true, vw = 1, vh = 1; const escena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, .1, 80);
  const luz = new THREE.DirectionalLight('#fff4e6', 2.1); luz.position.set(-3, 6, 7); escena.add(luz, new THREE.HemisphereLight('#fffaf2', '#b98f6d', 1.75));

  let pelicula = null; const filmar = () => { if (!pelicula && conVina) { pelicula = crearPelicula(lienzoPelicula); pelicula.alCargar(() => { sucio = true; }); pelicula.medir(vw, vh); } return pelicula?.listo; };
  const [vinedo, paisaje] = await Promise.all([conVina && nivel < 3 ? import('./vinedo.js').then((m) => m.crearVinedo()) : null, crearPaisaje()]); escena.add(paisaje.grupo);
  const bot = new Map();
  const pedir = async (id) => { if (bot.has(id) || !metas[id]) return bot.get(id); const b = await crearBotella(id, metas[id]); b.dorso(dorso(id)); b.ver(false); for (const k of ['tVidrio', 'tEtiqueta', 'tDorso']) R.initTexture(b.u[k].value); escena.add(b.grupo); bot.set(id, b); sucio = true; return b; };
  await pedir(lineas.quara[0]);

  // Lo demás se carga después, sin frenar la entrada.
  const fresco = { grupo: new THREE.Group(), cajas: [] }, embalaje = { grupo: new THREE.Group(), bots: [] }; let guanaco = null;
  escena.add(fresco.grupo, embalaje.grupo); fresco.grupo.visible = embalaje.grupo.visible = false;
  const resto = (async () => {
    for (const id of [...lineas.quara.slice(1), ...lineas.altura, ...lineas.single]) await pedir(id);
    guanaco = await crearGuanaco(R); guanaco.grupo.visible = false; escena.add(guanaco.grupo);
    for (const [i, n] of FRUTAS.entries()) {
      const c = await crearCaja(n), b = await pedir(lineas.fresco[i]); if (!b) continue;
      const g = new THREE.Group(); g.add(c.grupo); escena.remove(b.grupo); b.ver(true); b.sombra.visible = false; g.add(b.grupo); fresco.grupo.add(g); const fr = await crearFrutas(n); fr.grupo.visible = false; escena.add(fr.grupo); fresco.cajas.push({ g, c, b, fr });
    }
    const c = await crearCaja('frutos'), b0 = bot.get(lineas.fresco[1]);
    embalaje.caja = c; embalaje.grupo.add(c.grupo);
    for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(b0.malla.geometry, b0.malla.material); m.userData.x = (i % 3 - 1) * .8; m.userData.z = (i < 3 ? -1 : 1) * .41; embalaje.grupo.add(m); embalaje.bots.push(m); }
    embalaje.pallet = crearPallet(c.mats, pallet.porPiso, pallet.pisos); embalaje.grupo.add(embalaje.pallet.grupo);
    for (const x of [embalaje.caja, ...fresco.cajas.map((f) => f.c)]) for (const m of Object.values(x.mats)) R.initTexture(m.map);
    R.compile(escena, cam); sucio = true;
  })().catch((e) => console.error('Carga 3D', e));

  let medio = 1, vertical = false, dist = 9, X0 = .5;
  const enc = {}; function encuadrar(d) { if (Math.abs(d - dist) < .002) return; dist = d; medio = Math.tan(14 * Math.PI / 180) * dist * cam.aspect; X0 = vertical ? 0 : 0; }
  function medir() {
    if (!secciones[0].offsetHeight) return;      // en la vista del catálogo la presentación está oculta: no hay nada que medir
    vw = canvas.clientWidth; vh = canvas.clientHeight; if (!vw || !vh) return; const a = vw / vh; vertical = a < .9;
    // tope de píxeles: en monitores grandes no se dibuja a resolución completa
    const dpr = Math.max(.5, Math.min(devicePixelRatio || 1, CHICO ? 1.75 : 2, Math.sqrt(([2.6e6, 1.7e6, 1.3e6, .8e6][nivel]) / (vw * vh)))); pelicula?.medir(vw, vh); R.setPixelRatio(dpr); R.setSize(vw, vh, false);
    dist = 0; cam.aspect = a; cam.updateProjectionMatrix();
    // En pantallas verticales se mide el lugar libre entre el encabezado y el texto, y la escena se ajusta a ese hueco.
    for (const [id, [alto, ancho]] of Object.entries({ quara: [3.14, 0], altura: [3.0, 2.1], single: [3.2, 2.3], fresco: [4.15, 2.75], caja: [3.6, 3.0] })) {
      if (!secciones.some((x) => x.dataset.escena === id)) continue;
      if (!vertical) { enc[id] = { d: 9, sh: 0 }; continue; } const arriba = 58, libre = Math.max(180, topeTexto(id) - arriba - 14);
      enc[id] = { d: Math.max(alto / 2 / (Math.tan(14 * Math.PI / 180) * libre / vh), ancho / 2 / (Math.tan(14 * Math.PI / 180) * a)), sh: vh / 2 - (arriba + libre / 2), ly: alto / 2 };
    } enc.inicio = enc.quara; encuadrar(enc.quara.d);
    const dw = vw * dpr, dh = vh * dpr; vinedo?.medir(a, dw, dh); const w = vw * dpr, h = vh * dpr; paisaje.U.uRes.value.set(w, h); sucio = true;
  }
  addEventListener('resize', medir); new ResizeObserver(medir).observe(canvas);

  // ---- estado de cada sección en función de su avance
  const base = () => ({ pop: 1, alza: 1, viaje: 0, frente: 1, a: 0, b: 0, m: 0, na: null, nb: null, nk: 0, letras: 1, cy: 1.5, ly: 1.38, cx: 0, foto: null, bots: {}, f: 0, ft: 0, fp: 0, c: 0, cp: 0, g: 0, gp: 0 });
  const FINQ = lineas.quara.length - 1;
  // Botellas en fila: las que vienen esperan a lo lejos a la derecha, la actual llega al centro y se va pasando cerca de la cámara.
  function fila(s, t) {
    lineas.quara.forEach((id, j) => {
      const d = j - t; if (d < -1.25 || d > 2.7) return; const ida = Math.max(0, d), paso = Math.max(0, -d), cerca = Math.min(1, ida), baja = (1 - s.alza) * 1.5;
      s.bots[id] = { x: X0 + ida * medio * (vertical ? 1.24 : .70) + tramo(ida, 1.7, 2.7) ** 2 * medio * 1.5 - paso * (medio * 1.25 + .9) - paso * paso * .5, y: -baja, z: -ida * (vertical ? 6 : 4.6) + paso * 2.1,
        r: ida ? -.42 * cerca - 2 * Math.PI * suave(cerca) : paso * 1.7, s: 1, act: Math.abs(d) < .5 };   // da una vuelta entera mientras llega: se ve el dorso y termina de frente
    });
  }
  const E = {
    inicio(p) {
      if (conVina) { const s = base(); s.foto = tramo(p, .02, .80); s.pop = tramo(p, .62, .82); s.letras = tramo(p, .93, 1); s.na = nombre3d(lineas.quara[0]); const k = suave(tramo(p, .78, 1)); s.viaje = -1.4 * (1 - k); fila(s, -2.75 * (1 - k)); return s; }
      const s = base(), k = suave(tramo(p, .04, 1)); s.alza = tramo(p, 0, .75); s.letras = tramo(p, .62, .95); s.na = nombre3d(lineas.quara[0]); s.viaje = -1.1 * (1 - k); fila(s, -2.75 * (1 - k)); return s;
    },
    quara(p) {
      const s = base(), n = lineas.quara.length, t = sostener(p, n), i = Math.min(n - 2, Math.floor(t)), k = t - i;
      s.a = PALETAS.indexOf(lineas.quara[i]); s.b = PALETAS.indexOf(lineas.quara[i + 1]); s.m = k; s.na = nombre3d(lineas.quara[i]); s.nb = nombre3d(lineas.quara[i + 1]); s.nk = k; s.viaje = t; s.paso = Math.round(t); fila(s, t); return s;
    },
    altura(p) { const s = base(); s.a = s.b = 8; s.frente = 0; s.viaje = FINQ + 1 + p * .5; s.cy = mezcla(1.0, 2.5, suave(p)); s.ly = mezcla(1.5, 1.62, p); s.na = 'ALTURA'; const q = vertical ? .56 : .66; lineas.altura.forEach((id, j) => { s.bots[id] = { x: X0 + (j ? q : -q), y: 0, z: j ? 0 : -.3, r: (j ? .5 : -.5) * (1 - p * 1.4), s: vertical ? .84 : .95, act: j === 0 }; }); return s; },
    single(p) { const s = base(); s.a = s.b = 9; s.viaje = FINQ + (lineas.altura.length ? 2.6 : 1.3) + p * .4; s.g = 1; s.gp = p; s.letras = 0; s.cy = 1.2; const id = lineas.single[0]; if (id) s.bots[id] = { x: X0 + (vertical ? .55 : 1.25), y: 0, z: .4, r: mezcla(-1.25, .15, suave(p)), s: 1, act: true, borde: 1 }; return s; },
    fresco(p) { const s = base(); s.viaje = FINQ + (lineas.altura.length ? 3.4 : 2.1); const t = sostener(tramo(p, .16, .97), 3), i = Math.min(1, Math.floor(t)); s.pop = 0; s.letras = 0; s.a = 10 + i; s.b = 11 + i; s.m = t - i; s.f = 1; s.ft = t; s.fp = p; s.cy = 3.3; s.ly = 1.42; s.paso = Math.round(t); return s; },
    caja(p) { const s = base(); s.viaje = FINQ + (lineas.altura.length ? 3.4 : 2.1); s.pop = 0; s.letras = 0; s.a = s.b = 0; s.c = 1; s.cp = p; s.cy = mezcla(4.3, 2.3, tramo(p, .4, .7)); s.ly = 1.42; return s; },
  };
  // cada estado sale con su encuadre
  const estadoDe = (id, p) => { const s = E[id](p), e = enc[id]; s.d = e.d; s.sh = e.sh; if (vertical) s.ly = e.ly; return s; };
  const NUM = ['alza', 'viaje', 'd', 'sh', 'pop', 'frente', 'letras', 'cy', 'ly', 'cx', 'f', 'c', 'g'];
  function entre(A, B, k) {           // tránsito entre dos secciones
    const s = { ...(k < .5 ? A : B) }, e = suave(k); NUM.forEach((n) => { s[n] = mezcla(A[n], B[n], e); });
    s.a = A.m >= .5 ? A.b : A.a; s.b = B.m >= .5 ? B.b : B.a; s.m = suave(tramo(k, .1, .9));
    const na = A.letras ? (A.nk >= .5 ? A.nb : A.na) : null, nb = B.letras ? (B.nk >= .5 ? B.nb : B.na) : null; s.na = na; s.nb = nb; s.nk = na === nb ? 0 : e; s.letras = 1;
    s.f = A.f ? 1 - e : B.f ? e : 0; if (A.f) Object.assign(s, { ft: A.ft, fp: A.fp }); if (B.f) Object.assign(s, { ft: B.ft, fp: B.fp });
    if (A.g) s.gp = A.gp; if (B.g) s.gp = B.gp; if (A.c) s.cp = A.cp; if (B.c) s.cp = B.cp;
    s.foto = null; s.bots = {}; const L = medio + 1.6;
    for (const [id, o] of Object.entries(A.bots)) s.bots[id] = B.bots[id] ? null : { ...o, x: o.x - e * (L + o.x + .6), r: o.r + e * 1.8, z: o.z + e * 1.8 };
    for (const [id, o] of Object.entries(B.bots)) { const q = A.bots[id]; s.bots[id] = q ? { ...o, x: mezcla(q.x, o.x, e), y: mezcla(q.y, o.y, e), z: mezcla(q.z, o.z, e), r: mezcla(q.r, o.r, e) } : { ...o, x: o.x + (1 - e) * (L + 1.2), r: o.r + (1 - e) * 3, z: o.z - (1 - e) }; }
    return s;
  }

  // ---- descorche: se acerca al pico, el corcho sube, salta con gotas de vino y avisa para que el vino llene la pantalla
  const GOTAS = 130, gota = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color() } },
    vertexShader: 'varying vec3 n, v; void main(){ vec4 p = modelViewMatrix * instanceMatrix * vec4(position, 1.); n = normalize(mat3(modelViewMatrix) * mat3(instanceMatrix) * position); v = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform vec3 c; varying vec3 n, v; void main(){ float f = pow(1. - max(dot(n, v), 0.), 2.), s = pow(max(dot(n, normalize(vec3(-.5, .8, .6))), 0.), 40.); gl_FragColor = vec4(c * (.94 + .22 * n.y) + c * f * .35 + s * .85, 1.); }' }), GOTAS); gota.frustumCulled = false; gota.visible = false; escena.add(gota);
  const azarG = Array.from({ length: GOTAS }, (_, i) => { const a = i * 2.39996, q = ((i * 37) % 100) / 100; return { x: Math.cos(a) * (.2 + q * 1.9), y: 2.2 + ((i * 53) % 100) / 100 * 3.6, z: Math.sin(a) * (.3 + q * 1.4) + .5, r: .007 + (((i * 29) % 100) / 100) ** 2 * .036, d: ((i * 17) % 100) / 100 * .10 }; }), O3 = new THREE.Object3D(), ARR = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3();
  let Z = null, D = null;
  function animarDescorche(t) {
    const SUBE = D.b.rosca ? 620 : 1080, e = (t - D.t0), k = Math.min(1, e / SUBE), v = Math.max(0, (e - SUBE) / 1000), b = D.b; b.destapar(Math.max(.001, k), D.color, v); if (v > 0 && !D.salto) { D.salto = true; D.alSaltar(); }
    b.grupo.rotation.z += Math.sin(e * .055) * .012 * k * (v ? Math.max(0, 1 - v * 3) : 1);
    const m = b.boca().project(cam), px = (m.x * .5 + .5) * vw, py = (.5 - m.y * .5) * vh, u = suave(Math.min(1, e / 720)), z = 1 + u * (vertical ? .55 : .85) + v * .25, tx = mezcla(px, vw / 2, u), ty = mezcla(py, vh * .46, u), sh = D.sh; cam.setViewOffset(vw, vh, px - tx / z, py + sh - ty / z, vw / z, vh / z);
    gota.visible = v > 0; if (v > 0) { const o = D.o ??= b.boca(); azarG.forEach((g, i) => { const s = Math.max(0, v - g.d); O3.position.set(o.x + g.x * s * D.esc, o.y + (g.y * s - 5.2 * s * s) * D.esc, o.z + g.z * s * D.esc); const vy = g.y - 10.4 * s, q = Math.hypot(g.x, vy, g.z); O3.quaternion.setFromUnitVectors(ARR, dir.set(g.x / q, vy / q, g.z / q)); const r = s > 0 ? g.r * D.esc : 0; O3.scale.set(r, r * (1 + q * .22), r); O3.updateMatrix(); gota.setMatrixAt(i, O3.matrix); }); gota.instanceMatrix.needsUpdate = true; }
  }
  // ---- interacción
  const punt = { x: 0, y: 0, sx: 0, sy: 0 }; let invita = 0, tInv = -1, yaGiro = false, giro = 0, vel = 0, tomado = null, ultimo = '';
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { punt.x = e.clientX / innerWidth * 2 - 1; punt.y = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
  function girable(el, tocar) {
    let x0 = 0, movio = 0;
    el.addEventListener('pointerdown', (e) => { if (e.target.closest('a,button')) return; tomado = e.pointerId; x0 = e.clientX; movio = 0; vel = 0; el.classList.add('girando'); });
    addEventListener('pointermove', (e) => { if (e.pointerId !== tomado || !el.classList.contains('girando')) return; const d = e.clientX - x0; x0 = e.clientX; movio += Math.abs(d); vel = d * .011; giro += vel; if (movio > 30 && !yaGiro) { yaGiro = true; document.documentElement.classList.add('ya-giro'); } sucio = true; }, { passive: true });
    const fin = (e) => { if (e.pointerId !== tomado || !el.classList.contains('girando')) return; tomado = null; el.classList.remove('girando'); if (e.type === 'pointerup' && movio < 5) tocar?.(e); };
    addEventListener('pointerup', fin); addEventListener('pointercancel', fin);
  }
  const girar = (a) => { vel = a * .11; sucio = true; };

  // ---- cuadro
  let tiempo = 0, toque = performance.now(); for (const ev of ['scroll', 'pointermove', 'touchmove']) addEventListener(ev, () => { toque = performance.now(); }, { passive: true });
  let ys = scrollY, t0 = performance.now(), activo = true, cuadros = 0;
  const medidas = () => secciones.map((el) => { const r = el.getBoundingClientRect(), y = r.top + scrollY; return { id: el.dataset.escena, a: y, b: y + Math.max(1, r.height - innerHeight) }; });
  let M = medidas(), altoDoc = 0;
  function donde(y) {
    let i = 0; for (let j = 0; j < M.length; j++) if (y >= M[j].a) i = j;
    const m = M[i]; if (y <= m.b || i === M.length - 1) return { i, p: limitar((y - m.a) / (m.b - m.a)), k: 0 };
    return { i, p: 1, k: limitar((y - m.b) / (M[i + 1].a - m.b)) };
  }
  function pintar(s) {
    paisaje.color(s.a, s.b, s.m); paisaje.desplegar(s.pop * asoma, s.frente, s.alza);
    const px = punt.sx, py = punt.sy; encuadrar(s.d);
    if (vertical) cam.setViewOffset(vw, vh, 0, s.sh, vw, vh); else if (cam.view) cam.clearViewOffset(); if (D) D.sh = vertical ? s.sh : 0;
    cam.position.set(s.cx + px * .42, s.cy - py * .18, dist); cam.lookAt(s.cx * .3 + px * .06, s.ly, 0); cam.updateMatrixWorld();
    const v = new THREE.Vector3(X0, 0, 0).project(cam), cx = v.x * .5 + .5, asp = vw / vh; paisaje.acomodar(vertical, cx); paisaje.mover(s.viaje, px, py, tiempo);
    const an = vertical ? asp * .94 : Math.min(asp * .74, 1.32); paisaje.nombres(s.na, s.nb, s.nk, s.letras * Math.min(1, s.pop * 1.5), { y: vertical ? 1 - 74 / vh - an * .125 : .845 - (1 - Math.min(1, an / 1.18)) * .02, ancho: an, sep: asp * .95 });
    for (const [id, b] of bot) {
      if (lineas.fresco.includes(id)) continue; const o = s.bots[id]; b.ver(!!o); if (!o) continue;
      b.grupo.position.set(o.x, o.y, o.z); b.grupo.scale.setScalar(o.s); b.grupo.rotation.z = inclina; b.malla.rotation.y = o.r + (o.act ? giro + px * .16 + (id === lineas.quara[0] ? invita : 0) : 0); b.u.uLuz.value = -.75 + px * .9; b.u.uBorde.value = o.borde ? .8 : 0; b.sombra.visible = true;
    }
    if (guanaco) { const g = guanaco.grupo; g.visible = s.g > .01; if (g.visible) {
      // entra caminando por la izquierda, frena junto a la botella y al irse sigue de largo por detrás
      const q = vertical ? 1.95 : 2.9, sale = s.gp > .5 ? 1 - s.g : 0, llega = s.gp > .5 ? 1 : s.g * .22 + tramo(s.gp, 0, .58) * .78, e = 1 - (1 - llega) ** 1.7, fin = vertical ? -.62 : -medio * .03, x = mezcla(-medio * 1.45 - q * .5, fin, e) + sale * (medio * 2.6);
      const v = Math.abs(x - (g.userData.x ?? x)); g.userData.x = x; const quietud = sale > .01 ? 0 : tramo(e, .86, 1), gesto = suave(tramo(s.gp, .62, .82)) * (1 - sale);
      g.scale.setScalar(q); g.position.set(x, vertical ? 2.35 : 1.72, -1.3); g.rotation.y = mezcla(.16, .42, gesto) + px * .3; guanaco.mover(x / (q * .30), 1 - quietud, tiempo, gesto); if (v > 0) sucio = true;
    } }
    fresco.grupo.visible = s.f > .005 && fresco.cajas.length > 0;
    if (fresco.grupo.visible) { const e = vertical ? .64 : .60; fresco.cajas.forEach(({ g, c, b, fr }, j) => {
      const d = j - s.ft, sep = vertical ? Math.max(1.75, medio * 1.7) : 2.15; g.scale.setScalar(e * (1 - Math.min(1, Math.abs(d)) * .12)); g.position.set(X0 + d * sep + (s.fp > .5 ? -1 : 1) * (1 - s.f) * (medio + 3 + j), 0, -Math.abs(d) * 1.1); g.rotation.y = -.42 + d * -.22 + (1 - Math.min(1, Math.abs(d))) * giro * .6;
      const ab = suave(tramo(s.fp, .02 + j * .02, .15 + j * .02)), foco = 1 - Math.min(1, Math.abs(d)); c.cerrar(1 - ab); const sube = rebote(tramo(s.fp, .10 + j * .03, .28 + j * .03)); b.grupo.visible = ab > .15; b.grupo.position.set(0, .05 + sube * (1.72 + foco * .55), 0); b.malla.rotation.y = (1 - sube) * 4 + .42 + d * .2 - giro * .6 + foco * px * .2; b.u.uLuz.value = -.75 + px * .9;
      const ce = g.scale.x, aire = tramo(s.fp, .13, .34) * tramo(foco, .18, .92) * tramo(s.f, .85, 1); fr.mover(aire, s.fp * 5 + d * .8, tiempo, { x: g.position.x, y: CH * ce * .98 }, { x: g.position.x, y: (b.grupo.position.y + 1.72) * ce, z: g.position.z }, vertical ? .98 : 1, medio, vertical, px); }); } else fresco.cajas.forEach((x) => { x.fr.grupo.visible = false; });
    const G = embalaje.grupo; G.visible = s.c > .005 && !!embalaje.pallet;
    if (G.visible) {
      const p = s.cp, z = suave(tramo(p, .50, .72)), pal = embalaje.pallet, e0 = vertical ? .70 : .76, e1 = Math.min((vertical ? 3.7 : 3.15) / (pal.alto + 1), (vertical ? 9 : 3.6) * medio / 3.6 * 1.25 / pal.ancho), e = mezcla(e0, vertical ? Math.min(e1, medio * 1.2 / pal.ancho) : e1, z), cx = X0 + (vertical ? 0 : .5);
      G.scale.setScalar(e); const r = G.rotation.y = mezcla(-.5, .55, suave(p)) + giro * .7, az = pal.ancla.z;
      G.position.set(cx - az * Math.sin(r) * e * (1 - z) + (1 - s.c) * (medio + 4), z * .53 * e, -az * Math.cos(r) * e * (1 - z)); embalaje.caja.grupo.position.set(0, 0, az);
      embalaje.pallet.grupo.visible = p > .5; if (p > .5) { pal.armar(tramo(p, .58, .95)); pal.grupo.children.forEach((c, i) => { if (i) c.visible = p > .56; }); }
      embalaje.caja.sombra.visible = z < .5; embalaje.caja.cerrar(suave(tramo(p, .36, .50)));
      embalaje.bots.forEach((m, i) => { const q = tramo(p, .04 + i * .045, .15 + i * .045), c = 1 - (1 - q) ** 3; m.visible = q > 0 && p < .52; m.position.set(m.userData.x, .04 + (1 - c) * 7, m.userData.z + az); m.rotation.y = (1 - c) * 5; });
    }
    // nivel 3: película sobre el lienzo; el 3D de abajo ni se dibuja mientras ella tapa todo
    const film = nivel >= 3 && conVina, f = s.foto; if (pelicula) pelicula.dibujar(f ?? 1, film && f !== null ? 1 - tramo(f, .95, 1) : 0);
    if (film && f !== null && f < .95) return;
    if (D) animarDescorche(performance.now());
    const q = R.getDrawingBufferSize(new THREE.Vector2()); paisaje.preparar(R, [1, .8, .6, .42][nivel], q.x, q.y);
    R.clear(); if (f === null || f > .8 || !vinedo || film) R.render(escena, cam);
    if (vinedo && !film && f !== null && f < 1) vinedo.dibujar(R, f, px, py, tiempo);
  }
  // Si el equipo no llega a unos 26 cuadros por segundo, se pasa a un nivel más liviano.
  let asoma = quieto || document.documentElement.classList.contains('sin-intro') ? 1 : 0, asomando = -1, inclina = 0;
  let suma = 0, cuantos = 0, dibujo = false;
  function subirNivel(n) { n = Math.min(3, n); if (n <= nivel) return; nivel = n; if (n === 3) filmar(); else vinedo?.aliviar([1, .65, .42][n]); medir(); }
  function medirRitmo(ms) {
    if (!dibujo || nivel >= 3 || nivelFijo !== undefined || document.hidden || ms > 6000) { suma = cuantos = 0; return; }
    suma += ms; if (++cuantos < 6) return; const m = suma / cuantos; suma = cuantos = 0; if (m > 130) subirNivel(3); else if (m > 38) subirNivel(CHICO ? Math.min(2, nivel + 1) : nivel + 1);
  }
  function cuadro(t) {
    requestAnimationFrame(cuadro); const real = t - t0, dt = Math.min(.25, real / 1000); t0 = t; medirRitmo(real);
    if (document.documentElement.scrollHeight !== altoDoc) { altoDoc = document.documentElement.scrollHeight; M = medidas(); sucio = true; }
    const y = scrollY, f = quieto ? 1 : 1 - Math.exp(-dt * 8.5); if (Math.abs(y - ys) > innerHeight * 5) ys = y - Math.sign(y - ys) * innerHeight * .6; ys += (y - ys) * f; if (Math.abs(y - ys) < .3) ys = y;
    const mx = quieto ? 0 : punt.x, my = quieto ? 0 : punt.y, dx = mx - punt.sx, dy = my - punt.sy; punt.sx += dx * (1 - Math.exp(-dt * 4)); punt.sy += dy * (1 - Math.exp(-dt * 4));
    if (tomado === null && Math.abs(vel) > .0004) { giro += vel; vel *= .945; sucio = true; }
    const inc = quieto ? 0 : limitar((y - ys) / innerHeight, -1, 1) * .13; if (Math.abs(inc - inclina) > .0004) { inclina += (inc - inclina) * (1 - Math.exp(-dt * 7)); sucio = true; }
    if (D) sucio = true;
    if (asomando >= 0 && asoma < 1) { asomando += dt; asoma = Math.min(1, asomando / 1.5); sucio = true; }
    const clave = y + '|' + ys.toFixed(1) + '|' + punt.sx.toFixed(3) + punt.sy.toFixed(3); if (clave !== ultimo) sucio = true; ultimo = clave;
const aca = M[donde(ys).i].id, paisajeVivo = aca === 'inicio' || aca === 'quara' || aca === 'altura';
    if (!quieto && nivel < (paisajeVivo ? 2 : 3) && activo && aca !== 'caja' && t - toque < (paisajeVivo ? 6000 : 20000)) { tiempo += dt; sucio = true; }   // brisa, guanaco y frutas: siguen un rato después del último gesto
    if (Z) { const u = limitar((performance.now() - Z.t0) / Z.ms), k = u < .28 ? 1.9 * u * u : 1 - (1 - u) ** 1.9 * 1.585; const q = estadoDe('inicio', mezcla(Z.de, .02 + .78 * .855, limitar(k))); if (vinedo) vinedo.empuje = Math.sin(Math.PI * Math.min(1, u * 1.08)) * 24; dibujo = true; pintar(q); if (u >= 1) { const f = Z.fin; Z = null; if (vinedo) vinedo.empuje = 0; activo = false; f(); } return; }
    dibujo = activo && sucio; if (!dibujo) return; sucio = false;
    const w = donde(ys), id = M[w.i].id;
    if (!quieto && !yaGiro && tInv < 0 && id === 'quara' && w.p < .06) tInv = t + 500;
    if (tInv > 0) { const x = limitar((t - tInv) / 2600); invita = yaGiro ? invita * .9 : -1.9 * Math.sin(Math.PI * suave(x)) ; if (x < 1) sucio = true; else { tInv = 0; invita = 0; } } let s = estadoDe(id, w.p); if (w.k > 0) s = entre(s, estadoDe(M[w.i + 1].id, 0), w.k);
    const paso = w.k > .5 ? M[w.i + 1].id + ':0' : id + ':' + (s.paso ?? 0); if (paso !== cuadro.paso) { cuadro.paso = paso; giro = Math.atan2(Math.sin(giro), Math.cos(giro)) * .0; vel = 0; }
    pintar(s); cuadros++; alPaso(w.k > .5 ? M[w.i + 1].id : id, w.k > .5 ? 0 : s.paso ?? 0, w.p, w.k);
  }
  medir();
  // Prueba de velocidad detrás de la presentación: unos cuadros del viñedo y se elige el nivel antes de mostrar nada.
  if (nivel === 3) await Promise.race([filmar(), new Promise((r) => setTimeout(r, 6000))]);
  else if (nivelFijo === undefined && conVina) {
    const gl = R.getContext(), px = new Uint8Array(4), vez = () => { const t = performance.now(); R.clear(); vinedo.dibujar(R, .28, 0, 0, 0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; };
    vez(); vez(); const m = [vez(), vez(), vez()].sort((a, b) => a - b)[1]; const n = m > (CHICO ? 140 : 62) ? 3 : m > 36 ? 2 : m > 23 ? 1 : 0; if (n) subirNivel(n); if (n === 3) await Promise.race([pelicula.listo, new Promise((r) => setTimeout(r, 6000))]);
  }
  sucio = true; requestAnimationFrame(cuadro);
  return {
    nivel: () => nivel, girable, girar, resto, pedir, listo: true,
    activar(x) { if (x !== activo) { activo = x; sucio = true; } },
    // la cámara se lanza por el viñedo hasta adentro de la uva
    zambullir: (ms) => new Promise((fin) => { const m = M[0]; Z = { t0: performance.now(), ms, de: limitar((ys - m.a) / (m.b - m.a)), fin }; }),
    medir() { altoDoc = 0; medir(); },
    // devuelve false si esa botella todavía no está lista
    descorchar(id, color, alSaltar) { const b = bot.get(id); if (!b || D || !b.grupo.visible) return false; vel = 0; gota.material.uniforms.c.value.set(color).convertLinearToSRGB(); b.grupo.updateWorldMatrix(true, false); D = { b, color, t0: performance.now(), alSaltar, sh: 0, esc: b.grupo.getWorldScale(new THREE.Vector3()).x * (vertical ? .8 : 1) }; sucio = true; return true; },
    tapar() { if (!D) return; D.b.destapar(0, D.color); D.b.grupo.rotation.z = 0; gota.visible = false; D = null; sucio = true; },
    asomar() { if (asoma < 1) asomando = 0; },
    traducir() { for (const [id, b] of bot) b.dorso(dorso(id)); sucio = true; },
    get cuadros() { return cuadros; }, repintar() { sucio = true; },
    // vino que está bajo un punto de la pantalla
    cual(x, y) { let r = null, m = 1e9; for (const [id, b] of bot) { if (!b.grupo.visible || lineas.fresco.includes(id)) continue; const q = new THREE.Vector3(0, ALTO / 2, 0).applyMatrix4(b.grupo.matrixWorld).project(cam), d = Math.abs((q.x * .5 + .5) * vw - x); if (d < m && d < Math.max(70, vh * .11)) { m = d; r = id; } } return r; },
    visibles: () => [...bot.values()].filter((b) => b.grupo.visible && b.grupo.parent === escena).map((b) => b.id),
    // para pruebas: dónde cae la botella activa en pantalla, en px
    caja2d(id) { const b = bot.get(id); if (!b) return null; const f = (y) => (1 - new THREE.Vector3(0, y, 0).applyMatrix4(b.grupo.matrixWorld).project(cam).y) / 2 * vh; b.grupo.updateMatrixWorld(); return [f(ALTO), f(0), b.malla.rotation.y]; }, info: () => R.info,
  };
}
