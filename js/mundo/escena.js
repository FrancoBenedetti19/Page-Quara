// Dirige la escena 3D única que vive detrás de la página: lee el scroll, decide qué se ve y dibuja solo si algo cambió.
import * as THREE from '../vendor/three.module.min.js';
import { crearBotella, ALTO } from './botella.js';
import { crearPaisaje, PALETAS } from './paisaje.js';
import { crearVinedo } from './vinedo.js';
import { crearCaja, crearPallet, W as CW, D as CD, H as CH } from './caja.js';
import { crearGuanaco } from './guanaco.js';
import { limitar, tramo, suave, mezcla, rebote, CHICO } from './recursos.js';

const FRUTAS = ['durazno', 'frutos', 'naranja'];
// Cada paso se sostiene un rato antes de pasar al siguiente.
export const sostener = (p, n) => { const x = limitar(p) * (n - 1), a = Math.min(n - 2, Math.floor(x)); return n < 2 ? 0 : a + suave(tramo(x - a, .24, .76)); };

export async function crearMundo({ canvas, secciones, metas, lineas, nombre3d, dorso, pallet, alPaso, quieto }) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  R.outputColorSpace = THREE.SRGBColorSpace; R.autoClear = false;
  const escena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, .1, 80);
  const luz = new THREE.DirectionalLight('#fff4e6', 2.1); luz.position.set(-3, 6, 7); escena.add(luz, new THREE.HemisphereLight('#fffaf2', '#b98f6d', 1.75));

  const [vinedo, paisaje] = await Promise.all([crearVinedo(), crearPaisaje()]); escena.add(paisaje.grupo);
  const bot = new Map(); let sucio = true;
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
      const g = new THREE.Group(); g.add(c.grupo); escena.remove(b.grupo); b.ver(true); b.sombra.visible = false; g.add(b.grupo); fresco.grupo.add(g); fresco.cajas.push({ g, c, b });
    }
    const c = await crearCaja('frutos'), b0 = bot.get(lineas.fresco[1]);
    embalaje.caja = c; embalaje.grupo.add(c.grupo);
    for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(b0.malla.geometry, b0.malla.material); m.userData.x = (i % 3 - 1) * .8; m.userData.z = (i < 3 ? -1 : 1) * .41; embalaje.grupo.add(m); embalaje.bots.push(m); }
    embalaje.pallet = crearPallet(c.mats, pallet.porPiso, pallet.pisos); embalaje.grupo.add(embalaje.pallet.grupo);
    for (const x of [embalaje.caja, ...fresco.cajas.map((f) => f.c)]) for (const m of Object.values(x.mats)) R.initTexture(m.map);
    R.compile(escena, cam); sucio = true;
  })().catch((e) => console.error('Carga 3D', e));

  let vw = 1, vh = 1, medio = 1, vertical = false, dist = 9, X0 = .5;
  function medir() {
    vw = canvas.clientWidth; vh = canvas.clientHeight; if (!vw || !vh) return; const a = vw / vh; vertical = a < .9;
    const dpr = Math.min(devicePixelRatio || 1, CHICO ? 1.75 : 2); R.setPixelRatio(dpr); R.setSize(vw, vh, false);
    dist = vertical ? 14 : 9; cam.aspect = a; cam.updateProjectionMatrix(); medio = Math.tan(14 * Math.PI / 180) * dist * a; X0 = vertical ? 0 : Math.min(.62, medio * .16);
    vinedo.medir(a); paisaje.acomodar(medio, dist, vertical); const w = vw * dpr, h = vh * dpr; paisaje.U.uRes.value.set(w, h); vinedo.U.uRes.value.set(w, h); sucio = true;
  }
  addEventListener('resize', medir); new ResizeObserver(medir).observe(canvas);

  // ---- estado de cada sección en función de su avance
  const base = () => ({ pop: 1, frente: 1, a: 0, b: 0, m: 0, na: null, nb: null, nk: 0, letras: 1, cy: 1.5, ly: 1.38, cx: 0, foto: null, bots: {}, f: 0, ft: 0, fp: 0, c: 0, cp: 0, g: 0, gp: 0 });
  const E = {
    inicio(p) { const s = base(); s.foto = tramo(p, .10, .92); s.pop = tramo(p, .60, 1); s.letras = tramo(p, .82, 1); s.na = nombre3d(lineas.quara[0]); const k = rebote(tramo(p, .80, 1)); s.bots[lineas.quara[0]] = { x: X0, y: -(1 - k) * 4.6, z: 0, r: (1 - k) * 3, s: 1 }; return s; },
    quara(p) {
      const s = base(), n = lineas.quara.length, t = sostener(p, n), i = Math.min(n - 2, Math.floor(t)), k = t - i;
      s.a = PALETAS.indexOf(lineas.quara[i]); s.b = PALETAS.indexOf(lineas.quara[i + 1]); s.m = k; s.na = nombre3d(lineas.quara[i]); s.nb = nombre3d(lineas.quara[i + 1]); s.nk = k;
      const RR = Math.max(medio * 1.75, 3.4);
      lineas.quara.forEach((id, j) => { const d = j - t; if (Math.abs(d) < 1.5) s.bots[id] = { x: X0 + Math.sin(d * 1.1) * RR, y: 0, z: (Math.cos(d * 1.1) - 1) * RR * .75, r: -d * 2.6, s: 1, act: Math.abs(d) < .5 }; }); s.paso = Math.round(t); s.cx = Math.sin(t * Math.PI) * .25; return s;
    },
    altura(p) { const s = base(); s.a = s.b = 8; s.frente = 0; s.cy = mezcla(1.0, 2.5, suave(p)); s.ly = mezcla(1.5, 1.62, p); s.na = 'ALTURA'; const q = vertical ? .56 : .66; lineas.altura.forEach((id, j) => { s.bots[id] = { x: X0 + (j ? q : -q), y: 0, z: j ? 0 : -.3, r: (j ? .5 : -.5) * (1 - p * 1.4), s: vertical ? .84 : .95, act: j === 0 }; }); return s; },
    single(p) { const s = base(); s.a = s.b = 9; s.g = 1; s.gp = p; s.letras = 0; s.cy = 1.2; const id = lineas.single[0]; if (id) s.bots[id] = { x: X0 + (vertical ? .55 : 1.25), y: 0, z: .4, r: mezcla(-1.25, .15, suave(p)), s: 1, act: true, borde: 1 }; return s; },
    fresco(p) { const s = base(), t = sostener(tramo(p, .16, .97), 3), i = Math.min(1, Math.floor(t)); s.pop = 0; s.letras = 0; s.a = 10 + i; s.b = 11 + i; s.m = t - i; s.f = 1; s.ft = t; s.fp = p; s.cy = 3.3; s.ly = 1.42; s.paso = Math.round(t); return s; },
    caja(p) { const s = base(); s.pop = 0; s.letras = 0; s.a = s.b = 0; s.c = 1; s.cp = p; s.cy = mezcla(4.3, 2.3, tramo(p, .4, .7)); s.ly = 1.42; return s; },
  };
  const NUM = ['pop', 'frente', 'letras', 'cy', 'ly', 'cx', 'f', 'c', 'g'];
  function entre(A, B, k) {           // tránsito entre dos secciones
    const s = { ...(k < .5 ? A : B) }, e = suave(k); NUM.forEach((n) => { s[n] = mezcla(A[n], B[n], e); });
    s.a = A.m >= .5 ? A.b : A.a; s.b = B.m >= .5 ? B.b : B.a; s.m = suave(tramo(k, .1, .9));
    const na = A.letras ? (A.nk >= .5 ? A.nb : A.na) : null, nb = B.letras ? (B.nk >= .5 ? B.nb : B.na) : null; s.na = na; s.nb = nb; s.nk = na === nb ? 0 : e; s.letras = 1;
    s.f = A.f ? 1 - e : B.f ? e : 0; if (A.f) Object.assign(s, { ft: A.ft, fp: A.fp }); if (B.f) Object.assign(s, { ft: B.ft, fp: B.fp });
    if (A.g) s.gp = A.gp; if (B.g) s.gp = B.gp; if (A.c) s.cp = A.cp; if (B.c) s.cp = B.cp;
    s.foto = null; s.bots = {}; const L = medio + 1.6;
    for (const [id, o] of Object.entries(A.bots)) s.bots[id] = B.bots[id] ? null : { ...o, x: o.x - e * (L + o.x), r: o.r - e * 3, z: o.z - e };
    for (const [id, o] of Object.entries(B.bots)) { const q = A.bots[id]; s.bots[id] = q ? { ...o, x: mezcla(q.x, o.x, e), y: mezcla(q.y, o.y, e), z: mezcla(q.z, o.z, e), r: mezcla(q.r, o.r, e) } : { ...o, x: o.x + (1 - e) * (L + 1.2), r: o.r + (1 - e) * 3, z: o.z - (1 - e) }; }
    return s;
  }

  // ---- interacción
  const punt = { x: 0, y: 0, sx: 0, sy: 0 }; let giro = 0, vel = 0, tomado = null, ultimo = '';
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { punt.x = e.clientX / innerWidth * 2 - 1; punt.y = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
  function girable(el, tocar) {
    let x0 = 0, movio = 0;
    el.addEventListener('pointerdown', (e) => { if (e.target.closest('a,button')) return; tomado = e.pointerId; x0 = e.clientX; movio = 0; vel = 0; el.classList.add('girando'); });
    addEventListener('pointermove', (e) => { if (e.pointerId !== tomado || !el.classList.contains('girando')) return; const d = e.clientX - x0; x0 = e.clientX; movio += Math.abs(d); vel = d * .011; giro += vel; sucio = true; }, { passive: true });
    const fin = (e) => { if (e.pointerId !== tomado || !el.classList.contains('girando')) return; tomado = null; el.classList.remove('girando'); if (e.type === 'pointerup' && movio < 5) tocar?.(e); };
    addEventListener('pointerup', fin); addEventListener('pointercancel', fin);
  }
  const girar = (a) => { vel = a * .11; sucio = true; };

  // ---- cuadro
  let ys = scrollY, t0 = performance.now(), activo = true, cuadros = 0;
  const medidas = () => secciones.map((el) => { const r = el.getBoundingClientRect(), y = r.top + scrollY; return { id: el.dataset.escena, a: y, b: y + Math.max(1, r.height - innerHeight) }; });
  let M = medidas(), altoDoc = 0;
  function donde(y) {
    let i = 0; for (let j = 0; j < M.length; j++) if (y >= M[j].a) i = j;
    const m = M[i]; if (y <= m.b || i === M.length - 1) return { i, p: limitar((y - m.a) / (m.b - m.a)), k: 0 };
    return { i, p: 1, k: limitar((y - m.b) / (M[i + 1].a - m.b)) };
  }
  function pintar(s) {
    paisaje.color(s.a, s.b, s.m); paisaje.desplegar(s.pop, s.frente); paisaje.nombres(s.na, s.nb, s.nk, s.letras * Math.min(1, s.pop * 1.5));
    const px = punt.sx, py = punt.sy;
    cam.position.set(s.cx + px * .42, s.cy - py * .18, dist); cam.lookAt(s.cx * .3 + px * .06, vertical ? s.ly - 1.12 : s.ly, 0); cam.updateMatrixWorld();
    const v = new THREE.Vector3(X0, 1.2, 0).project(cam); paisaje.U.uCentro.value.set(v.x * .5 + .5, v.y * .5 + .5);
    for (const [id, b] of bot) {
      if (lineas.fresco.includes(id)) continue; const o = s.bots[id]; b.ver(!!o); if (!o) continue;
      b.grupo.position.set(o.x, o.y, o.z); b.grupo.scale.setScalar(o.s); b.malla.rotation.y = o.r + (o.act ? giro + px * .16 : 0); b.u.uLuz.value = -.75 + px * .9; b.u.uBorde.value = o.borde ? .8 : 0; b.sombra.visible = o.y > -.05;
    }
    if (guanaco) { const g = guanaco.grupo; g.visible = s.g > .01; if (g.visible) { const q = vertical ? 1.95 : 2.9; g.scale.setScalar(q); g.position.set(vertical ? -.62 : -medio * .03, mezcla(-3, vertical ? 2.35 : 1.72, s.g), -1.3); g.rotation.y = mezcla(-2.4, .5, suave(tramo(s.gp, 0, .8))) + px * .35; } }
    fresco.grupo.visible = s.f > .005 && fresco.cajas.length > 0;
    if (fresco.grupo.visible) { const e = vertical ? .64 : .60; fresco.cajas.forEach(({ g, c, b }, j) => {
      const d = j - s.ft, sep = vertical ? Math.max(1.75, medio * 1.7) : 2.15; g.scale.setScalar(e * (1 - Math.min(1, Math.abs(d)) * .12)); g.position.set(X0 + (vertical ? 0 : .45) + d * sep + (1 - s.f) * (medio + 3 + j), 0, -Math.abs(d) * 1.1); g.rotation.y = -.42 + d * -.22 + (1 - Math.min(1, Math.abs(d))) * giro * .6;
      const ab = suave(tramo(s.fp, .02 + j * .02, .15 + j * .02)), foco = 1 - Math.min(1, Math.abs(d)); c.cerrar(1 - ab); const sube = rebote(tramo(s.fp, .10 + j * .03, .28 + j * .03)); b.grupo.visible = ab > .15; b.grupo.position.set(0, .05 + sube * (1.72 + foco * .55), 0); b.malla.rotation.y = (1 - sube) * 4 + .42 + d * .2 - giro * .6 + foco * px * .2; b.u.uLuz.value = -.75 + px * .9; }); }
    const G = embalaje.grupo; G.visible = s.c > .005 && !!embalaje.pallet;
    if (G.visible) {
      const p = s.cp, z = suave(tramo(p, .50, .72)), pal = embalaje.pallet, e0 = vertical ? .70 : .76, e1 = Math.min(3.15 / (pal.alto + 1), (vertical ? 1.75 : 3.6) * medio / 3.6 * 1.25 / pal.ancho), e = mezcla(e0, vertical ? Math.min(e1, medio * 1.5 / pal.ancho) : e1, z), cx = X0 + (vertical ? 0 : .5);
      G.scale.setScalar(e); const r = G.rotation.y = mezcla(-.5, .55, suave(p)) + giro * .7, az = pal.ancla.z;
      G.position.set(cx - az * Math.sin(r) * e * (1 - z) + (1 - s.c) * (medio + 4), z * .53 * e, -az * Math.cos(r) * e * (1 - z)); embalaje.caja.grupo.position.set(0, 0, az);
      embalaje.pallet.grupo.visible = p > .5; if (p > .5) { pal.armar(tramo(p, .58, .95)); pal.grupo.children.forEach((c, i) => { if (i) c.visible = p > .56; }); }
      embalaje.caja.sombra.visible = z < .5; embalaje.caja.cerrar(suave(tramo(p, .36, .50)));
      embalaje.bots.forEach((m, i) => { const q = tramo(p, .04 + i * .045, .15 + i * .045), c = 1 - (1 - q) ** 3; m.visible = q > 0 && p < .52; m.position.set(m.userData.x, .04 + (1 - c) * 7, m.userData.z + az); m.rotation.y = (1 - c) * 5; });
    }
    R.clear(); R.render(escena, cam);
    if (s.foto !== null && s.foto < 1) { vinedo.mover(s.foto, px, py); R.clearDepth(); R.render(vinedo.escena, vinedo.cam); }
  }
  function cuadro(t) {
    requestAnimationFrame(cuadro); const dt = Math.min(.05, (t - t0) / 1000); t0 = t;
    if (document.documentElement.scrollHeight !== altoDoc) { altoDoc = document.documentElement.scrollHeight; M = medidas(); sucio = true; }
    const y = scrollY, f = quieto ? 1 : 1 - Math.exp(-dt * 8.5); if (Math.abs(y - ys) > innerHeight * 5) ys = y - Math.sign(y - ys) * innerHeight * .6; ys += (y - ys) * f; if (Math.abs(y - ys) < .3) ys = y;
    const mx = quieto ? 0 : punt.x, my = quieto ? 0 : punt.y, dx = mx - punt.sx, dy = my - punt.sy; punt.sx += dx * (1 - Math.exp(-dt * 4)); punt.sy += dy * (1 - Math.exp(-dt * 4));
    if (tomado === null && Math.abs(vel) > .0004) { giro += vel; vel *= .945; sucio = true; }
    const clave = y + '|' + ys.toFixed(1) + '|' + punt.sx.toFixed(3) + punt.sy.toFixed(3); if (clave !== ultimo) sucio = true; ultimo = clave;
    if (!activo || !sucio) return; sucio = false;
    const w = donde(ys), id = M[w.i].id; let s = E[id](w.p); if (w.k > 0) s = entre(s, E[M[w.i + 1].id](0), w.k);
    const paso = w.k > .5 ? M[w.i + 1].id + ':0' : id + ':' + (s.paso ?? 0); if (paso !== cuadro.paso) { cuadro.paso = paso; giro = Math.atan2(Math.sin(giro), Math.cos(giro)) * .0; vel = 0; }
    pintar(s); cuadros++; alPaso(w.k > .5 ? M[w.i + 1].id : id, w.k > .5 ? 0 : s.paso ?? 0, w.p, w.k);
  }
  medir(); requestAnimationFrame(cuadro);
  return {
    girable, girar, resto, pedir, listo: true,
    activar(x) { if (x !== activo) { activo = x; sucio = true; } },
    traducir() { for (const [id, b] of bot) b.dorso(dorso(id)); sucio = true; },
    get cuadros() { return cuadros; }, repintar() { sucio = true; }, info: () => R.info,
  };
}
