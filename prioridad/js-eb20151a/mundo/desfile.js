// El desfile: los vinos uno por uno, en el orden de prioridad de la bodega, cada línea en su propio mundo.
// Fresco: fruta sobre color pleno · Varietales y Altura: la cordillera en el color de su etiqueta · Single Vineyard: la noche y la llama ·
// Cuesta del Solar: la pared blanca y bordó de la bodega, al sol · Pecado: rojo. Los pasos de un vino al otro están en pasos.js.
import * as THREE from '../vendor/three.module.min.js';
import { crearBotella, ALTO } from './botella.js';
import { crearPaisaje, PALETAS } from './cordillera.js';
import { crearFrutas } from './frutas.js';
import { crearCaja, carasDe, H as CH } from './caja.js';
import { crearMancha } from './mancha.js';
import { PASOS, pasoDe } from './pasos.js';
import { textura, limitar, tramo, suave, mezcla, rebote, CHICO } from './recursos.js';

export const TAN = Math.tan(14 * Math.PI / 180), QUIETA = .44;        // parte de cada parada en que el vino se queda quieto
const FRUTA = { 'quara-fresco-durazno': 'durazno', 'quara-fresco-frutos-rojos': 'frutos', 'quara-fresco-naranja': 'naranja' };
const cubrir = (tex) => new THREE.ShaderMaterial({ uniforms: { t: { value: tex }, r: { value: 1 }, c: { value: new THREE.Vector2(.5, .5) }, z: { value: 1 } }, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, .9999, 1.); }',
  fragmentShader: 'uniform sampler2D t; uniform float r, z; uniform vec2 c; varying vec2 v; void main(){ vec2 q = (v - .5) / z; if (r > 1.) q.y /= r; else q.x *= r; vec2 m = .5 / z * (r > 1. ? vec2(1., 1. / r) : vec2(r, 1.)); q += vec2(clamp(c.x, m.x, 1. - m.x), min(c.y, 1. - m.y)); gl_FragColor = vec4(texture2D(t, q).rgb, 1.); }' });
const pantalla = (mat, orden = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); m.frustumCulled = false; m.renderOrder = orden; return m; };

