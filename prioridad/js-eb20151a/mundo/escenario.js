// Dirige la escena 3D única que vive detrás de la página: el viñedo de la portada y el desfile de los vinos, los dos atados al scroll.
// Dibuja solo si algo cambió y baja el detalle en equipos lentos.
import * as THREE from '../vendor/three.module.min.js';
import { crearPelicula } from './pelicula.js';
import { crearDesfile, TAN, QUIETA } from './desfile.js';
import { limitar, tramo, suave, mezcla, CHICO } from './recursos.js';

export async function crearMundo({ canvas, portada, tira, paradas, metas, dorso, vino, logos, quieto, conVina, lienzoPelicula, nivelFijo, medidasPantalla, alElegir, alCambiar }) {
  // ¿Hay placa de video? Sin ella el navegador dibuja con el procesador: se usa directamente la versión más liviana.
  const sinPlaca = (() => { try { const g = document.createElement('canvas').getContext('webgl2'); if (!g) return false; const e = g.getExtension('WEBGL_debug_renderer_info'), n = e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; g.getExtension('WEBGL_lose_context')?.loseContext(); return /swiftshader|llvmpipe|software|basic render/i.test(n) || !document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true }); } catch { return false; } })();
  let nivel = nivelFijo ?? (sinPlaca ? 3 : 0);   // 0 todo · 1 y 2 menos detalle · 3 viñedo filmado
  const chica = sinPlaca || nivelFijo === 3, R = new THREE.WebGLRenderer({ canvas, antialias: nivel < 3, powerPreference: 'high-performance' }); R.outputColorSpace = THREE.SRGBColorSpace; R.autoClear = false;
  let sucio = true, vw = 1, vh = 1, dpr = 1, vertical = false;
  let pelicula = null; const filmar = () => { if (!pelicula && conVina) { pelicula = crearPelicula(lienzoPelicula); pelicula.alCargar(() => { sucio = true; }); pelicula.medir(vw, vh); } return pelicula?.listo; };
  const [vinedo, des] = await Promise.all([conVina && nivel < 3 ? import('./vinedo.js').then((m) => m.crearVinedo()) : null, crearDesfile(R, { paradas, metas, dorso, vino, logos, chica, quieto })]); des.alCargar = () => { sucio = true; };
  function medir() {
    vw = canvas.clientWidth; vh = canvas.clientHeight; if (!vw || !vh) return; const a = vw / vh; vertical = a < .9;
    // tope de píxeles: en monitores grandes no se dibuja a resolución completa
    dpr = Math.max(.4, Math.min(devicePixelRatio || 1, CHICO ? [2.3, 1.75, 1.5, 1.75][nivel] : 2, Math.sqrt(([2.6e6, 1.7e6, 1.2e6, chica ? .62e6 : 1.1e6][nivel]) / (vw * vh)))); pelicula?.medir(vw, vh); R.setPixelRatio(dpr); R.setSize(vw, vh, false);
    vinedo?.medir(a, vw * dpr, vh * dpr); des.medir(vw, vh, dpr, medidasPantalla()); sucio = true;
  }
  addEventListener('resize', medir); new ResizeObserver(medir).observe(canvas); medir();

  // ---- del scroll a la parada. Cada una ocupa su peso, en pantallas: un rato quieta y después el paso a la siguiente
  const pesos = paradas.map((p) => p.peso), ini = pesos.reduce((a, p) => [...a, a.at(-1) + p], [0]), total = ini.at(-1);
  const alturaTira = () => (total + 1) * 100;      // en lvh
  let yA = 0, hA = 1, yB = 0, hB = 1, altoDoc = 0; const ubicar = () => { yA = portada.offsetTop; hA = Math.max(1, portada.offsetHeight - vh); yB = tira.offsetTop; hB = Math.max(1, tira.offsetHeight - vh); altoDoc = document.documentElement.scrollHeight; };
  const donde = (y) => { const f = conVina ? tramo(y, yA + hA * .01, yA + hA) : 1, desde = conVina ? yA + hA : yB - 1, q = conVina ? limitar((y - desde) / Math.max(1, yB - desde + hB / total * .16)) : limitar((y - yB) / (hB / total * .55) + .02), u = limitar((y - yB) / hB) * total; let i = 0; while (i < paradas.length - 1 && u >= ini[i + 1]) i++; const l = (u - ini[i]) / pesos[i], ultima = i === paradas.length - 1; return { f, q, i, k: ultima ? 0 : tramo(l, QUIETA, 1), u }; };
  const yDe = (i) => yB + (ini[i] + pesos[i] * (i ? QUIETA * .42 : QUIETA * .8)) / total * hB;

  // ---- descorche: se acerca al pico, sale el corcho (o la tapa) con gotas de vino y avisa para que el vino llene la pantalla
  const GOTAS = 110, gota = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color() } }, vertexShader: 'varying vec3 n, v; void main(){ vec4 p = modelViewMatrix * instanceMatrix * vec4(position, 1.); n = normalize(mat3(modelViewMatrix) * mat3(instanceMatrix) * position); v = normalize(-p.xyz); gl_Position = projectionMatrix * p; }', fragmentShader: 'uniform vec3 c; varying vec3 n, v; void main(){ float f = pow(1. - max(dot(n, v), 0.), 2.), s = pow(max(dot(n, normalize(vec3(-.5, .8, .6))), 0.), 40.); gl_FragColor = vec4(c * (.94 + .22 * n.y) + c * f * .35 + s * .85, 1.); }' }), GOTAS); gota.frustumCulled = false; gota.visible = false; des.esc.add(gota);
  const azar = Array.from({ length: GOTAS }, (_, i) => { const a = i * 2.39996, q = ((i * 37) % 100) / 100; return { x: Math.cos(a) * (.2 + q * 1.9), y: 2.2 + ((i * 53) % 100) / 100 * 3.6, z: Math.sin(a) * (.3 + q * 1.4) + .5, r: .007 + (((i * 29) % 100) / 100) ** 2 * .036, d: ((i * 17) % 100) / 100 * .10 }; }), O3 = new THREE.Object3D(), ARR = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3(); let D = null;
  function animarDescorche(t) {
    const SUBE = D.b.rosca ? 460 : 760, e = t - D.t0, k = Math.min(1, e / SUBE), v = Math.max(0, (e - SUBE) / 1000), b = D.b; b.destapar(Math.max(.001, k), D.color, v); if (v > 0 && !D.salto) { D.salto = true; D.alSaltar(); } b.grupo.rotation.z += Math.sin(e * .055) * .012 * k * (v ? Math.max(0, 1 - v * 3) : 1);
    const m = b.boca().project(des.cam), px = (m.x * .5 + .5) * vw, py = (.5 - m.y * .5) * vh, u = suave(Math.min(1, e / 560)), z = 1 + u * (vertical ? .55 : .85) + v * .25, tx = mezcla(px, vw / 2, u), ty = mezcla(py, vh * .46, u); des.cam.setViewOffset(vw, vh, px - tx / z, des.off + py - ty / z, vw / z, vh / z);
    gota.visible = v > 0; if (v > 0) { const o = D.o ??= b.boca(); azar.forEach((g, i) => { const s = Math.max(0, v - g.d); O3.position.set(o.x + g.x * s, o.y + g.y * s - 5.2 * s * s, o.z + g.z * s); const vy = g.y - 10.4 * s, q = Math.hypot(g.x, vy, g.z); O3.quaternion.setFromUnitVectors(ARR, dir.set(g.x / q, vy / q, g.z / q)); const r = s > 0 ? g.r : 0; O3.scale.set(r, r * (1 + q * .22), r); O3.updateMatrix(); gota.setMatrixAt(i, O3.matrix); }); gota.instanceMatrix.needsUpdate = true; }
  }

  // ---- mano y mouse
  const punt = { x: 0, y: 0, sx: 0, sy: 0 }; let sel = null, giro = 0, vgiro = 0, tomado = null, x0 = 0, movio = 0;
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { punt.x = e.clientX / innerWidth * 2 - 1; punt.y = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
  const bajo = (x, y) => { let r = null, m = 1e9; for (const id of des.visibles()) { const c = des.a2d(id); if (!c) continue; const dx = Math.abs(x - c.x); if (dx < Math.max(34, c.w * 1.25) && y > c.y1 - 14 && y < c.y2 + 16 && dx < m) { m = dx; r = id; } } return r; };
  function jugable(el) {
    let i0 = null; el.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && tomado === null) el.style.cursor = bajo(e.clientX, e.clientY) ? 'pointer' : ''; }, { passive: true });
    el.addEventListener('pointerdown', (e) => { if (e.button || e.target.closest('a,button')) return; i0 = bajo(e.clientX, e.clientY); if (!i0) return; if (sel !== i0) { sel = i0; giro = 0; } des.dorso(i0); tomado = e.pointerId; x0 = e.clientX; movio = 0; vgiro = 0; el.classList.add('girando'); });
    addEventListener('pointermove', (e) => { if (e.pointerId !== tomado) return; const d = e.clientX - x0; x0 = e.clientX; movio += Math.abs(d); vgiro = d * .011; giro += vgiro; sucio = true; }, { passive: true });
    const fin = (e) => { if (e.pointerId !== tomado) return; tomado = null; el.classList.remove('girando'); if (e.type === 'pointerup' && movio < 6 && i0) alElegir(i0); }; addEventListener('pointerup', fin); addEventListener('pointercancel', fin);
  }

  // ---- cuadro
  let tiempo = 0, toque = performance.now(); for (const ev of ['scroll', 'pointermove', 'touchmove', 'pointerdown', 'keydown']) addEventListener(ev, () => { toque = performance.now(); }, { passive: true });
  let ys = scrollY, t0 = performance.now(), activo = true, cuadros = 0, dibujo = false, ultimo = '', inclina = 0, est = donde(scrollY), clave = '';
  function pintar() {
    const film = nivel >= 3 && conVina, { f, q, i, k } = est, px = punt.sx, py = punt.sy; if (pelicula) pelicula.dibujar((f - .02) / .78, film ? 1 - suave(tramo(f, .80, .97)) : 0); if (film && f < .79) return; R.clear();
    if (D || f > .78 || !vinedo) { const s = { i, k, q: conVina && f < 1 ? 0 : q, tiempo, giro, sel, px, py, inclina }; des.pintar([1, .8, .6, .42][nivel], s, D ? () => animarDescorche(performance.now()) : null); }
    if (vinedo && !film && f < 1) vinedo.dibujar(R, f, px, py, tiempo);
    const gl = R.getContext(); R.setRenderTarget(null); gl.colorMask(false, false, false, true); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.colorMask(true, true, true, true); R.state.reset();      // lienzo siempre opaco: si no, por el borde de las hojas se ve el fondo claro de la página
  }
  // Si el equipo no llega a unos 26 cuadros por segundo, se pasa a un nivel más liviano.
  const ritmo = []; let lentas = 0;
  function subirNivel(n) { n = Math.min(3, n); if (n <= nivel) return; nivel = n; if (n === 3) filmar(); else vinedo?.aliviar([1, .65, .42][n]); medir(); }
  // cuenta la mediana de 14 cuadros: un tirón mientras baja una botella no es un equipo lento. En celulares baja de a un nivel y llega
  // al viñedo filmado solo si, ya aliviado, sigue sin llegar dos veces seguidas
  function medirRitmo(ms) { if (!dibujo || D || nivel >= 3 || nivelFijo !== undefined || document.hidden || ms > 6000) { ritmo.length = 0; return; } if (ritmo.push(ms) < 14) return; const m = ritmo.sort((a, b) => a - b)[7]; ritmo.length = 0; lentas = m > 38 ? lentas + 1 : 0; if (!lentas) return;
    if (!CHICO) subirNivel(m > 130 ? 3 : nivel + 1); else if (nivel < 2) { subirNivel(nivel + 1); lentas = 0; } else if (m > 70 && lentas > 1) subirNivel(3); }
  function cuadro(t) {
    requestAnimationFrame(cuadro); const real = t - t0, dt = Math.min(.25, real / 1000); t0 = t; medirRitmo(real); if (!activo) return; if (document.documentElement.scrollHeight !== altoDoc) { ubicar(); sucio = true; }
    const y = scrollY, m = quieto ? 1 : 1 - Math.exp(-dt * 8.5); if (Math.abs(y - ys) > vh * 5) ys = y - Math.sign(y - ys) * vh * .5; ys += (y - ys) * m; if (Math.abs(y - ys) < .3) ys = y;
    const mx = quieto || nivel > 1 ? 0 : punt.x, my = quieto || nivel > 1 ? 0 : punt.y; punt.sx += (mx - punt.sx) * (1 - Math.exp(-dt * 4)); punt.sy += (my - punt.sy) * (1 - Math.exp(-dt * 4));
    if (tomado === null && Math.abs(giro) > .0004) { if (Math.abs(vgiro) > .004) { giro += vgiro * dt * 60; vgiro *= Math.exp(-dt * 3); } else giro += (Math.round(giro / 6.2832) * 6.2832 - giro) * (1 - Math.exp(-dt * 2.2)); if (Math.abs(giro - Math.round(giro / 6.2832) * 6.2832) < .002 && Math.abs(vgiro) < .004) giro = 0; sucio = true; }
    const inc = quieto ? 0 : limitar((y - ys) / vh, -1, 1) * .10; if (Math.abs(inc - inclina) > .0004) { inclina += (inc - inclina) * (1 - Math.exp(-dt * 7)); sucio = true; }
    const c = y + '|' + ys.toFixed(1) + '|' + punt.sx.toFixed(3) + punt.sy.toFixed(3); if (c !== ultimo) sucio = true; ultimo = c; if (D) sucio = true; else est = donde(ys);
    // brisa, frutas y llama: siguen un rato después del último gesto
    if (!quieto && nivel < 3 && t - toque < (est.f < 1 ? 6000 : 25000)) { tiempo += dt; sucio = true; }
    const n = est.f < 1 || est.q < .9 ? null : est.k < .10 ? est.i : est.k > .93 ? est.i + 1 : null, cl = n + ''; if (cl !== clave) { clave = cl; if (n !== null) { sel = null; giro = vgiro = 0; } alCambiar(n); }
    dibujo = sucio; if (!dibujo) return; sucio = false; pintar(); cuadros++; if (n !== null && (!CHICO || est.k === 0)) alCambiar.mover?.();
  }
  // Prueba de velocidad detrás de la presentación: unos cuadros del viñedo y se elige el nivel antes de mostrar nada.
  await Promise.race([des.primero, new Promise((r) => setTimeout(r, 6000))]);
  if (nivel === 3) await Promise.race([filmar(), new Promise((r) => setTimeout(r, 6000))]);
  else if (nivelFijo === undefined && conVina) {
    const gl = R.getContext(), px = new Uint8Array(4), vez = () => { const t = performance.now(); R.clear(); vinedo.dibujar(R, .28, 0, 0, 0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; };
    vez(); vez(); const m = [vez(), vez(), vez()].sort((a, b) => a - b)[1], n = m > (CHICO ? 140 : 62) ? 3 : m > 36 ? 2 : m > 23 ? 1 : 0; if (n) subirNivel(n); if (n === 3) await Promise.race([pelicula.listo, new Promise((r) => setTimeout(r, 6000))]);
  }
  ubicar();
  // La primera vez que se dibuja una escena, la placa prepara texturas y sombreadores y eso traba medio segundo. Se hace antes: la primera,
  // detrás de la presentación; las demás, de a una y solo mientras nadie desliza. Lo que se dibuja de más se tapa en el mismo cuadro.
  const ensayar = (i, k, q = 1) => { R.clear(); des.pintar([1, .8, .6, .42][nivel], { i, k, q, tiempo, giro: 0, sel: null, px: 0, py: 0, inclina: 0 }); pintar(); };
  if (!sinPlaca && nivel < 3) { ensayar(0, 0, .3); ensayar(0, 0); }
  requestAnimationFrame(cuadro);
  des.resto.then(() => {
    if (sinPlaca || nivel >= 3) return; const mundos = paradas.map((p) => p.mundo), cola = [[0, .5], [2, .4]]; paradas.forEach((p, i) => { if (i && mundos[i] !== mundos[i - 1]) cola.push([i, 0], [i - 1, .5]); });
    (function sigue() { if (!cola.length || nivel >= 3) return; if (!D && !document.hidden && performance.now() - toque > 350) ensayar(...cola.shift()); setTimeout(sigue, 90); })();
  });
  return {
    nivel: () => nivel, jugable, resto: des.resto, get cuadros() { return cuadros; }, medir() { altoDoc = 0; medir(); ubicar(); }, total, alturaTira, yDe: (i) => { ubicar(); return yDe(i); }, parada: (id) => paradas.findIndex((p) => p.ids.includes(id)), estado: () => ({ ...est }), entran: () => des.todas(),
    activar(x) { if (x !== activo) { activo = x; sucio = true; t0 = performance.now(); } }, repintar() { sucio = true; }, traducir() { des.traducir(); sucio = true; }, caja2d: (id) => des.a2d(id), visibles: () => (est.f >= .8 ? des.visibles() : []),
    // devuelve false si esa botella todavía no está a la vista
    descorchar(id, color, alSaltar) { const b = des.bot.get(id); if (!b || D || !b.grupo.visible || est.k > .12) return false; giro = vgiro = 0; gota.material.uniforms.c.value.set(color).convertLinearToSRGB(); D = { b, color, t0: performance.now(), alSaltar }; sucio = true; return true; },
    tapar() { if (!D) return; D.b.destapar(0, D.color); gota.visible = false; D = null; sucio = true; }, info: () => R.info,
  };
}
