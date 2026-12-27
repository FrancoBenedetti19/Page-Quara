// El estudio de la presentación de un vino: una sola botella que acompaña el deslizar. Cada capítulo le dice dónde estar,
// cuánto girar, si sirve la copa o si la rodean los aromas. Se puede girar con la mano en cualquier momento.
import * as THREE from '../vendor/three.module.min.js';
import { crearBotella, ALTO } from './botella.js';
import { crearFrutas } from './frutas.js';
import { crearCopa } from './copa.js';
import { crearCaja, crearPallet, carasDe } from './caja.js';
import { textura, limitar, mezcla, suave, tramo, CHICO } from './recursos.js';
const TAN = Math.tan(12 * Math.PI / 180), DIST = 14, ALTURA = 2 * DIST * TAN;       // lo que se ve de alto en el plano de la botella
export const REPOSO = { cx: .5, cy: .5, alto: .9, giro: 0, rz: 0, frutas: 0, abren: 1, orbita: 0, copa: 0, nivel: 0, chorro: 0, abierta: 0, ccx: .5, ccy: .6, calto: .6, sirve: 0, llama: 0, pallet: 0, arma: 0, pgiro: 0 };

export function crearVitrina(canvas, metas, dorso, quieto) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }), esc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, .1, 60), cache = new Map(), frutas = new Map(); cam.position.z = DIST;
  const pivote = new THREE.Group(), base = new THREE.Group(), copa = crearCopa(); esc.add(pivote, base, copa.grupo); copa.grupo.visible = false;
  const chorro = new THREE.Mesh(new THREE.CylinderGeometry(1, .62, 1, 14, 1, true), new THREE.ShaderMaterial({ uniforms: copa.U, vertexShader: 'varying vec3 n; varying float h; uniform float t; void main(){ n = normalize(normalMatrix * normal); h = uv.y; vec3 p = position; p.xz *= 1. + sin(h * 26. + t * 22.) * .10; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }', fragmentShader: 'uniform vec3 c; uniform float claro; varying vec3 n; void main(){ gl_FragColor = vec4(c * mix(.75, 1.25, abs(n.x)) + pow(max(dot(n, normalize(vec3(-.5, .3, .8))), 0.), 14.) * .5, mix(1., .92, claro)); }' })); chorro.renderOrder = 33; chorro.visible = false; esc.add(chorro);
  let act = null, id_ = '', color = new THREE.Color(), claro = 0, fr = null, vivo = false, turno = 0, W = 1, H = 1, ult = 0, tf = 0, llama = null, pidiendo = null, tl = 0, lx = -9, mano = 0, vel = 0, tomado = null, x0 = 0, entra = 1, S = { ...REPOSO }, visible = true;
  // ---- el pallet del vino, armándose caja por caja
  const G = new THREE.Group(), carga = new THREE.Group(); G.add(carga); G.visible = false; esc.add(G); const sol = new THREE.DirectionalLight('#fff3e2', 2.6), cielo = new THREE.HemisphereLight('#eef2fb', '#8d7058', 1.7); sol.position.set(-6, 9, 9); esc.add(sol, cielo); let pal = null, turnoP = 0;
  if (!CHICO) { R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); sol.shadow.radius = 4; sol.shadow.normalBias = .02; sol.shadow.bias = -.001; Object.assign(sol.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 30 }); }
  async function vestirPallet(d) { const n = ++turnoP; if (pal) { carga.remove(pal.grupo); pal = null; } if (!d) return; const [cs, carton, tablas] = await Promise.all([carasDe(d.arte), textura('img/cajas/carton.webp', { srgb: true, repetir: true }), textura('img/real/tablas.webp', { srgb: true, repetir: true })]); if (n !== turnoP) return; tablas.wrapT = THREE.RepeatWrapping; const c = crearCaja(cs, carton, d.noche); pal = crearPallet(c.mats, d.porPiso, d.pisos, tablas); pal.grupo.traverse((m) => { if (m.isMesh && m !== pal.sombra) m.castShadow = m.receiveShadow = !CHICO; }); carga.add(pal.grupo); }
  const vertical = () => W / H < .9;
  const medir = () => { W = canvas.clientWidth; H = canvas.clientHeight; if (!W || !H) return; R.setPixelRatio(Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.4e6 / (W * H)))); R.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); }; new ResizeObserver(medir).observe(canvas);
  canvas.addEventListener('pointerdown', (e) => { tomado = e.pointerId; x0 = e.clientX; vel = 0; canvas.setPointerCapture(tomado); });
  canvas.addEventListener('pointermove', (e) => { if (e.pointerId !== tomado) return; vel = (e.clientX - x0) * .011; x0 = e.clientX; mano += vel; });
  const fin = (e) => { if (e.pointerId === tomado) tomado = null; }; canvas.addEventListener('pointerup', fin); canvas.addEventListener('pointercancel', fin);
  const enX = (cx) => (cx - .5) * ALTURA * cam.aspect, enY = (cy) => (.5 - cy) * ALTURA;

  function moverLlama(t, dt, s) {
    const g = llama.grupo, q = vertical() ? 1.28 : 1.62, k = (t - tl) / 1000, puesto = vertical() ? -.98 : -1.28, afuera = -(S.cx * ALTURA * cam.aspect) / s - q * .6, x = quieto ? puesto : mezcla(afuera, puesto, 1 - (1 - limitar(k / 2.4)) ** 2), anda = limitar(Math.abs(x - lx) / Math.max(dt, .001) / .5); lx = x; g.position.set(x, q * .53 + .02, -.7); g.scale.setScalar(q); g.rotation.y += (mezcla(.34, .10, anda) - g.rotation.y) * Math.min(1, dt * 9);
    llama.mover(x / (q * .30), anda, quieto ? 0 : t / 1000, suave(tramo(k, 2.5, 3.3)) * (1 - anda)); g.visible = S.llama > .01 && x > afuera - q;
  }
  function cuadro(t) {
    if (!vivo) return; requestAnimationFrame(cuadro); if (!act || !visible) { ult = t; return; } const dt = Math.min(.1, (t - ult) / 1000 || .016), T = quieto ? 0 : t / 1000; ult = t;
    if (tomado === null) { if (Math.abs(vel) > .0006) { mano += vel; vel *= Math.exp(-dt * 3); } else mano += (Math.round(mano / 6.2832) * 6.2832 - mano) * (1 - Math.exp(-dt * .9)); } entra *= Math.exp(-dt * 3.4); if (entra < .002) entra = 0;
    const s = S.alto * ALTURA / (ALTO * 1.02), x = enX(S.cx), y = enY(S.cy) - entra * .7, m = s * ALTO / 2;
    let px = x, py = y; const cs = S.calto * ALTURA / copa.alto, gx = enX(S.ccx), gf = enY(S.ccy) - S.calto * ALTURA / 2, gy = gf - (1 - S.copa) * ALTURA;      // gf: donde queda la copa ya apoyada
    if (S.sirve > 0) { const rz = S.rz, bx = gx - .10 * cs, by = gf + copa.alto * cs + .24 * cs, cxs = bx - Math.sin(-rz) * m * .888, cys = by - Math.cos(rz) * m * .888; px = mezcla(x, cxs, S.sirve); py = mezcla(y, cys, S.sirve); }
    pivote.position.set(px, py, 0); pivote.rotation.z = S.rz; pivote.scale.setScalar(s); act.grupo.position.y = -ALTO / 2; act.malla.rotation.y = S.giro + mano - entra * 3.4 + Math.atan2(px, DIST); act.u.uLuz.value = -.7 + Math.sin(S.giro * .5 + mano * .4) * .3; act.sombra.visible = Math.abs(S.rz) < .02 && S.copa < .02; act.destapar(S.abierta > 0 ? 1 : 0, color, S.abierta * 4);
    base.position.set(x, y - m, 0); base.scale.setScalar(s);
    if (fr) fr.mover(S.frutas, S.orbita + mano * .12, T - tf, { x: 0, y: ALTO * .5 }, { x: 0, y: ALTO * .54, z: 0 }, (vertical() ? .92 : .98) * S.abren, 2, vertical(), 0);
    if (llama) { if (id_ === 'quara-single-vineyard') moverLlama(t, dt, s); else llama.grupo.visible = false; }
    copa.grupo.visible = S.copa > .005; if (copa.grupo.visible) { copa.grupo.position.set(gx, gy, 0); copa.grupo.scale.setScalar(cs); copa.grupo.rotation.set(.16, 0, Math.sin(T * 2.2) * .012 * S.nivel); copa.servir(S.nivel, mezcla(.25, 1, S.chorro), T, color, claro); }
    chorro.visible = S.chorro > .02; if (chorro.visible) { const a = gy + copa.alto * cs + .23 * cs, b = gy + copa.superficie(S.nivel) * cs, l = (a - b) * S.chorro; chorro.position.set(gx - .075 * cs, a - l / 2, .02); chorro.scale.set(.040 * cs, l, .040 * cs); }
    G.visible = S.pallet > .01 && !!pal; if (G.visible) { const v = vertical(), k = suave(S.pallet), al = v ? .44 : .66, ek = Math.min(al * ALTURA / (pal.alto + .6), (v ? .84 : .42) * ALTURA * cam.aspect / (pal.ancho * 1.35)); carga.scale.setScalar(ek); G.position.set(enX(v ? .5 : .70), enY(v ? .56 : .87) - (1 - k) * ALTURA, 0); G.rotation.set(.16, S.pgiro + mano, 0); pal.armar(S.arma, true); }
    pivote.visible = S.pallet < .98; R.render(esc, cam);
  }
  return {
    async mostrar(id, { copa: c, aromas, tipoClaro, pallet }) {
      const n = ++turno; vestirPallet(pallet).catch((e) => console.warn('Pallet', e)); if (!cache.has(id)) cache.set(id, await crearBotella(id, metas[id])); if (n !== turno) return; const b = cache.get(id); b.dorso(dorso(id)); if (act) pivote.remove(act.grupo); act = b; id_ = id; b.ver(true); pivote.add(b.grupo); color.set(c); color.convertLinearToSRGB(); claro = tipoClaro ? 1 : 0;
      if (fr) { base.remove(fr.grupo); fr = null; } if (llama) llama.grupo.visible = false;
      if (aromas.length) { const k = aromas.join(); (frutas.get(k) ? Promise.resolve(frutas.get(k)) : crearFrutas(aromas)).then((f) => { frutas.set(k, f); if (n !== turno) return; fr = f; tf = performance.now() / 1000; base.add(f.grupo); }).catch((e) => console.warn('Aromas', e)); }
      if (id === 'quara-single-vineyard') { pidiendo ??= import('./guanaco.js').then((m) => m.crearGuanaco(R)); pidiendo.then((l) => { if (!llama) { llama = l; base.add(l.grupo); } if (n === turno) { tl = performance.now(); lx = -9; } }).catch(() => {}); }
      vel = mano = 0; entra = quieto ? 0 : 1; medir(); if (!vivo) { vivo = true; ult = performance.now(); requestAnimationFrame(cuadro); }
    },
    poner(s, ver) { S = s; visible = ver; }, giro(a) { vel = a * .12; }, parar() { vivo = false; turno++; }, vertical,
    // para pruebas
    estado: () => ({ ...S, id: id_, visible, frutas3d: fr ? fr.grupo.children.filter((m) => m.visible).length : 0, mano }),
  };
}