export async function crearDesfile(R, { paradas, metas, dorso, nombre, vino, logos, chica, quieto }) {
  const cam = new THREE.PerspectiveCamera(28, 1, .1, 140), mancha = crearMancha(), n = paradas.length; let vw = 1, vh = 1, W = 1, H = 1, vertical = false, medio = 3, tope = 62, pie = 96;
  // ---- mundos
  const E1 = new THREE.Scene(), paisaje = await crearPaisaje(chica); E1.add(paisaje.grupo);
  // Cuesta: revoque blanco con zócalo bordó, como la bodega, y la sombra de una parra que se mueve apenas
  const E2 = new THREE.Scene(), [revoque, parra, piedra] = await Promise.all([textura('img/real/muro.webp', { repetir: 'espejo' }), textura('img/real/parra-sombra.webp'), textura('img/real/piedra.webp', { srgb: true, repetir: true })]); revoque.wrapT = THREE.MirroredRepeatWrapping; piedra.wrapT = THREE.RepeatWrapping; piedra.repeat.set(9, 3);
  const muro = new THREE.ShaderMaterial({ uniforms: { tM: { value: revoque }, tS: { value: parra }, r: { value: 1 }, h: { value: .2 }, t: { value: 0 }, x: { value: 0 } }, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, .9999, 1.); }',
    fragmentShader: `uniform sampler2D tM, tS; uniform float r, h, t, x; varying vec2 v; float a(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){ vec2 p = vec2((v.x - .5) * r + x * .012, v.y - h); vec3 m = texture2D(tM, p / vec2(1.5, 1.) + .1).rgb; float an = max(r, 1.02), b = p.y - .085 - (m.r - .9) * .02;
        vec3 z = vec3(.45, .105, .12) * (m / .9) * (.93 + .1 * smoothstep(.0, .08, p.y)); vec3 c = mix(z, m, smoothstep(-.0015, .0015, b)); c *= 1. - .22 * exp(-abs(b - .004) * 190.) * step(0., b); c += vec3(.16, .10, .08) * exp(-abs(b + .004) * 420.);
        vec2 q = vec2((.5 - v.x) * r / (an * 1.04) + .5, 1. - (1. - v.y) / (an * .70)); q += vec2(sin(t * .42) * .007 + sin(t * .97 + q.y * 5.) * .003 * (1. - q.x), cos(t * .35 + q.x * 4.) * .005) + x * .004; float s = q.y < .0 || q.x > 1. ? 1. : texture2D(tS, clamp(q, .002, .998)).r; s = mix(1., s, smoothstep(0., .25, q.y) * smoothstep(1., .72, q.x));
        float sol = smoothstep(1.35, .1, length((v - vec2(.42, .66)) * vec2(min(r, 1.3), 1.))); c *= mix(vec3(.66, .645, .69), vec3(1.06), mix(.45, 1., sol) * s); c *= mix(vec3(1.), vec3(1.075, 1.03, .955), sol * s);
        c *= mix(.74, 1., smoothstep(-.01, .06, p.y)); gl_FragColor = vec4(c + (a(gl_FragCoord.xy) - .5) * .012, 1.); }` }), fm = pantalla(muro, -10); E2.add(fm);
  const tabla = new THREE.Mesh(new THREE.BoxGeometry(60, .5, 22), new THREE.MeshStandardMaterial({ map: piedra, color: '#fff6ea', roughness: .85 })); tabla.position.set(0, -.26, 9.0); E2.add(tabla); for (const L of [new THREE.DirectionalLight('#fff1dc', 2.1), new THREE.HemisphereLight('#f6f4ff', '#b79a82', 1.25)]) { L.position.set(-6, 10, 5); E2.add(L); }
  const E3 = new THREE.Scene(), rojo = new THREE.ShaderMaterial({ uniforms: { r: { value: new THREE.Vector2(1, 1) }, h: { value: .3 }, t: { value: 0 } }, depthTest: false, depthWrite: false, vertexShader: 'void main(){ gl_Position = vec4(position.xy, .9999, 1.); }',
    fragmentShader: `uniform vec2 r; uniform float h, t; float a(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } void main(){ vec2 n = gl_FragCoord.xy / r; float s = r.x / r.y, d = length((n - vec2(.5, h + .34)) * vec2(s, 1.)); vec3 c = mix(vec3(.80, .115, .15), vec3(.40, .02, .055), smoothstep(.05, 1.05, d));
      float p = smoothstep(h + .004, h - .10, n.y); c = mix(c, mix(vec3(.62, .07, .10), vec3(.26, .01, .035), smoothstep(h, 0., n.y)), p); c += vec3(.35, .12, .10) * exp(-pow(d * 2.4, 2.)) * .55; c += (a(gl_FragCoord.xy) - .5) * .014; gl_FragColor = vec4(c, 1.); }` }); E3.add(pantalla(rojo, -10));
  // el logo de la marca, grande, atrás de las botellas (en los otros mundos el nombre lo escribe el paisaje)
  const cartel = async (src, prop, col, esc) => { const im = await new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; }), c = document.createElement('canvas'); c.width = 1400; c.height = Math.round(1400 / prop); const g = c.getContext('2d'); if (im) { g.drawImage(im, 0, 0, c.width, c.height); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1 / prop), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.userData = { prop, esc }; return m; };
  const mundos = { paisaje: E1, mesa: E2, rojo: E3 }, carteles = {}; for (const [m, l] of Object.entries(logos)) { carteles[m] = await cartel(l.src, l.proporcion, l.tinta, l.esc); mundos[m].add(carteles[m]); }

  // ---- botellas, frutas, caja, llama y efectos
  const esc = new THREE.Scene(), sol = new THREE.DirectionalLight('#fff4e6', 2.2); sol.position.set(-3, 6, 7); esc.add(sol, new THREE.HemisphereLight('#fffaf2', '#b98f6d', 1.75));
  const bot = new Map(), pidiendo = new Map(), pedir = (id) => { if (!pidiendo.has(id)) pidiendo.set(id, traer(id).catch((e) => { pidiendo.delete(id); throw e; })); return pidiendo.get(id); }, traer = async (id) => { const b = await crearBotella(id, metas[id], { chica: CHICO || chica }); b.ver(false); for (const t of ['tVidrio', 'tEtiqueta']) R.initTexture(b.u[t].value); b.dorso(dorso(id)); R.initTexture(b.u.tDorso.value); b.conDorso = true; esc.add(b.grupo); bot.set(id, b); return b; };
  const frutas = {}; let caja = null, llama = null, alCargar = () => {};
  const primero = (async () => { await pedir(paradas[0].ids[0]); if (FRUTA[paradas[0].ids[0]]) { const [f, cs, ct] = await Promise.all([crearFrutas(FRUTA[paradas[0].ids[0]]), carasDe(FRUTA[paradas[0].ids[0]]), textura('img/cajas/carton.webp', { srgb: true, repetir: true })]); frutas[paradas[0].ids[0]] = f; esc.add(f.grupo); caja = crearCaja(cs, ct); caja.separa.visible = false; caja.grupo.visible = false; esc.add(caja.grupo); } alCargar(); })();
  const resto = (async () => { await primero; for (const p of paradas) for (const id of p.ids) { await pedir(id); if (FRUTA[id] && !frutas[id]) { frutas[id] = await crearFrutas(FRUTA[id]); frutas[id].grupo.visible = false; esc.add(frutas[id].grupo); } if (p.mundo === 'noche' && !llama) { llama = await (await import('./guanaco.js')).crearGuanaco(R); llama.grupo.visible = false; esc.add(llama.grupo); } alCargar(); } })().catch((e) => console.error('Carga 3D', e));
  const aro = new THREE.Mesh(new THREE.TorusGeometry(1, .035, 10, 90), new THREE.MeshBasicMaterial({ color: '#ffe2a0', transparent: true })), halo = new THREE.Mesh(new THREE.TorusGeometry(1, .13, 10, 90), new THREE.MeshBasicMaterial({ color: '#ffb545', transparent: true, opacity: .30, blending: THREE.AdditiveBlending, depthWrite: false })); for (const m of [aro, halo]) { m.rotation.x = Math.PI / 2; m.visible = false; m.renderOrder = 50; esc.add(m); }
  // el vino que llena la pantalla
  const E5 = new THREE.Scene(), oU = { c: { value: new THREE.Color() }, n: { value: 0 }, t: { value: 0 }, r: { value: 1 } }; E5.add(pantalla(new THREE.ShaderMaterial({ uniforms: oU, transparent: true, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `uniform vec3 c; uniform float n, t, r; varying vec2 v; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    void main(){ float x = v.x * r, f = 4. * n * (1.35 - n); vec3 k = vec3(0.); float a = 0.; for (float i = 0.; i < 3.; i++) { float y = n * 1.34 - .10 + (2. - i) * .045 + (sin(x * (3.1 + i) + t * (2.6 - i * .5) + i * 2.) * .034 + sin(x * (7.3 - i) - t * 3.4 + i) * .013) * min(1., f); float m = smoothstep(.0035, -.0035, v.y - y); vec3 q = c * (i < 1. ? 1.28 : i < 2. ? 1.10 : .94) * (1. - .42 * smoothstep(0., .9, y - v.y)); q += vec3(1., .9, .85) * smoothstep(.007, .0, abs(v.y - y)) * (i > 1. ? .30 : .12); k = mix(k, q, m * (i > 1. ? 1. : .82)); a = max(a, m * (i > 1. ? 1. : .86)); }
      vec2 g = vec2(x * 9., v.y * 9. - t * 1.7), id = floor(g); float b = length(fract(g) - .5 - (vec2(h(id), h(id + 7.)) - .5) * .6), z = .05 + .13 * h(id + 3.); k += step(.62, h(id + 11.)) * smoothstep(.03, 0., abs(b - z)) * .16 * a; gl_FragColor = vec4(k, a); }` }), 0));

  // ---- encuadre: el alto libre entre el menú y los nombres de abajo manda; en grupo, también el ancho
  const sep = (p) => (p.ids.length > 2 ? 1.12 : 1.22), encuadre = (p) => { const libre = Math.max(200, vh - tope - pie), al = p.ids.length > 1 ? 3.35 : 3.3, an = p.ids.length > 1 ? p.ids.length * sep(p) + .25 : 2.0, a = vw / vh; return Math.max(al / 2 / (TAN * libre / vh), an / 2 / (TAN * a)); };
  function medir(w, h, dpr, m) { vw = w; vh = h; W = Math.round(w * dpr); H = Math.round(h * dpr); vertical = w / h < .9; tope = m.tope; pie = m.pie; cam.aspect = w / h; mancha.medir(W, H); paisaje.U.uRes.value.set(W, H); rojo.uniforms.r.value.set(W, H); oU.r.value = w / h; muro.uniforms.r.value = w / h; }
  const ELEV = Math.tan(6.5 * Math.PI / 180); let off = 0;
  function camara(d, px, py) { const libre = vh - tope - pie, sh = vh / 2 - (tope + libre / 2); cam.position.set(px * .4, ALTO * .5 + d * ELEV - py * .16, d); cam.lookAt(px * .06, cam.position.y, 0); off = sh + vh * ELEV / (2 * TAN); cam.setViewOffset(vw, vh, 0, off, vw, vh); medio = TAN * d * cam.aspect; cam.updateMatrixWorld(); }

  const poses = (p) => p.ids.map((id, j) => ({ id, x: (j - (p.ids.length - 1) / 2) * sep(p), y: 0, z: p.ids.length === 3 && j !== 1 ? -.25 : 0, rx: 0, ry: 0, rz: 0, s: 1, v: true, centro: false, corte: null }));
  // qué parte de la sierra ve cada vino: centro, espejo y acercamiento
  const VISTAS = [[.50, 1, 1.06], [.53, -1, 1.12], [.60, 1, 1.32], [.50, 1, 1.02], [.42, -1, 1.30], [.56, 1, 1.18]], vista = (p) => { const i = paradas.indexOf(p), v = VISTAS[i % 6]; return [vertical ? [.40, .62, .70, .36, .57, .44][i % 6] : v[0], v[1], vertical ? Math.min(1.15, v[2]) : v[2]]; };
  const pal = (p) => PALETAS.indexOf(p.paleta), O = new THREE.Object3D(), c0 = new THREE.Vector3(), rgb = new THREE.Color();
  // s: { i, k, q, tiempo, giro, px, py, sale } · i parada, k paso hacia la siguiente, q cuánto entró la primera, sale cuánto se fue la última
  let ult = null;
  function pintar(escala, s, antes) {
    const A = paradas[s.i], B = paradas[Math.min(n - 1, s.i + 1)], k = s.k, t = s.tiempo, dA = encuadre(A), d = k > 0 ? mezcla(dA, encuadre(B), suave(k)) : dA; camara(d, s.px, s.py); ult = s;
    // botellas
    const pa = poses(A), pb = k > 0 ? poses(B) : [], env = { medio, alto: TAN * d * 2, d, vertical, aro: null }, nom = k > 0 ? pasoDe(B.clave, s.i + 1) : null;
    if (s.q < 1 && s.i === 0) { const sube = rebote(tramo(s.q, .42, .74)), baja = suave(tramo(s.q, .74, 1)); pa.forEach((a) => { a.y = caja ? mezcla(.1, 2.35, sube) * (1 - baja) : (1 - sube) * -4; a.ry = (1 - sube) * 7; a.s = mezcla(.62, 1, tramo(s.q, .42, .74)); a.v = s.q > .36; }); }
    if (nom && !quieto) PASOS[nom](k, pa, pb, env); else if (nom) { pa.forEach((a) => { a.v = k < .5; }); pb.forEach((b) => { b.v = k >= .5; }); }
    for (const b of bot.values()) b.ver(false);
    for (const p of [...pa, ...pb]) { const b = bot.get(p.id); if (!b) { if (!pidiendo.has(p.id)) pedir(p.id).then(() => alCargar(), () => {}); continue; } if (!p.v || p.s < .002) continue; b.ver(true); const g = b.grupo; g.rotation.set(p.rx, 0, p.rz + s.inclina); g.scale.setScalar(p.s); g.position.set(p.x, p.y, p.z); if (p.centro) { c0.set(0, ALTO * .5 * p.s, 0).applyEuler(g.rotation); g.position.x -= c0.x; g.position.y += ALTO * .5 * p.s - c0.y; g.position.z -= c0.z; }
      const activo = k < .5 ? pa.includes(p) : pb.includes(p); b.malla.rotation.y = p.ry + Math.atan2(cam.position.x - p.x, d) + (activo && p.id === (s.sel ?? pa[0].id) ? s.giro : 0) + s.px * .14; b.u.uLuz.value = -.75 + s.px * .9 + Math.sin(p.ry * .5) * .3; b.u.uCorte.value = p.corte ? Math.max(.0005, p.corte[0]) : 0; b.u.uLado.value = p.corte ? p.corte[1] : 0;
      const m = (k < .5 ? A : B).mundo; b.u.uBorde.value = m === 'noche' || m === 'rojo' ? .55 : 0; b.u.uBrillo.value = 1; const suelo = p.y > -.05 && Math.abs(p.rz) < .5 && Math.abs(p.rx) < .5 && !p.centro; b.sombra.visible = suelo && p.y < 1.4; b.sombra.position.y = .004 - p.y / p.s; b.sombra.scale.setScalar(1 - Math.min(.7, p.y * .4)); }
    if (env.aro !== null && env.aro > 0 && env.aro < 1) { const b = bot.get(A.ids[0]), r = (metas[A.ids[0]].perfil.find(([h]) => h >= env.aro) ?? [0, .14])[1] * ALTO; for (const m of [aro, halo]) { m.visible = !!b; m.position.set(0, (1 - env.aro) * ALTO, 0); m.scale.setScalar(r + .07 + Math.sin(t * 9) * .008); } } else aro.visible = halo.visible = false;
    // la caja real de la que sale el primer Fresco
    if (caja) { const a = s.q, ve = s.i === 0 && a > 0 && a < 1; caja.grupo.visible = ve; if (ve) { const cae = tramo(a, 0, .22), va = suave(tramo(a, .70, .96)); caja.grupo.scale.setScalar(.66); caja.grupo.rotation.y = -.42 + a * .5; caja.grupo.position.set(-va * (medio + 3), (1 - rebote(cae)) * 6, 0); caja.cerrar(1 - suave(tramo(a, .20, .40))); caja.sombra.visible = va < .02; } }
    // frutas: revientan al entrar, giran alrededor y salen disparadas con el remolino
    for (const [id, f] of Object.entries(frutas)) { const enA = A.ids[0] === id, enB = k > 0 && B.ids[0] === id; let a = 0, e = 1, g = s.giro * .3 + t * .05; if (enA) { a = s.i === 0 ? tramo(s.q, .46, 1) : 1; e = 1 + suave(k) * 3.4; g += k * 7; } else if (enB) { a = tramo(k, .5, 1); g += (1 - k) * 6; } const vis = a > .004 && e < 4.2; f.grupo.visible = vis; if (vis) f.mover(a, g, quieto ? 0 : t, { x: 0, y: 1.2 }, { x: 0, y: ALTO * .55, z: 0 }, (vertical ? .98 : 1.04) * e, medio, vertical, s.px); }
    // la llama del Single Vineyard: llega caminando y se queda junto a la botella
    if (llama) { const enA = A.mundo === 'noche', enB = k > 0 && B.mundo === 'noche'; llama.grupo.visible = enA || enB; if (enA || enB) { const h = vertical ? 1.55 : 2.35, w = enB ? tramo(k, .30, 1) : 1, fuera = enA ? k : 0, e = 1 - (1 - w) ** 1.6, fin = vertical ? -medio * .52 : -1.75, x = mezcla(-medio - h, fin, e) - fuera * (medio + h), an = w < 1 ? 1 - w ** 5 : tramo(fuera, 0, .1); llama.grupo.scale.setScalar(h); llama.grupo.position.set(x, h * .53 + .02, -.9); llama.grupo.rotation.y = fuera > 0 ? Math.PI - .15 : mezcla(.12, .40, 1 - an) + s.px * .3; llama.mover(x / (h * .30), an, quieto ? 0 : t, (1 - an) * suave(w)); } }

    // fondos
    const wa = A.mundo === 'noche' ? 'paisaje' : A.mundo, wb = B.mundo === 'noche' ? 'paisaje' : B.mundo, esP = (w) => w === 'paisaje' || w === 'color', E = (w) => (esP(w) ? E1 : mundos[w]), ambos = k > 0 && esP(wa) && esP(wb);
    const yp = (y, z) => .5 + new THREE.Vector3(0, y, z).project(cam).y * .5, lineaMesa = yp(-.02, -2.0); muro.uniforms.h.value = lineaMesa; muro.uniforms.t.value = quieto ? 0 : t; muro.uniforms.x.value = s.px; rojo.uniforms.h.value = yp(0, -2.6);
    // Pecado: su nombre detrás de las botellas. Cuesta: el logo entero, pintado en la pared, a la izquierda (o arriba si no hay lugar)
    for (const [m, c] of Object.entries(carteles)) { const f = (d + 2.2) / d, hueco = medio - 1.95, lado = m === 'mesa' && !vertical && hueco > 1.3, an = lado ? Math.min(hueco * .86, 3) : Math.min(medio * 2 * (vertical ? (m === 'mesa' ? .56 : .92) : .80), c.userData.esc, vertical ? Math.max(.9, ((vh - tope - pie) * TAN * d / vh - ALTO * .5 - .14) * c.userData.prop) : 99);      // en vertical, lo que entre entre el menú y las botellas c.scale.setScalar(an * f);
      c.position.set((lado ? -(1.95 + hueco * .48) * f : 0) + (k > 0 ? (m === wb && m !== wa ? 1 - k : m === wa && wb !== wa ? -k : 0) : 0) * medio * 1.2, vertical ? ALTO + an / c.userData.prop * .5 + .10 : ALTO * (m === 'mesa' ? .60 : .72), -2.2); }
    const ponerPaisaje = (p, q, m) => { const a = pal(p), b = pal(q), color = (x) => (x.mundo === 'color' ? 0 : 1); paisaje.color(a, b, m); const cp = color(p), cq = color(q); paisaje.desplegar(cp === cq ? cp : mezcla(cp, cq, tramo(m, .15, 1))); paisaje.acomodar(vw / vh); paisaje.mover(vista(p), vista(q), p === q ? 0 : m, vertical ? .12 : .05, s.px, s.py, t);
      const na = p.nombre, nb = q.nombre, asp = vw / vh, an = vertical ? asp * .94 : Math.min(asp * .74, 1.32), al = s.i === 0 ? tramo(s.q, .5, .9) : 1; paisaje.nombres(na, nb === na ? null : nb, p === q ? 0 : m, al, { y: vertical ? 1 - (tope + 14) / vh - an * .125 : .80, ancho: an, sep: asp * .95 }); };
    const dibujar = (w, p, q, m) => { if (esP(w)) { ponerPaisaje(p, q, m); paisaje.preparar(R, escala, W, H); } R.render(E(w), cam); };
    if (ambos) dibujar('paisaje', A, B, nom === 'ola' ? suave(tramo(k, .40, .60)) : suave(k)); else if (k <= 0) dibujar(wa, A, A, 0); else { dibujar(wb, B, B, 0); const dis = tramo(k, .10, .82); if (dis < 1) mancha.dibujar(R, Math.max(.001, dis), () => dibujar(wa, A, A, 0)); }
    antes?.(); R.clearDepth(); R.render(esc, cam);
    if (nom === 'ola' && !quieto) { rgb.set(vino(B.ids[0])).convertLinearToSRGB(); oU.c.value.copy(rgb); oU.n.value = k < .5 ? suave(tramo(k, .06, .5)) : suave(1 - tramo(k, .54, .98)); oU.t.value = t * .5 + k * 5; if (oU.n.value > .004) R.render(E5, cam); }
  }
  const punto = new THREE.Vector3(), a2d = (id) => { const b = bot.get(id); if (!b || !b.grupo.visible) return null; b.grupo.updateMatrixWorld(); const f = (x, y) => { punto.set(x, y, 0).applyMatrix4(b.grupo.matrixWorld).project(cam); return [(punto.x * .5 + .5) * vw, (.5 - punto.y * .5) * vh]; }, [x, y1] = f(0, ALTO), [, y2] = f(0, 0), [x2] = f(.44, ALTO * .4); return { x, w: Math.abs(x2 - x), y1, y2, z: b.grupo.position.z }; };
  return {
    cam, esc, bot, primero, resto, pintar, medir, a2d, pedir, get off() { return off; }, set alCargar(f) { alCargar = f; }, dorso(id) { const b = bot.get(id); if (b && !b.conDorso) { b.conDorso = true; b.dorso(dorso(id)); } }, traducir() { for (const [id, b] of bot) b.dorso(dorso(id)); },
    visibles: () => [...bot.values()].filter((b) => b.grupo.visible).map((b) => b.id), todas: () => bot.size, base: () => ult,
  };
}
