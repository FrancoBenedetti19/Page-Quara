// Botella giratoria de la ficha: un lienzo propio que ocupa toda la ventana. La cámara corre la botella de lugar
// entre la presentación (grande, con su frase) y la ficha técnica (a un costado, o arriba en el celular).
import * as THREE from '../vendor/three.module.min.js';
import { crearBotella, ALTO } from './botella.js';
import { crearFrutas } from './frutas.js';
import { limitar, mezcla, suave, tramo } from './recursos.js';
const FRUTA = { 'quara-fresco-durazno': 'durazno', 'quara-fresco-frutos-rojos': 'frutos', 'quara-fresco-naranja': 'naranja' };
const TAN = Math.tan(12 * Math.PI / 180);

export function crearVitrina(canvas, metas, dorso, quieto, { alTocar }) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }), esc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, .1, 60), cache = new Map(), frutas = new Map();
  let fr = null, tf = 0, act = null, id_ = '', ang = 0, meta = 0, vel = 0, tomado = null, x0 = 0, movio = 0, vivo = false, turno = 0, inc = 0, tm = 0, inv = quieto, W = 1, H = 1, ult = 0;
  let tec = 0, tecMeta = 0, golpe = 0, llama = null, pidiendo = null, tl = 0, lx = -9, paseo = null, ladoX = 0, dist = 9;
  const vertical = () => W / H < .9;
  const medir = () => { W = canvas.clientWidth; H = canvas.clientHeight; if (!W || !H) return; R.setPixelRatio(Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.6e6 / (W * H)))); R.setSize(W, H, false); cam.aspect = W / H; };
  new ResizeObserver(medir).observe(canvas);
  function encuadrar() {
    const k = suave(tec), v = vertical(), cx = v ? .5 : mezcla(.33, .21, k), alto = v ? mezcla(.55, .35, k) : mezcla(.92, .84, k), cy = v ? mezcla(.075, .055, k) + alto / 2 : .5; dist = ALTO * 1.10 / 2 / (TAN * alto);
    cam.position.set(0, ALTO * .52, dist); cam.lookAt(0, ALTO * .50, 0); cam.updateProjectionMatrix(); cam.setViewOffset(W, H, W * (.5 - cx), H * (.5 - cy), W, H); ladoX = TAN * dist * cam.aspect * 2 * cx;   // de la botella al borde izquierdo
  }
  canvas.addEventListener('pointerdown', (e) => { tomado = e.pointerId; x0 = e.clientX; movio = 0; vel = 0; canvas.setPointerCapture(tomado); });
  canvas.addEventListener('pointermove', (e) => { if (e.pointerId !== tomado) return; const d = e.clientX - x0; movio += Math.abs(d); if (movio > 6 && !inv) { inv = true; } vel = d * .011; x0 = e.clientX; ang += vel; meta = ang; });
  const fin = (e) => { if (e.pointerId !== tomado) return; tomado = null; if (e.type === 'pointerup' && movio < 6) alTocar?.(); }; canvas.addEventListener('pointerup', fin); canvas.addEventListener('pointercancel', fin);
  const vuelta = () => Math.round(ang / (2 * Math.PI)) * 2 * Math.PI;

  function moverLlama(t, dt) {
    const g = llama.grupo, q = vertical() ? 1.28 : 1.62, s = (t - tl) / 1000, puesto = vertical() ? -.98 : -1.28, afuera = -ladoX - q * .6; let x, mira = 1;
    if (paseo) {                                                          // cruza la pantalla: va o vuelve
      const u = limitar((t - paseo.t0) / paseo.ms), e = u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2; x = mezcla(paseo.de, paseo.a, e); mira = Math.sign(paseo.a - paseo.de) || 1; if (u >= 1) { const f = paseo.fin; paseo = null; f?.(); }
    } else x = tecMeta ? lx : (quieto ? puesto : mezcla(afuera, puesto, 1 - (1 - limitar(s / 2.4)) ** 2));
    const v = Math.abs(x - lx) / Math.max(dt, .001), anda = limitar(v / .5); lx = x; g.position.set(x, q * .53 + .02, paseo ? .75 : -.7); g.scale.setScalar(q); const giro = mira > 0 ? mezcla(.34, .10, anda) : Math.PI - .10; g.rotation.y += (giro - g.rotation.y) * Math.min(1, dt * 9);
    llama.mover(x / (q * .30), anda, quieto ? 0 : t / 1000, suave(tramo(s, 2.5, 3.3)) * (1 - anda)); g.visible = x > -ladoX - q * 1.2;
  }
  function cuadro(t) {
    if (!vivo) return; requestAnimationFrame(cuadro); if (!act) return; const dt = Math.min(.1, (t - ult) / 1000 || .016); ult = t;
    if (!inv && tomado === null && !tecMeta) { const s = (performance.now() - tm) / 1000 - 1.6; meta = s > 0 && s < 1.2 ? -1.5 : 0; if (s > 3) tm = performance.now() + 4000; }
    if (tomado === null) { if (Math.abs(vel) > .001) { ang += vel; vel *= .95; meta = ang; } else ang += (meta - ang) * (quieto ? 1 : 1 - Math.exp(-dt * (tec !== tecMeta ? 7 : 4.6))); }
    tec = quieto ? tecMeta : tec + limitar(tecMeta - tec, -dt * 1.35, dt * 1.35); golpe *= Math.exp(-dt * 2.2); encuadrar();
    inc += (0 - inc) * (1 - Math.exp(-dt * 3.6)); act.malla.rotation.y = ang; act.grupo.position.y = -inc * .5; act.grupo.rotation.z = Math.sin(golpe * Math.PI) * .05; act.u.uLuz.value = -.7 + Math.sin(ang * .5) * .3;
    if (fr) { const s = (performance.now() - tf) / 1000, a = quieto ? 1 : Math.min(1, s / 1.6), e = (vertical() ? .84 : .80) * (1 + golpe * .75); fr.mover(a, ang * .12 + golpe * 1.4, quieto ? 0 : s, { x: 0, y: .6 }, { x: 0, y: ALTO * .56, z: 0 }, e, 2, true, 0); }
    if (llama && id_ === 'quara-single-vineyard') moverLlama(t, dt);
    R.render(esc, cam);
  }
  return {
    async mostrar(id) {
      const n = ++turno; if (!cache.has(id)) cache.set(id, await crearBotella(id, metas[id])); if (n !== turno) return; const b = cache.get(id); b.dorso(dorso(id)); if (act) esc.remove(act.grupo); act = b; id_ = id; b.ver(true); esc.add(b.grupo);
      if (fr) { esc.remove(fr.grupo); fr = null; } if (llama) llama.grupo.visible = false; tec = tecMeta = golpe = 0; paseo = null;
      const cl = FRUTA[id]; if (cl) (frutas.get(cl) ? Promise.resolve(frutas.get(cl)) : crearFrutas(cl)).then((f) => { frutas.set(cl, f); if (n !== turno) return; fr = f; tf = performance.now(); esc.add(f.grupo); }).catch(() => {});
      if (id === 'quara-single-vineyard') { pidiendo ??= import('./guanaco.js').then((m) => m.crearGuanaco(R)); pidiendo.then((l) => { if (!llama) { llama = l; esc.add(l.grupo); } if (n === turno) { tl = performance.now(); lx = -9; } }).catch(() => {}); }
      vel = 0; meta = 0; ang = quieto ? 0 : -3.6; inc = quieto ? 0 : 1; tm = performance.now(); medir(); if (!vivo) { vivo = true; ult = performance.now(); requestAnimationFrame(cuadro); }
    },
    // pasa a la ficha técnica o vuelve; devuelve si la llama va a hacer de telón
    tecnica(si, ms, alTerminar) {
      tecMeta = si ? 1 : 0; vel = 0; golpe = quieto ? 0 : 1; inv = true; meta = vuelta() + (si ? Math.PI : 0); const hay = !!llama && id_ === 'quara-single-vineyard' && !quieto && !vertical();
      if (hay) paseo = si ? { t0: performance.now(), ms, de: Math.max(lx, -ladoX), a: TAN * 9.6 * cam.aspect * 2, fin: alTerminar } : { t0: performance.now(), ms, de: TAN * 9.6 * cam.aspect * 2, a: -1.28, fin: () => { tl = performance.now() - 2400; alTerminar?.(); } };
      return hay;
    },
    // dónde está la etiqueta de atrás, en píxeles: de ahí sale (y ahí vuelve) la ficha
    etiqueta() { const m = act?.u.uRectD.value, r = .40, f = (x, y) => { const v = new THREE.Vector3(x, y, .3).project(cam); return [(v.x * .5 + .5) * W, (.5 - v.y * .5) * H]; }; if (!m) return null; const [a, b] = f(-r, (1 - m.x) * ALTO), [c, d] = f(r, (1 - m.y) * ALTO); return { x: a, y: b, w: c - a, h: d - b }; },
    llamaX() { const v = new THREE.Vector3(lx, 1, .75).project(cam); return (v.x * .5 + .5) * W; },
    giro(a) { inv = true; vel = 0; meta += a; }, parar() { vivo = false; turno++; paseo = null; },
  };
}
