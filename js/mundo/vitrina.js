// Botella giratoria de la ficha: un lienzo propio que se crea la primera vez que se abre una.
import * as THREE from '../vendor/three.module.min.js';
import { crearBotella, ALTO } from './botella.js';
export function crearVitrina(canvas, metas, dorso, quieto) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); const esc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, .1, 50); const cache = new Map();
  let act = null, ang = 0, meta = 0, vel = 0, tomado = null, x0 = 0, vivo = false, turno = 0, inc = 0, tm = 0, inv = quieto;
  const medir = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); const d = Math.max(ALTO * 1.34 / 2 / Math.tan(12 * Math.PI / 180), 1.15 / Math.tan(12 * Math.PI / 180) / cam.aspect); cam.position.set(0, ALTO * .48, d); cam.lookAt(0, ALTO * .44, 0); };
  new ResizeObserver(medir).observe(canvas);
  canvas.addEventListener('pointerdown', (e) => { tomado = e.pointerId; x0 = e.clientX; vel = 0; canvas.setPointerCapture(tomado); });
  canvas.addEventListener('pointermove', (e) => { if (e.pointerId !== tomado) return; if (Math.abs(e.clientX - x0) > 2 && !inv) { inv = true; canvas.parentElement.classList.add('ya'); } vel = (e.clientX - x0) * .011; x0 = e.clientX; ang += vel; meta = ang; });
  const fin = (e) => { if (e.pointerId === tomado) tomado = null; }; canvas.addEventListener('pointerup', fin); canvas.addEventListener('pointercancel', fin);
  function cuadro() { if (!vivo) return; requestAnimationFrame(cuadro); if (!act) return;
    if (!inv && tomado === null) { const s = (performance.now() - tm) / 1000 - 1.5; meta = s > 0 && s < 1.3 ? -1.7 : 0; if (s > 3) tm = performance.now() + 2500; }
    if (tomado === null) { if (Math.abs(vel) > .001) { ang += vel; vel *= .95; meta = ang; } else ang += (meta - ang) * (quieto ? 1 : .075); }
    inc += (0 - inc) * .06; act.malla.rotation.y = ang; act.grupo.position.y = -inc * .5; act.u.uLuz.value = -.7 + Math.sin(ang * .5) * .3; R.render(esc, cam); }
  return {
    async mostrar(id) { const n = ++turno; if (!cache.has(id)) cache.set(id, await crearBotella(id, metas[id])); if (n !== turno) return; const b = cache.get(id); b.dorso(dorso(id)); if (act) esc.remove(act.grupo); act = b; b.ver(true); esc.add(b.grupo); vel = 0; meta = 0; ang = quieto ? 0 : -3.6; inc = quieto ? 0 : 1; tm = performance.now(); medir(); if (!vivo) { vivo = true; cuadro(); } },
    giro(a) { inv = true; vel = 0; meta += a; }, parar() { vivo = false; turno++; },
  };
}
