// Dirige la escena 3D única que vive detrás de la página: el viñedo de la portada, la rueda de vinos y el viaje en camión.
// Dibuja solo si algo cambió y baja el detalle en equipos lentos.
import * as THREE from '../vendor/three.module.min.js';
import { crearPelicula } from './pelicula.js';
import { crearRueda } from './rueda.js';
import { crearMancha } from './mancha.js';
import { ALTO } from './botella.js';
import { limitar, tramo, suave, mezcla, CHICO } from './recursos.js';

export const FIN_VINA = .66;           // hasta acá (del alto de la portada) dura el viñedo; después queda la rocola
const TAN = Math.tan(14 * Math.PI / 180);

export async function crearMundo({ canvas, seccion, ids, fotos, metas, dorso, datosViaje, quieto, conVina, lienzoPelicula, nivelFijo, medidasPantalla, alElegir, alSobresalir }) {
  // ¿Hay placa de video? Sin ella el navegador dibuja con el procesador: se usa directamente la versión más liviana.
  const sinPlaca = (() => { try { const g = document.createElement('canvas').getContext('webgl2'); if (!g) return false; const e = g.getExtension('WEBGL_debug_renderer_info'), n = e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; g.getExtension('WEBGL_lose_context')?.loseContext(); return /swiftshader|llvmpipe|software|basic render/i.test(n) || !document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true }); } catch { return false; } })();
  let nivel = nivelFijo ?? (sinPlaca ? 3 : 0);   // 0 todo · 1 y 2 menos detalle · 3 viñedo filmado
  const plano = sinPlaca || nivelFijo === 3;      // sin placa de video: mesa dibujada una sola vez y vinos con su foto. Un celular lento usa la película del viñedo, pero siempre botellas 3D
  const R = new THREE.WebGLRenderer({ canvas, antialias: nivel < 3, powerPreference: 'high-performance' }); R.outputColorSpace = THREE.SRGBColorSpace; R.autoClear = false; const sombras = nivel < 2 && !CHICO; if (sombras) { R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; }
  let sucio = true, vw = 1, vh = 1, dpr = 1;
  let pelicula = null; const filmar = () => { if (!pelicula && conVina) { pelicula = crearPelicula(lienzoPelicula); pelicula.alCargar(() => { sucio = true; }); pelicula.medir(vw, vh); } return pelicula?.listo; };
  const vinedo = conVina && nivel < 3 ? await import('./vinedo.js').then((m) => m.crearVinedo()) : null;

  // ---- la rueda de vinos sobre la mesa, con el viñedo desenfocado atrás
  const escena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, .1, 120), mancha = crearMancha(), luz = new THREE.DirectionalLight('#fff1dc', 2.7), luz2 = new THREE.HemisphereLight('#f3f5ff', '#7a5b44', 1.55); luz.position.set(-7, 11, 5);
  if (sombras) { luz.castShadow = true; luz.shadow.mapSize.set(2048, 2048); luz.shadow.radius = 6; luz.shadow.bias = -.0005; luz.shadow.normalBias = .03; Object.assign(luz.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 }); }
  luz.layers.enable(2); luz2.layers.enable(2); cam.layers.enable(2); escena.add(luz, luz2); let vertical = innerWidth / innerHeight < .9, roc = null;
  const listaRocola = crearRueda(R, { ids, metas, dorso, sombras, fotos }).then((r) => { roc = r; escena.add(r.grupo); r.cargar.then(() => { sucio = true; }); medir(); });

  // ---- viaje: se carga después, sin frenar la entrada
  let viaje = null; const resto = (async () => { await listaRocola; await roc.cargar; const m = await import('./viaje.js'); viaje = Object.assign(await m.crearViaje(R, { metas, datos: datosViaje, sombras, liviano: plano }), { DURA: m.DURA }); viaje.medir(vw / vh); await pedirViaje(ids[0]); viaje.capa('todo'); viaje.mover(4.2, { x: .5, y: .5, alto: .5, giro: 0 }); R.compile(viaje.escena, viaje.cam); })().catch((e) => console.error('Carga 3D', e));
  let pedido = null, cola = Promise.resolve(); const pedirViaje = (id) => { if (!viaje || pedido === id) return cola; pedido = id; return (cola = cola.then(() => (pedido === id ? viaje.preparar(id) : null))); };

  let enViaje = false; const mira = new THREE.Vector3();
  // La cámara mira la rueda un poco desde arriba, para que se vea el círculo entero; los vinos de adelante apoyan justo sobre el cartel.
  function encuadrar() {
    const { visor, tope, alto } = medidasPantalla(), a = vw / vh, elev = (vertical ? 21 : 13) * Math.PI / 180, libre = alto - visor - tope, ancho = vertical ? roc.RAD * 2 - 2.4 : roc.RAD * 2 + 3.6, prueba = new THREE.Vector3(), en = (y, z) => (.5 - prueba.set(0, y, z).project(cam).y * .5) * vh; let D = Math.max(ancho / 2 / (TAN * a), 13);
    const poner = (y) => { cam.position.set(0, y + Math.sin(elev) * D, Math.cos(elev) * D); cam.lookAt(0, cam.position.y, 0); cam.updateMatrixWorld(); mira.set(0, y, 0); }, base = alto - visor - (vertical ? 66 : 20); cam.aspect = a; cam.setViewOffset(vw, vh, 0, vh * Math.tan(elev) / (2 * TAN), vw, vh);
    for (let k = 0; k < 14; k++) { let lo = -6, hi = 9; for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; poner(m); if (en(0, roc.RAD + .5) < base) lo = m; else hi = m; } if (en(roc.alto, roc.RAD) > tope + libre * .10 && en(roc.alto, -roc.RAD) > tope - 6) break; D *= 1.05; }
    cam.userData.base = cam.position.clone(); const f = roc.fondo.material.uniforms; f.r.value = a / (3147 / 1945); const yb = en(-.4, -9.5) / vh, z = vertical ? 1.0 : 1.18, k = 1 / z / Math.max(1, f.r.value); f.z.value = z; f.c.value.set(vertical ? .52 : .5, .22 - (yb - .5) * -k);      // la hilera de vides queda apoyada en el borde de la mesa
  }
  function medir() {
    vw = canvas.clientWidth; vh = canvas.clientHeight; if (!vw || !vh) return; const a = vw / vh; vertical = a < .9;
    // tope de píxeles: en monitores grandes no se dibuja a resolución completa
    dpr = Math.max(.4, Math.min(devicePixelRatio || 1, CHICO ? 1.75 : 2, Math.sqrt(([2.6e6, 1.7e6, 1.2e6, !plano ? 1.1e6 : enViaje ? .45e6 : .9e6][nivel]) / (vw * vh)))); pelicula?.medir(vw, vh); R.setPixelRatio(dpr); R.setSize(vw, vh, false);
    vinedo?.medir(a, vw * dpr, vh * dpr); mancha.medir(vw * dpr, vh * dpr); viaje?.medir(a); if (roc) encuadrar(); sucio = true;
  }
  addEventListener('resize', medir); new ResizeObserver(medir).observe(canvas);

  // ---- mano y mouse
  const punt = { x: 0, y: 0, sx: 0, sy: 0 }; let sel = -1, giro = 0, vgiro = 0, incl = 0, tomado = null, x0 = 0, y0 = 0, movio = 0, listoParaTocar = false, ang = 0, meta = 0, vang = 0, quietud = 0;
  function caja2d(i) { const b = roc?.botellas[i]; if (!b) return null; b.grupo.updateMatrixWorld(); const f = (x, y) => { const q = new THREE.Vector3(x, y, 0).applyMatrix4(b.grupo.matrixWorld).project(cam); return [(q.x * .5 + .5) * vw, (.5 - q.y * .5) * vh]; }, [cx, y1] = f(0, ALTO), [, y2] = f(0, 0), [x2] = f(.44, ALTO * .4); return { x: cx, w: Math.abs(x2 - cx), y1, y2, z: b.grupo.position.z }; }
  function bajo(x, y) { let r = -1, z = -1e9; ids.forEach((_, i) => { const c = caja2d(i); if (c && Math.abs(x - c.x) < c.w * 1.06 && y > c.y1 - 5 && y < c.y2 + 8) { const p = c.z + (i === sel ? 1 : 0); if (p > z) { z = p; r = i; } } }); return r; }
  function sacar(i, avisar = true) { if (i === sel) return; sel = i; giro = 0; vgiro = 0; incl = 0; sucio = true; quietud = 0; clearTimeout(sacar.t); if (i >= 0) { const lento = plano; if (!lento) roc.dorso(i); sacar.t = setTimeout(() => { if (lento && sel === i) { roc.dorso(i, false); sucio = true; } pedirViaje(ids[i]); }, lento ? 750 : 160); } if (avisar) alSobresalir(i < 0 ? null : ids[i]); }
  const soltar = () => sacar(-1), traer = (i) => { meta = roc.alFrente(i, ang); vang = 0; quietud = 0; sucio = true; };
  // las flechas pasan varios vinos de una vez
  function pasar(d) { soltar(); const p = roc.PASO, k = vertical ? 3 : 4; meta = (Math.round(meta / p) - d * k) * p; vang = 0; quietud = 0; sucio = true; }
  function jugable(el) {
    let modo = '', i0 = -1, era = -1, cambio = 0, espera = -2;
    el.addEventListener('pointermove', (e) => { if (!listoParaTocar || tomado !== null || e.pointerType !== 'mouse') return; if (e.target.closest('.visor, button')) return; const i = bajo(e.clientX, e.clientY); quietud = 0; el.style.cursor = i >= 0 ? 'pointer' : 'grab'; if (i === sel) { clearTimeout(cambio); espera = -2; return; } if (sel < 0) { sacar(i); return; } if (i === espera) return; espera = i; clearTimeout(cambio); cambio = setTimeout(() => { espera = -2; if (tomado === null) sacar(i); }, i >= 0 ? 120 : 420); });
    el.addEventListener('pointerover', (e) => { if (e.target.closest('.visor')) { clearTimeout(cambio); espera = -2; } });
    el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && tomado === null) { clearTimeout(cambio); soltar(); } });
    el.addEventListener('pointerdown', (e) => { if (!listoParaTocar || e.button || e.target.closest('.visor, a, button')) return; clearTimeout(cambio); i0 = bajo(e.clientX, e.clientY); era = sel; modo = i0 >= 0 && i0 === sel ? 'botella' : 'plato'; tomado = e.pointerId; x0 = e.clientX; y0 = e.clientY; movio = 0; vgiro = vang = 0; quietud = 0; el.classList.add('girando'); });
    addEventListener('pointermove', (e) => { if (e.pointerId !== tomado) return; const dx = e.clientX - x0, dy = e.clientY - y0; x0 = e.clientX; y0 = e.clientY; movio += Math.abs(dx) + Math.abs(dy); if (modo === 'botella') { vgiro = dx * .0115; giro += vgiro; incl = limitar(incl + dy * .004, -.5, .5); } else { if (movio > 9 && sel >= 0) soltar(); vang = dx * (vertical ? .0062 : .0030); meta += vang; } quietud = 0; sucio = true; }, { passive: true });
    const fin = (e) => { if (e.pointerId !== tomado) return; tomado = null; el.classList.remove('girando'); if (modo === 'plato' && movio > 9) { const p = roc.PASO; meta = Math.round((meta + vang * 9) / p) * p; return; } if (e.type !== 'pointerup' || movio > 9) return;
      if (i0 < 0) { if (e.pointerType !== 'mouse') soltar(); return; } if (i0 === sel && era === sel) { alElegir(ids[sel]); return; } if (roc.adelante(i0, meta) < .62) traer(i0); sacar(i0); }; addEventListener('pointerup', fin); addEventListener('pointercancel', fin);
  }
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { punt.x = e.clientX / innerWidth * 2 - 1; punt.y = e.clientY / innerHeight * 2 - 1; } }, { passive: true });

  // ---- cuadro
  let tiempo = 0, toque = performance.now(); for (const ev of ['scroll', 'pointermove', 'touchmove', 'pointerdown', 'keydown']) addEventListener(ev, () => { toque = performance.now(); }, { passive: true });
  let ys = scrollY, t0 = performance.now(), activo = true, cuadros = 0, prende = 0, VJ = null, f = 0, dibujo = false, ultimo = '';
  const avance = (y) => limitar((y - seccion.offsetTop) / Math.max(1, seccion.offsetHeight - vh));
  function mirar(px, py) { const b = cam.userData.base; if (!b) return; cam.position.set(b.x + px * (vertical ? .15 : .7), b.y - py * .3, b.z); cam.lookAt(px * .12, cam.position.y, 0); cam.updateMatrixWorld(); const u = roc.fondo.material.uniforms; u.c.value.x = (vertical ? .52 : .5) + px * .012 - Math.sin(ang) * .0; }
  // En equipos lentos la mesa y el fondo se dibujan una sola vez; después solo se mueven las botellas.
  const foto = { t: null, clave: '', esc: new THREE.Scene(), cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) }; { const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { t: { value: null }, z: { value: 1 } }, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; uniform float z; void main(){ v = (uv - .5) / z + .5; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'uniform sampler2D t; varying vec2 v; void main(){ gl_FragColor = vec4(texture2D(t, v).rgb, 1.); }' })); q.frustumCulled = false; foto.esc.add(q); foto.q = q; }
  function guardarFoto(s) { if (foto.t?.image.width !== s.x || foto.t?.image.height !== s.y) { foto.t?.dispose(); foto.t = new THREE.FramebufferTexture(s.x, s.y); foto.t.colorSpace = THREE.NoColorSpace; foto.t.minFilter = foto.t.magFilter = THREE.LinearFilter; foto.q.material.uniforms.t.value = foto.t; } R.copyFramebufferToTexture(foto.t); }
  function pintarSalon() {
    if (!plano || prende < 1 || !roc || VJ) { foto.clave = ''; R.render(escena, cam); return; }
    const s = R.getDrawingBufferSize(new THREE.Vector2()), clave = [s.x, s.y, mira.y].join('|');
    if (foto.clave !== clave) { foto.clave = clave; cam.layers.set(0); R.clear(); R.render(escena, cam); guardarFoto(s); }
    else R.render(foto.esc, foto.cam);
    R.clearDepth(); cam.layers.set(2); R.render(escena, cam); cam.layers.enable(0);
  }
  function pintar(dt) {
    const px = punt.sx, py = punt.sy, film = nivel >= 3 && conVina; if (pelicula) pelicula.dibujar(Math.min(f, .785), film ? 1 - suave(tramo(f, .80, .93)) : 0); if (film && f < .79) return false;      // lo que sigue en la película es el paisaje de la otra versión
    let vivo = false; if (roc) { mirar(px, py); const o = { ang: ang + (1 - prende) ** 3 * 2.6, sel, giro, inclina: incl, px, camara: cam, liviana: plano, vertical }; let d = dt; do { const q = Math.min(d, .03); vivo = roc.mover(q, o); d -= q; } while (d > .002); }
    R.clear();
    if (VJ) {
      const s = R.getDrawingBufferSize(new THREE.Vector2()); if (!VJ.foto) { VJ.foto = true; pintarSalon(); guardarFoto(s); foto.clave = ''; R.clear(); }      // la rocola queda congelada mientras se disuelve
      foto.q.material.uniforms.z.value = 1 + suave(tramo(VJ.t, 0, .8)) * .14; viaje.mover(VJ.t, VJ.desde); const dis = tramo(VJ.t, .02, .80); viaje.capa(dis < 1 ? 'resto' : 'todo'); R.render(viaje.escena, viaje.cam);
      if (dis < 1) { mancha.dibujar(R, Math.max(.001, dis), () => R.render(foto.esc, foto.cam)); if (dis > .97) foto.q.material.uniforms.z.value = 1; viaje.capa('botella'); R.clearDepth(); R.render(viaje.escena, viaje.cam); viaje.capa('todo'); } return true;
    }
    if (roc && (f > .78 || !vinedo)) pintarSalon(); if (vinedo && !film && f < 1) vinedo.dibujar(R, f, px, py, tiempo); return vivo;
  }
  // Si el equipo no llega a unos 26 cuadros por segundo, se pasa a un nivel más liviano.
  let suma = 0, cuantos = 0;
  function subirNivel(n) { n = Math.min(3, n); if (n <= nivel) return; nivel = n; if (n === 3) filmar(); else vinedo?.aliviar([1, .65, .42][n]); medir(); }
  function medirRitmo(ms) { if (!dibujo || VJ || nivel >= 3 || nivelFijo !== undefined || document.hidden || ms > 6000) { suma = cuantos = 0; return; } suma += ms; if (++cuantos < 6) return; const m = suma / cuantos; suma = cuantos = 0; if (m > 130) subirNivel(3); else if (m > 38) subirNivel(CHICO ? Math.min(2, nivel + 1) : nivel + 1); }
  function cuadro(t) {
    requestAnimationFrame(cuadro); const real = t - t0, dt = Math.min(.25, real / 1000); t0 = t; medirRitmo(real); if (!activo) return;
    if (VJ) { VJ.t = Math.min(viaje.DURA, VJ.t + Math.min(dt, .12) * VJ.vel); tiempo += dt; dibujo = true; pintar(dt); cuadros++; if (VJ.t >= viaje.DURA) VJ.fin(); return; }
    const y = scrollY, k = quieto ? 1 : 1 - Math.exp(-dt * 8.5); ys += (y - ys) * k; if (Math.abs(y - ys) < .3) ys = y; const p = avance(ys); f = conVina ? tramo(p, .01, FIN_VINA) : 1;
    const mx = quieto || nivel > 1 ? 0 : punt.x, my = quieto || nivel > 1 ? 0 : punt.y; punt.sx += (mx - punt.sx) * (1 - Math.exp(-dt * 4)); punt.sy += (my - punt.sy) * (1 - Math.exp(-dt * 4));
    // la rocola se prende sola cuando el vino termina de abrirse
    const antes = prende; prende = roc && f > .93 ? (quieto ? 1 : Math.min(1, prende + dt / (nivel >= 3 ? .9 : 1.7))) : Math.max(0, prende - dt * 2.5); if (prende !== antes) sucio = true; const toca = prende > .8; if (toca !== listoParaTocar) { listoParaTocar = toca; document.documentElement.classList.toggle('prendida', toca); if (!toca) soltar(); }
    if (tomado === null && sel >= 0 && Math.abs(vgiro) > .0004) { giro += vgiro * dt * 60; vgiro *= Math.exp(-dt * 2.6); sucio = true; }
    // el plato: sigue a las flechas o a la mano; si nadie toca nada, gira muy despacio
    if (roc && prende >= 1) { quietud += dt; if (!quieto && nivel < 2 && sel < 0 && tomado === null && quietud > 2.5) meta -= dt * .055 * Math.min(1, (quietud - 2.5) / 2); const r = meta - ang, mueve = Math.abs(r) > .0012; if (mueve) { ang += quieto ? r : r * (1 - Math.exp(-dt * (tomado !== null ? 18 : 4.6))); sucio = true; } else ang = meta; }
    const clave = y + '|' + ys.toFixed(1) + '|' + punt.sx.toFixed(3) + punt.sy.toFixed(3); if (clave !== ultimo) sucio = true; ultimo = clave;
    if (!quieto && nivel < 3 && f < 1 && t - toque < 6000) { tiempo += dt; sucio = true; }        // brisa del viñedo: sigue un rato después del último gesto
    dibujo = sucio; if (!dibujo) return; sucio = false; if (pintar(dt)) sucio = true; cuadros++;
  }
  await listaRocola;
  // Prueba de velocidad detrás de la presentación: unos cuadros del viñedo y se elige el nivel antes de mostrar nada.
  if (nivel === 3) await Promise.race([filmar(), new Promise((r) => setTimeout(r, 6000))]);
  else if (nivelFijo === undefined && conVina) {
    await Promise.race([roc.cargar, new Promise((r) => setTimeout(r, 5000))]);      // primero las botellas, para no medir la carga
    const gl = R.getContext(), px = new Uint8Array(4), vez = () => { const t = performance.now(); R.clear(); vinedo.dibujar(R, .28, 0, 0, 0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; };
    vez(); vez(); const m = [vez(), vez(), vez()].sort((a, b) => a - b)[1], n = m > (CHICO ? 140 : 62) ? 3 : m > 36 ? 2 : m > 23 ? 1 : 0; if (n) subirNivel(n); if (n === 3) await Promise.race([pelicula.listo, new Promise((r) => setTimeout(r, 6000))]);
  }
  requestAnimationFrame(cuadro);
  return {
    nivel: () => nivel, plano: () => plano, jugable, pasar, resto, get cuadros() { return cuadros; }, medir, cual: () => (sel < 0 ? null : ids[sel]), prendida: () => listoParaTocar, viajando: () => (VJ ? VJ.t : null), girando: () => Math.abs(meta - ang) > .01,
    sacar(id) { const i = id ? ids.indexOf(id) : -1; if (i >= 0) traer(i); sacar(i, false); }, frente: () => ids.filter((_, i) => roc.adelante(i, ang) > .35), adelante: () => ids.reduce((m, _, i) => (roc.adelante(i, meta) > roc.adelante(m, meta) ? i : m), 0),
    activar(x) { if (x !== activo) { activo = x; sucio = true; t0 = performance.now(); } }, repintar() { sucio = true; }, traducir() { roc?.traducir(); if (sel >= 0) roc.dorso(sel); sucio = true; },
    caja2d: (id) => caja2d(ids.indexOf(id)), celda(id) { const c = caja2d(ids.indexOf(id)); return [c.x, c.y1 * .8 + c.y2 * .2]; }, enPantalla: () => (f >= .8 && roc ? roc.visibles() : 0),
    // de la rocola al camión; termina cuando el costado del camión tapa la pantalla. Devuelve false si todavía no se puede.
    async viajar(id, vel = 1) {
      const i = ids.indexOf(id); await Promise.race([resto, new Promise((r) => setTimeout(r, 5000))]); if (!viaje) return false; if (sel !== i) { traer(i); sacar(i, false); await new Promise((r) => setTimeout(r, 650)); } await Promise.race([pedirViaje(id), new Promise((r) => setTimeout(r, 4000))]); if (viaje.listo !== id || !activo) return false;
      const c = caja2d(i); toque = performance.now(); const b = roc.botellas[i]; if (plano) { enViaje = true; medir(); } const b0 = roc.botellas[i].malla.rotation.y - Math.atan2(cam.position.x - roc.botellas[i].grupo.position.x, cam.position.z - roc.botellas[i].grupo.position.z); return new Promise((ok) => { VJ = { t: 0, vel, desde: { x: c.x / vw, y: (c.y1 + c.y2) / 2 / vh, alto: (c.y2 - c.y1) / vh, giro: Math.atan2(Math.sin(b0), Math.cos(b0)) }, fin: () => { activo = false; ok(true); } }; roc.ajeno = i; });
    },
    saltar() { if (VJ) VJ.fin(); },
    volver() { VJ = null; foto.q.material.uniforms.z.value = 1; foto.clave = ''; if (enViaje) { enViaje = false; medir(); } if (roc) roc.ajeno = -1; soltar(); sucio = true; },
    info: () => R.info,
  };
}
