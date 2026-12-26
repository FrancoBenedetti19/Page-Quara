// El viaje: la botella entra en su caja, la caja en el pallet, el pallet en el camión y el camión sale a la ruta.
// El camión y el viñedo son fotos reales; las cajas llevan el diseño de las cajas de la bodega. Al final la cámara se pega
// al costado del camión, que tapa la pantalla: detrás está la presentación del vino.
import * as THREE from '../vendor/three.module.min.js';
import { ALTO, crearBotella } from './botella.js';
import { crearCaja, crearPallet, carasDe, H as CH } from './caja.js';
import { cubrir } from './rueda.js';
import { textura, limitar, tramo, suave, mezcla, CHICO } from './recursos.js';

const imagen = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
const V = (x, y, z) => new THREE.Vector3(x, y, z), sale = (x) => 1 - (1 - x) ** 3, entra = (x) => x * x * x;
export const DURA = 7.25;
// la foto del camión mide 1720 × 820; estas son las medidas en píxeles sobre ella
const u = .0375, PISO = -.56, SUELO = PISO - (785 - 600) * u, CULATA = 76, px = (x) => (x - CULATA) * u, py = (y) => SUELO + (785 - y) * u, ZC = 6.2, PANO = [122, 92, 1212, 556];

export async function crearViaje(R, { metas, datos, sombras, liviano }) {
  const escena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, .5, 900), [cem, tablas, tierra, lejos, ruta, tc, rt, rd, vda] = await Promise.all([textura('img/rocola/cemento.webp', { srgb: true, repetir: true }), textura('img/real/tablas.webp', { srgb: true, repetir: true }), textura('img/vinedo/tierra.webp', { srgb: true, repetir: true }), textura(`img/real/vina-lejos${CHICO || liviano ? '-m' : ''}.webp`), textura(`img/real/vina${liviano ? '-m' : ''}.webp`), textura(`img/real/camion${CHICO || liviano ? '-m' : ''}.webp`, { srgb: true }), textura('img/real/rueda-t.webp', { srgb: true }), textura('img/real/rueda-d.webp', { srgb: true }), imagen('img/logos/vinas-de-altura.webp')]);
  for (const t of [cem, tablas, tierra]) t.wrapT = THREE.RepeatWrapping;
  const fondo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), cubrir(lejos)); fondo.frustumCulled = false; fondo.renderOrder = -20; escena.add(fondo);
  const sol = new THREE.DirectionalLight('#fff3e2', 2.5); sol.position.set(-16, 34, 26); const dest = new THREE.Object3D(); escena.add(sol, dest, new THREE.HemisphereLight('#eef2fb', '#8d7058', 1.75)); sol.target = dest;
  if (sombras) { sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.radius = 5; sol.shadow.bias = -.0006; sol.shadow.normalBias = .04; Object.assign(sol.shadow.camera, { left: -18, right: 18, top: 24, bottom: -10, near: 1, far: 110 }); }
  // ---- plataforma de carga y tierra
  const muelle = new THREE.Group(); escena.add(muelle); const la = 90, pr = 26, rep = (t, a, b, r = 0) => { const c = t.clone(); c.repeat.set(a, b); c.rotation = r; c.needsUpdate = true; return c; }, mat = (map, color, o = {}) => new THREE.MeshStandardMaterial({ map, color, roughness: .92, ...o });
  const arriba = mat(rep(tablas, 9, 2.6), '#cbb39a'), frente = mat(rep(cem, 9, .75), '#b9aa99'); const losa = new THREE.Mesh(new THREE.BoxGeometry(la, PISO - SUELO, pr), [frente, frente, arriba, frente, frente, frente]); losa.position.set(-la / 2, (PISO + SUELO) / 2, 0); losa.receiveShadow = sombras; muelle.add(losa);
  for (const x of [-1.6, -7.2]) { const g = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.6, .9), new THREE.MeshStandardMaterial({ color: '#1c1b1b', roughness: .8 })); g.position.set(x, PISO - 1.9, pr / 2 + .4); muelle.add(g); }
  const canto = new THREE.Mesh(new THREE.BoxGeometry(la, .34, .5), new THREE.MeshStandardMaterial({ color: '#6b6a68', roughness: .5, metalness: .4 })); canto.position.set(-la / 2, PISO - .15, pr / 2); muelle.add(canto);
  const uS = { t: { value: tierra }, d: { value: 0 }, b: { value: 0 } }, suelo = new THREE.Mesh(new THREE.PlaneGeometry(1400, 420), new THREE.ShaderMaterial({ uniforms: uS, transparent: true, depthWrite: false, vertexShader: 'varying vec3 w; void main(){ vec4 q = modelMatrix * vec4(position, 1.); w = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }',
    fragmentShader: `uniform sampler2D t; uniform float d, b; varying vec3 w; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float r(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      void main(){ vec2 q = vec2(w.x, w.z); vec3 c = vec3(0.); float n = b > .02 ? 7. : 1.; for (float i = 0.; i < 7.; i++) { if (i >= n) break; vec2 p = q + vec2((i - 3.) * b * (n > 1. ? 1. : 0.), 0.); c += texture2D(t, p / 11.).rgb * .62 + texture2D(t, p / 37. + .3).rgb * .38; } c /= n; c = pow(c, vec3(1. / 2.2)); c *= vec3(1.06, .99, .92) * (.94 + .12 * r(q * vec2(.045, .05)) + .10 * (r(q * vec2(.9, 1.1)) - .5));
        float hu = exp(-pow((w.z - 5.4) / 1.1, 2.)) + exp(-pow((w.z + 5.) / 1.1, 2.)); c *= 1. - .10 * hu; float bo = -46. + r(vec2(q.x * .05, 3.)) * 9.; gl_FragColor = vec4(c, smoothstep(bo, bo + 26., w.z)); }` })); suelo.rotation.x = -Math.PI / 2; suelo.position.set(0, SUELO, 163); suelo.renderOrder = -8; escena.add(suelo);

  // ---- camión: la foto en un plano, con las ruedas aparte para que giren
  const camion = new THREE.Group(); escena.add(camion); const cuerpo = new THREE.Group(); camion.add(cuerpo); const plano = (w, h, m, x, y, z, a = cuerpo) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); q.position.set(x, y, z); a.add(q); return q; };
  const foto = new THREE.MeshBasicMaterial({ map: tc, transparent: true, alphaTest: .02 }); plano(1720 * u, 820 * u, foto, px(860), py(410), ZC).renderOrder = 30;
  const [a0, b0, a1, b1] = PANO, rot = document.createElement('canvas'); rot.width = 2180; rot.height = 928; const tr = new THREE.CanvasTexture(rot); tr.colorSpace = THREE.SRGBColorSpace; tr.anisotropy = 8; plano((a1 - a0) * u, (b1 - b0) * u, new THREE.MeshBasicMaterial({ map: tr, transparent: true, depthWrite: false }), px((a0 + a1) / 2), py((b0 + b1) / 2), ZC + .02).renderOrder = 31;
  const ruedas = [[rt, 538.5, 698, 82], [rd, 1418.2, 697.3, 81]].map(([t, x, y, r]) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r * u, 48), new THREE.MeshBasicMaterial({ map: t, transparent: true })); m.position.set(px(x), py(y), ZC + .03); m.renderOrder = 32; camion.add(m); return m; });
  const mancha = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d'); for (let i = 0; i < 40; i++) { const k = i / 40; g.fillStyle = 'rgba(24,12,6,.062)'; g.beginPath(); g.roundRect(6 + k * 46, 4 + k * 44, 500 - k * 92, 120 - k * 88, 30); g.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }); })();
  const echada = (w, d, x, z, o) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mancha); q.rotation.x = -Math.PI / 2; q.position.set(px(x), SUELO + .05, z); q.renderOrder = o; camion.add(q); }; echada(70, 21, 890, .5, 5); echada(62, 11, 860, 1.5, 6); for (const x of [538.5, 1418.2]) echada(9.5, 4.6, x, ZC - .6, 7);
  const tp = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 27 * Math.sqrt(i / 26), x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r, s = 13 + (i * 7) % 20, q = g.createRadialGradient(x, y, 0, x, y, s); q.addColorStop(0, 'rgba(255,255,255,.12)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); } return new THREE.CanvasTexture(c); })();
  const polvo = Array.from({ length: CHICO ? 26 : 44 }, (_, i) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tp, color: '#c9ab8b', transparent: true, depthWrite: false, depthTest: false, rotation: i })); m.renderOrder = 36; m.userData = { f: i / (CHICO ? 26 : 44), z: ZC + (i % 3) * .3, s: .7 + (i * 13 % 7) / 8, x: i % 3 ? 537 : 1417 }; escena.add(m); return m; });
  function rotular(iMarca, prop, color) { const c = rot.getContext('2d'), W = rot.width, H = rot.height; c.clearRect(0, 0, W, H); const tinta = (im, x, y, w, h, col, a) => { if (!im) return; const q = document.createElement('canvas'); q.width = Math.ceil(w); q.height = Math.ceil(h); const z = q.getContext('2d'); z.drawImage(im, 0, 0, w, h); z.globalCompositeOperation = 'source-in'; z.fillStyle = col; z.fillRect(0, 0, w, h); c.globalAlpha = a; c.drawImage(q, x, y); c.globalAlpha = 1; }; const h = H * .80, w = h * 1165 / 868; tinta(vda, W * .285 - w / 2, H * .10, w, h, '#4a1c24', .94); const wm = Math.min(W * .30, H * .34 * prop), hm = wm / prop; tinta(iMarca, W * .765 - wm / 2, H * .60 - hm / 2, wm, hm, color, .94); tr.needsUpdate = true; }

  // ---- caja y pallet: se visten con el vino elegido
  const pre = new Map(), caras = (id) => { if (!pre.has(id)) pre.set(id, carasDe(datos(id).arte)); return pre.get(id); }, carton = await textura('img/cajas/carton.webp', { srgb: true, repetir: true });
  let caja = null, pallets = new Map(), pal = null, bots = [], prota = null, id_ = null; const carga = new THREE.Group(); escena.add(carga); const cache = new Map();
  async function preparar(id) {
    const d = datos(id), [cs, b, im] = await Promise.all([caras(id), cache.get(id) ?? crearBotella(id, metas[id]), imagen(d.logo)]); cache.set(id, b); if (!caja) { caja = crearCaja(cs, carton, d.noche); carga.add(caja.grupo); caja.grupo.traverse((m) => { if (m.isMesh && m !== caja.sombra) { m.castShadow = m.receiveShadow = sombras; } }); } else caja.vestir(cs, d.noche);
    const k = d.porPiso + 'x' + d.pisos; if (pal) pal.grupo.visible = false; pal = pallets.get(k); if (!pal) { pal = crearPallet(caja.mats, d.porPiso, d.pisos, tablas); pallets.set(k, pal); carga.add(pal.grupo); pal.grupo.traverse((m) => { if (m.isMesh && m !== pal.sombra) m.castShadow = m.receiveShadow = sombras; }); }
    for (const m of bots) carga.remove(m); bots = Array.from({ length: 6 }, (_, i) => { const m = new THREE.Mesh(b.malla.geometry, b.malla.material); m.userData = { x: (i % 3 - 1) * .8, z: (i < 3 ? -1 : 1) * .41 }; carga.add(m); return m; }); prota = bots[4]; prota.layers.set(1); b.u.uBrillo.value = 1; b.u.uBorde.value = 0; for (const t of cs) R.initTexture(t); rotular(im, d.proporcion, d.color); id_ = id; return true;
  }

  let vertical = false, asp = 1; const O = V(0, 0, 0), M = V(0, 0, 0);
  function medir(a) { asp = a; vertical = a < .9; cam.aspect = a; cam.updateProjectionMatrix(); fondo.material.uniforms.r.value = a / (3147 / 1945); }
  const camino = (P, t) => { let i = 0; while (i < P.length - 2 && t > P[i + 1][0]) i++; const [a, b] = [P[i], P[i + 1]], k = suave(tramo(t, a[0], b[0])); cam.position.lerpVectors(a[1], b[1], k); O.lerpVectors(a[2], b[2], k); cam.lookAt(O); cam.updateMatrixWorld(); };
  // t: segundos · desde: dónde estaba la botella en la pantalla { x, y, alto, giro } en fracciones del alto y ancho
  function mover(t, desde) {
    const az = pal.ancla.z, ax = pal.ancla.x, ancho = pal.ancho, xb = ancho / 2 + 1.6, parte = tramo(t, 5.0, DURA), av = parte < .45 ? entra(parte / .45) * 26 : 26 + (parte - .45) / .55 * 92, dx = xb + av, qx = dx + px(985), qy = py(200);
    const K = vertical ? [[0, V(ax - 1.2, 5.2, az + 19), V(ax, 3.3, az)], [2.1, V(ax - 2.2, 6.4, az + 20), V(ax, 2.6, az)], [3.3, V(-9, 12, 70), V(1, 7, 0)], [4.0, V(3, 9, 92), V(6, 6, 0)], [4.9, V(xb + 29, 9, 282), V(xb + 29.5, 4.6, 0)], [6.0, V(dx + 29, 8, 272), V(dx + 30, 4.4, 0)], [6.95, V(qx, qy, ZC + 17), V(qx, qy, ZC)], [DURA, V(qx, qy, ZC + 11), V(qx, qy, ZC)]]
      : [[0, V(ax - 1.8, 4.9, az + 12.6), V(ax, 3.0, az)], [2.1, V(ax - 3.0, 6.0, az + 13.6), V(ax, 2.2, az)], [3.3, V(-8, 11, 52), V(4, 6.4, 0)], [4.0, V(6, 8, 74), V(13, 5.4, 0)], [4.9, V(xb + 29, 5.5, 94), V(xb + 30, 4.6, 0)], [6.0, V(dx + 29, 5, 88), V(dx + 31, 4.4, 0)], [6.95, V(qx, qy, ZC + 18), V(qx, qy, ZC)], [DURA, V(qx, qy, ZC + 12), V(qx, qy, ZC)]];
    camino(K, t); const f = fondo.material.uniforms, camina = tramo(t, 3.3, 4.6); f.t.value = t > 3.9 ? ruta : lejos; f.z.value = mezcla(1.5, 1.12, suave(tramo(t, 1.8, 3.9))) + (t > 3.9 ? 0 : 0); { const e1 = M.set(cam.position.x, PISO, -13).project(cam).y, e2 = M.set(cam.position.x, SUELO, -26).project(cam).y, yb = .5 - mezcla(e1, e2, suave(tramo(t, 2.4, 3.8))) * .5; f.c.value.set(.47 + camina * .04 + av * .0012, mezcla(.20, .17, camina) + (yb - .5) / f.z.value / Math.max(1, f.r.value)); }      // las vides asoman justo detrás de la plataforma o del camino
    f.luz.value = 1;
    // la botella llega desde donde la dejó la rocola y baja a su lugar; las otras cinco la siguen
    const b = prota, q = sale(tramo(t, 0, .85)), baja = suave(tramo(t, .82, 1.30)), d3 = M.set(ax + b.userData.x, CH + 1.0, az + b.userData.z);
    if (t < .83) { const d = ALTO / (2 * Math.tan(14 * Math.PI / 180) * desde.alto), e = Math.tan(14 * Math.PI / 180) * d, ini = V((desde.x * 2 - 1) * e * asp, (1 - desde.y * 2) * e, -d).applyMatrix4(cam.matrixWorld); ini.y -= ALTO * .5; b.position.lerpVectors(ini, d3, suave(tramo(t, .12, .82))); b.position.y += Math.sin(tramo(t, .12, .82) * Math.PI) * .4; b.rotation.y = desde.giro * (1 - q); } else { b.position.set(d3.x, mezcla(d3.y, .06, baja), d3.z); b.rotation.y = 0; }
    b.visible = t < 2.4; bots.forEach((m, i) => { if (m === b) return; const n = i > 4 ? i - 1 : i, r = tramo(t, .62 + n * .13, 1.25 + n * .13), c = 1 - (1 - r) ** 2.4; m.visible = r > 0 && t < 2.4; m.position.set(ax + m.userData.x, .06 + (1 - c) * 6.5, az + m.userData.z); m.rotation.y = (1 - c) * .9; });
    const cruza = suave(tramo(t, 3.75, 4.75)), sx = cruza * (ancho + 9); carga.position.set(sx, 0, 0); carga.visible = cruza < .995; caja.grupo.position.set(ax, .025, az); caja.cerrar(suave(tramo(t, 1.70, 2.2))); caja.sombra.visible = t < 2.4 && !sombras; caja.separa.visible = t < 2.3;
    pal.grupo.visible = true; pal.armar(tramo(t, 2.25, 3.55)); pal.sombra.position.y = PISO + .03; camion.position.x = dx; camion.visible = t > 2.0; cuerpo.position.y = parte > 0 && parte < 1 ? Math.sin(t * 15) * .05 + Math.sin(t * 6.1) * .06 : 0; cuerpo.rotation.z = -Math.sin(limitar(tramo(t, 5.0, 5.9)) * Math.PI) * -.006; for (const r of ruedas) r.rotation.z = -av / 3; muelle.position.x = xb - .4;
    uS.b.value = parte > .4 ? .35 * tramo(parte, .4, .6) : 0; if (sombras) { dest.position.set(sx * .8 + ax * (t < 2.2 ? 1 : 0), 4, 0); sol.position.set(dest.position.x - 14, 38, 24); }
    const nace = suave(tramo(t, 5.15, 5.8)); polvo.forEach((m) => { const { f: g, z, s, x } = m.userData, k = (t * .8 + g) % 1; m.visible = nace > 0 && parte < .9; m.position.set(dx + px(x) - 2 - k * 20 - (g * 7 % 3), SUELO + .5 + k * 4.6 * s, z); m.scale.setScalar((3 + k * 13) * s); m.material.opacity = nace * .75 * (1 - k) * Math.min(1, k * 6); });
  }
  return {
    escena, cam, preparar, mover, medir, get listo() { return id_; }, get prota() { return prota; },
    // la botella protagonista vive en su propia capa: mientras la rocola se disuelve se dibuja encima de todo
    capa(q) { if (q === 'todo') cam.layers.enableAll(); else cam.layers.set(q === 'botella' ? 1 : 0); },
  };
}
