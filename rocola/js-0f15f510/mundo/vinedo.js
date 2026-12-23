// Viñedo 3D: hileras con hojas, troncos, postes y racimos. La cordillera y el cielo son los de la foto real.
// La cámara camina entre las hileras, se acerca a un racimo y entra en una uva; de ahí sale el paisaje de la etiqueta.
import * as THREE from '../vendor/three.module.min.js';
import { crearMancha } from './mancha.js';
import { textura, CHICO, mezcla, tramo, suave } from './recursos.js';

const SOL = new THREE.Vector3(-.42, .50, -.76).normalize();
let semilla = 7; const azar = () => { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647; }, entre = (a, b) => a + (b - a) * azar();
const RACIMO = new THREE.Vector3(.80, 1.02, -7.6);

const luz = /* glsl */`
  uniform vec3 uSol; uniform float uT, uViento;
  const vec3 CIELO = vec3(.62, .70, .80), SUELO = vec3(.52, .36, .24), SOLC = vec3(1.42, 1.16, .80), BRUMA = vec3(.86, .80, .73);
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float ruido(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
  float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float ruido3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(h3(i), h3(i+vec3(1,0,0)), f.x), mix(h3(i+vec3(0,1,0)), h3(i+vec3(1,1,0)), f.x), f.y), mix(mix(h3(i+vec3(0,0,1)), h3(i+vec3(1,0,1)), f.x), mix(h3(i+vec3(0,1,1)), h3(i+vec3(1,1,1)), f.x), f.y), f.z); }
  vec3 bruma(vec3 c, float d, vec3 dir){ float f = 1. - exp(-pow(d / 34., 1.5)); float s = pow(max(dot(dir, uSol), 0.), 6.); return mix(c, BRUMA + vec3(.16, .09, 0.) * s, f); }
  vec3 final(vec3 c){ c = c / (1. + c * .18) * 1.12; return pow(max(c, 0.), vec3(.95)); }`;
const inst = /* glsl */`
  #ifdef USE_INSTANCING
    mat4 M = modelMatrix * instanceMatrix;
  #else
    mat4 M = modelMatrix;
  #endif
`;

export async function crearVinedo() {
  const [hojas, tierra, corteza, madera, cord] = await Promise.all([textura('img/vinedo/hojas.webp'), textura('img/vinedo/tierra.webp'), textura('img/vinedo/corteza.webp'), textura('img/vinedo/madera.webp'), textura('img/vinedo/cordillera.webp', { repetir: 'espejo' })]);
  for (const t of [tierra, corteza, madera]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const escena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, .004, 140), G = { uSol: { value: SOL }, uT: { value: 0 }, uViento: { value: 1 } };
  const mat = (v, f, u = {}, o = {}) => new THREE.ShaderMaterial({ vertexShader: luz + v, fragmentShader: luz + f, uniforms: { ...G, ...u }, ...o });
  const q = CHICO ? .55 : 1;

  // ---- fondo: cordillera y cielo de la foto
  const cielo = new THREE.Mesh(new THREE.PlaneGeometry(190, 70), mat('varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    `uniform sampler2D t; varying vec2 vUv; void main(){ float y = vUv.y * 70. / 26.; vec3 c = texture2D(t, vec2(vUv.x * 1.65 - .22, min(y, .985))).rgb; c = mix(c, vec3(dot(c, vec3(.33))), .12) * vec3(1.10, 1.02, .93);
      c = mix(BRUMA, c, smoothstep(.02, .42, y) * .92 + .03); float s = 1. - smoothstep(0., .42, length((vec2(vUv.x, y) - vec2(.37, .62)) * vec2(2.6, 1.))); c += vec3(.30, .20, .08) * s * s; c = mix(c, vec3(1.02, .95, .88), smoothstep(.62, .98, y)); gl_FragColor = vec4(final(c), 1.); }`, { t: { value: cord } }));
  cielo.position.set(0, 34.4, -72); escena.add(cielo);

  // ---- suelo
  const gs = new THREE.PlaneGeometry(60, 90, 90, 130); gs.rotateX(-Math.PI / 2); const ps = gs.attributes.position;
  for (let i = 0; i < ps.count; i++) { const x = ps.getX(i), z = ps.getZ(i), f = Math.abs(((x + 1.2) / 2.4) % 1 + 1) % 1, b = Math.min(f, 1 - f); ps.setY(i, .10 * Math.exp(-((b / .13) ** 2)) + Math.sin(z * 1.7 + x * 2) * .012 + Math.sin(z * 5.1 - x * 3) * .007); } gs.computeVertexNormals();
  const suelo = new THREE.Mesh(gs, mat('varying vec3 vW, vN; void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; vN = normal; gl_Position = projectionMatrix * viewMatrix * w; }',
    `uniform sampler2D t; varying vec3 vW, vN; void main(){ vec3 a = texture2D(t, vW.xz * .62).rgb, b = texture2D(t, vW.zx * .17 + .3).rgb; vec3 c = a * mix(.62, 1.35, b.r * 1.35); c = pow(c, vec3(1.12)) * vec3(1.02, .94, .86);
      float r = abs(fract((vW.x + 1.2) / 2.4 + .5) - .5) * 2.4;                       // distancia a la hilera
      float s = smoothstep(.95, .15, r + (ruido(vW.xz * 2.4) - .5) * .5);             // sombra de la viña, con luz que se cuela
      float m = smoothstep(.45, .75, ruido(vW.xz * vec2(5., 7.)) * .6 + ruido(vW.xz * 14.) * .4); float L = mix(1., .30 + .55 * m, s);
      float seco = smoothstep(.62, .85, ruido(vW.xz * vec2(3., 1.2) + 4.)); c = mix(c, vec3(.70, .58, .36) * (.7 + .5 * a.r), seco * .35);
      vec3 n = normalize(vN + vec3((texture2D(t, vW.xz * .62 + vec2(.004, 0.)).r - a.r), 0., (texture2D(t, vW.xz * .62 + vec2(0., .004)).r - a.r)) * 3.5);
      c *= CIELO * .42 + SOLC * L * (.35 + .75 * max(dot(n, uSol), 0.)); vec3 v = vW - cameraPosition; float d = length(v); gl_FragColor = vec4(final(bruma(c, d, v / d)), 1.); }`, { t: { value: tierra } }));
  suelo.position.z = -34; escena.add(suelo);

  // ---- hojas (una sola malla instanciada)
  const filas = [[-1.2, 1], [1.2, 1], [-3.6, .5], [3.6, .5], [-6, .3], [6, .3], [-8.4, .22], [8.4, .22]], datos = [];
  const bulto = (z, y, s) => .55 + .45 * Math.sin(z * 2.1 + s * 9) * Math.sin(z * .83 + y * 3 + s) + .25 * Math.sin(z * 5.3 + y * 6);
  const poner = (x0, z, tam, lib = false) => {
    const lado = azar() < .5 ? -1 : 1, y = .80 + 1.22 * Math.pow(azar(), .85), prof = Math.pow(azar(), .45), an = (.15 + .23 * Math.sin((y - .72) / 1.35 * Math.PI)) * (.75 + .5 * bulto(z, y, x0));
    const p = new THREE.Vector3(x0 + lado * an * prof + entre(-.03, .03), y + (azar() < .06 ? entre(.02, .12) : 0), z);
    if (!lib && p.distanceTo(RACIMO) < .30 && p.x < RACIMO.x + .16 && p.y < RACIMO.y + .09) return;   // deja ver el racimo
    datos.push({ p, n: new THREE.Vector3(lado * entre(.5, 1.2), entre(.05, 1.15), entre(-.75, .75)).normalize(), d: new THREE.Vector3(lado * entre(0, .6), entre(-1.2, -.3), entre(-.8, .8)), s: tam * entre(.7, 1.25), ao: mezcla(.22, 1, prof) * mezcla(.62, 1, (y - .8) / 1.2), c: azar() });
  };
  for (const [x, k] of filas) {
    const cerca = k === 1; for (let i = 0; i < (cerca ? 5600 : 1500 * k * 2) * q; i++) poner(x, entre(-14, 1.0), cerca ? .150 : .20);
    for (let i = 0; i < (cerca ? 1900 : 1700 * k) * q; i++) poner(x, entre(-46, -14), cerca ? .27 : .34);
  }
  for (let i = 0; i < 46; i++) { const a = azar() * 6.28, r = entre(.05, .20); datos.push({ p: new THREE.Vector3(RACIMO.x + .06 + Math.abs(Math.cos(a)) * r * (azar() < .8 ? 1 : -.5), RACIMO.y + entre(.15, .27), RACIMO.z - .02 + Math.sin(a) * r), n: new THREE.Vector3(-.7, entre(.4, 1), entre(-.4, .6)).normalize(), d: new THREE.Vector3(-.3, -.6, entre(-.8, .8)), s: entre(.09, .13), ao: .95, c: azar() }); }
  for (let i = 0; i < 260 * q; i++) datos.push({ p: new THREE.Vector3((azar() < .5 ? -1 : 1) * entre(.35, 1.3), .035, entre(-20, 2.4)), n: new THREE.Vector3(entre(-.3, .3), 1, entre(-.3, .3)).normalize(), d: new THREE.Vector3(entre(-1, 1), 0, entre(-1, 1)), s: entre(.07, .12), ao: .9, c: 2 + azar() });
  for (let i = datos.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [datos[i], datos[j]] = [datos[j], datos[i]]; }   // mezcladas, para poder sacar una parte sin dejar claros
  const gh = new THREE.PlaneGeometry(1, 1, 2, 3); gh.translate(0, .5, 0); { const p = gh.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, -.5 * x * x - .22 * (y - .3) ** 2); } gh.computeVertexNormals(); }
  const gi = new THREE.InstancedBufferGeometry().copy(gh); const aD = new Float32Array(datos.length * 3);
  const mh = mat(`attribute vec3 aD; varying vec2 vUv; varying vec3 vN, vW; varying vec2 vD; void main(){
${inst} vec4 w = M * vec4(position, 1.);
      float a = uT * 1.6 + w.x * 1.7 + w.z * .9; w.xyz += vec3(sin(a) + .5 * sin(a * 2.3 + aD.y * 20.), .35 * sin(a * 1.7), .6 * cos(a * 1.1 + aD.y * 9.)) * .011 * uViento * step(aD.y, 1.5) * (.4 + position.y);
      vW = w.xyz; vN = mat3(M) * normal; vD = aD.xy; vec2 c = vec2(mod(aD.z, 2.), floor(aD.z * .5)); vUv = (vec2(uv.x, uv.y) + vec2(c.x, 1. - c.y)) * .5; gl_Position = projectionMatrix * viewMatrix * w; }`,
    `uniform sampler2D t; varying vec2 vUv, vD; varying vec3 vN, vW; void main(){ vec4 c = texture2D(t, vUv); float al = (c.a - .5) / max(fwidth(c.a), .0001) + .5; if (al < .3) discard;
      vec3 v = vW - cameraPosition; float d = length(v); v /= d; vec3 n = normalize(vN); if (dot(n, v) > 0.) n = -n; float ao = vD.x, r = fract(vD.y);
      vec3 b = c.rgb * mix(vec3(.72, .86, .62), vec3(1.22, 1.14, .74), r); b = mix(b, b * vec3(1.5, 1.05, .5), step(.955, r)); if (vD.y > 1.5) b = mix(vec3(.42, .24, .10), vec3(.62, .44, .20), r) * (.5 + 1.5 * c.g);
      float dl = max(dot(n, uSol), 0.), tr = max(dot(-n, uSol), 0.); vec3 amb = mix(SUELO * .55, CIELO, n.y * .5 + .5) * .62;
      vec3 col = b * (amb * ao + SOLC * dl * ao * ao * .95) + b * vec3(1.35, 1.45, .42) * SOLC * tr * ao * ao * .95 + pow(max(dot(reflect(v, n), uSol), 0.), 14.) * .16 * ao * vec3(1., .95, .85);
      gl_FragColor = vec4(final(bruma(col, d, v)), clamp(al, 0., 1.)); }`, { t: { value: hojas } }, { side: THREE.DoubleSide, alphaToCoverage: true });
  const H = new THREE.InstancedMesh(gi, mh, datos.length); { const m = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(); datos.forEach((o, i) => { Y.copy(o.d).addScaledVector(o.n, -o.d.dot(o.n)).normalize(); X.crossVectors(Y, o.n).normalize(); m.makeBasis(X, Y, o.n).scale(new THREE.Vector3(o.s, o.s, o.s)).setPosition(o.p); H.setMatrixAt(i, m); aD.set([o.ao, o.c, Math.floor(azar() * 4)], i * 3); }); }
  gi.setAttribute('aD', new THREE.InstancedBufferAttribute(aD, 3)); H.frustumCulled = false; escena.add(H);

  // penumbra en el corazón de cada hilera, para que no se vea del otro lado
  const mp = mat('varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    'varying vec3 vW; void main(){ float n = ruido(vW.zy * 5.) * .6 + ruido(vW.zy * 13.) * .4; float b = min(smoothstep(.80, 1.05, vW.y), smoothstep(2.0, 1.6, vW.y)); if (n > b * .92 || vW.z > -.4 - n) discard; vec3 v = vW - cameraPosition; float d = length(v); gl_FragColor = vec4(final(bruma(mix(vec3(.05, .08, .028), vec3(.12, .17, .055), smoothstep(.35, .7, ruido(vW.zy * 9.) * .5 + ruido(vW.zy * 24.) * .5)), d, v / d)), 1.); }', {}, { side: THREE.DoubleSide });
  for (const [x] of filas) { const m = new THREE.Mesh(new THREE.PlaneGeometry(47, 1.4), mp); m.rotation.y = Math.PI / 2; m.position.set(x + (x > 0 ? .04 : -.04), 1.4, -22.8); escena.add(m); }

  // ---- madera: troncos, postes y alambres
  const vm = `varying vec2 vUv; varying vec3 vN, vW; void main(){
${inst} vec4 w = M * vec4(position,1.); vW = w.xyz; vN = normalize(mat3(M) * normal); vUv = uv; gl_Position = projectionMatrix * viewMatrix * w; }`;
  const fm = `uniform sampler2D t; uniform vec2 uR; uniform vec3 uTinte; varying vec2 vUv; varying vec3 vN, vW; void main(){ vec3 b = texture2D(t, vUv * uR).rgb * uTinte; vec3 n = normalize(vN); vec3 v = vW - cameraPosition; float d = length(v); float s = mix(1., .45, smoothstep(.95, .70, abs(vW.y - 1.4)) * step(.5, uR.x) * 0.);
      vec3 c = b * (mix(SUELO * .5, CIELO, n.y * .5 + .5) * .75 + SOLC * (max(dot(n, uSol), 0.) + .10) * s); c *= mix(.55, 1., smoothstep(0., .35, vW.y)); gl_FragColor = vec4(final(bruma(c, d, v / d)), 1.); }`;
  const gt = new THREE.CylinderGeometry(.022, .042, 1, 9, 10); { gt.translate(0, .5, 0); const p = gt.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 1 + .22 * Math.sin(y * 17 + p.getX(i) * 60); p.setXYZ(i, p.getX(i) * k + .05 * Math.sin(y * 4.2), y, p.getZ(i) * k + .035 * Math.sin(y * 6 + 1)); } gt.computeVertexNormals(); }
  const mt = mat(vm, fm, { t: { value: corteza }, uR: { value: new THREE.Vector2(1, 2) }, uTinte: { value: new THREE.Vector3(.80, .64, .54) } }), nt = 38, T = new THREE.InstancedMesh(gt, mt, nt * 6), O = new THREE.Object3D();
  filas.slice(0, 6).forEach(([x], f) => { for (let i = 0; i < nt; i++) { O.position.set(x + entre(-.05, .05), .04, .5 - i * 1.15 + entre(-.12, .12)); O.rotation.set(entre(-.1, .1), azar() * 6.28, entre(-.1, .1)); O.scale.set(entre(.85, 1.35), entre(.92, 1.08), entre(.85, 1.35)); O.updateMatrix(); T.setMatrixAt(f * nt + i, O.matrix); } }); T.frustumCulled = false; escena.add(T);
  const mk = mat(vm, fm, { t: { value: madera }, uR: { value: new THREE.Vector2(2, 1.4) }, uTinte: { value: new THREE.Vector3(1.32, 1.08, .86) } }), P = [];
  for (const [x] of filas.slice(0, 6)) { P.push([x, .95, -.0, .072, 2.15, x < 0 ? .20 : -.20, .16]); for (let z = -5; z > -42; z -= 5) P.push([x, 1, z, .034, 2.1, 0, 0]); }
  const K = new THREE.InstancedMesh(new THREE.CylinderGeometry(.92, 1.04, 1, 16, 1), mk, P.length); P.forEach(([x, y, z, r, h, a, b], i) => { O.position.set(x, y, z + (b ? .95 : 0)); O.rotation.set(b, 0, a); O.scale.set(r, h, r); O.updateMatrix(); K.setMatrixAt(i, O.matrix); }); K.frustumCulled = false; escena.add(K);
  const al = new THREE.InstancedMesh(new THREE.BoxGeometry(.004, .004, 47), mat(vm, 'varying vec2 vUv; varying vec3 vN, vW; void main(){ vec3 v = vW - cameraPosition; float d = length(v); gl_FragColor = vec4(final(bruma(vec3(.42,.42,.42), d, v/d)), 1.); }'), 12);
  filas.slice(0, 4).forEach(([x], f) => [.86, 1.3, 1.72].forEach((y, j) => { O.position.set(x, y, -22.5); O.rotation.set(0, 0, 0); O.scale.setScalar(1); O.updateMatrix(); al.setMatrixAt(f * 3 + j, O.matrix); })); al.frustumCulled = false; escena.add(al);

  // pasto seco al pie
  const gp = new THREE.BufferGeometry(); gp.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .15, 1, .25], 3)); gp.setAttribute('normal', new THREE.Float32BufferAttribute([0, .6, 1, 0, .6, 1, 0, 1, .4], 3)); gp.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, .5, 1], 2));
  const np = Math.round(5200 * q), pasto = new THREE.InstancedMesh(gp, mat(vm, 'varying vec2 vUv; varying vec3 vN, vW; void main(){ float r = hash(floor(vW.xz * 9.)); vec3 b = mix(vec3(.30,.36,.12), vec3(.72,.60,.34), r) * (.35 + .8 * vUv.y); vec3 v = vW - cameraPosition; float d = length(v); gl_FragColor = vec4(final(bruma(b * (CIELO * .5 + SOLC * .55), d, v/d)), 1.); }', {}, { side: THREE.DoubleSide }), np);
  for (let i = 0; i < np; i++) { const f = filas[Math.floor(azar() * 4)][0], mata = Math.floor(azar() * 160); O.position.set(f + (Math.sin(mata * 12.9) * .34) + entre(-.10, .10), .02, 2.2 - (mata / 160) * 24 + entre(-.12, .12)); O.rotation.set(entre(-.45, .45), azar() * 6.28, entre(-.45, .45)); O.scale.set(.008, entre(.07, .24), .2); O.updateMatrix(); pasto.setMatrixAt(i, O.matrix); } pasto.frustumCulled = false; escena.add(pasto);

  // ---- racimos
  const mu = mat(`varying vec3 vN, vW, vL; varying float vR; void main(){
${inst} vec4 w = M * vec4(position,1.); vW = w.xyz; vN = normalize(mat3(M) * position); vL = position; vR = fract(M[3].x * 91.7 + M[3].y * 47.3 + M[3].z * 23.1); gl_Position = projectionMatrix * viewMatrix * w; }`,
    `varying vec3 vN, vW, vL; varying float vR; uniform float uAO; void main(){ vec3 n = normalize(vN), v = vW - cameraPosition; float d = length(v); v /= d; vec3 p = normalize(vL);
      vec3 b = mix(vec3(.085, .028, .13), vec3(.20, .035, .13), vR); float f = pow(1. - max(dot(n, -v), 0.), 2.5);
      float pr = ruido3(p * 2.6 + vR * 40.) * .50 + ruido3(p * 7. + vR * 17.) * .28 + ruido3(p * 22.) * .14 + ruido3(p * 70.) * .08; pr = smoothstep(.30, .78, pr + p.y * .16);  // pruina, el polvillo de la uva
      float dl = max(dot(n, uSol) * .75 + .25, 0.); vec3 c = b * (CIELO * .9 + SOLC * dl * 1.3); c = mix(c, vec3(.36, .37, .56) * (.42 + .75 * dl), pr * .55);
      c += vec3(.62, .06, .16) * pow(max(dot(v, uSol), 0.), 3.) * (.25 + f) * .8;                                                        // luz que atraviesa la piel
      c += pow(max(dot(reflect(v, n), uSol), 0.), 60.) * vec3(1., .92, .8) * (1. - pr * .75) * .9; vec3 k = normalize(vec3(-.5, .7, .55)); c += pow(max(dot(reflect(v, n), k), 0.), 26.) * .34 * CIELO * (1. - pr * .5); c += f * CIELO * .20;
      float pt = smoothstep(.985, .995, -p.y); c = mix(c, vec3(.10, .05, .03), pt); gl_FragColor = vec4(final(bruma(c * uAO, d, v)), 1.); }`, { uAO: { value: 1 } });
  const uvas = (cx, cy, cz, n, r, L) => { const o = []; for (let i = 0; i < n; i++) { const t = (i + .5) / n, y = -Math.pow(t, .82) * L, R = (.31 * L * Math.pow(1 - t, .55) * Math.min(1, .5 + t * 5) + r * .35) * (i % 3 === 2 ? .52 : 1), a = i * 2.39996 + azar() * .4; o.push([cx + Math.cos(a) * R + entre(-.1, .1) * r, cy + y + entre(-.4, .4) * r, cz + Math.sin(a) * R + entre(-.1, .1) * r, r * entre(.86, 1.08)]); } return o; };
  const principal = uvas(RACIMO.x, RACIMO.y + .07, RACIMO.z, 96, .0135, .19), otros = []; for (let i = 0; i < 34; i++) { const s = i % 2 ? 1 : -1, z = -.6 - i * .55 + entre(-.2, .2); if (s > 0 && Math.abs(z - RACIMO.z) < .55) continue; otros.push(...uvas(s * entre(.80, .93), entre(.84, 1.06), z, CHICO ? 34 : 46, .0165, entre(.16, .22))); }
  const bolas = (l, det) => { const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, det), mu, l.length); l.forEach(([x, y, z, r], i) => { O.position.set(x, y, z); O.rotation.set(azar() * .5, azar() * 6.28, azar() * .5); O.scale.setScalar(r); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); m.frustumCulled = false; escena.add(m); };
  bolas(principal, CHICO ? 5 : 7); bolas(otros, 2);
  const cabo = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[.10, .26, .02], [.03, .16, .01], [0, .08, 0], [0, -.05, 0]].map((v) => new THREE.Vector3(...v).add(RACIMO))), 20, .0035, 8), mat(vm, fm, { t: { value: corteza }, uR: { value: new THREE.Vector2(3, 1) }, uTinte: { value: new THREE.Vector3(.75, .85, .40) } })); escena.add(cabo);

  // ---- cámara: del callejón a la uva
  const lado = principal.filter((u) => u[0] < RACIMO.x - .012 && u[1] < RACIMO.y + .03 && u[1] > RACIMO.y - .05).sort((a, b) => (a[0] - a[2]) - (b[0] - b[2]))[0] || principal[20];
  const B = new THREE.Vector3(lado[0], lado[1], lado[2]), V = (x, y, z) => new THREE.Vector3(x, y, z), haciaB = V(-.62, .16, .76).normalize();
  const pos = new THREE.CatmullRomCurve3([V(0, 1.62, 3.9), V(.02, 1.5, 1.2), V(-.1, 1.36, -2.2), V(-.24, 1.22, -5.1), V(.12, 1.12, -6.75), B.clone().addScaledVector(haciaB, .34), B.clone().addScaledVector(haciaB, .075), B.clone().addScaledVector(haciaB, .0215)], false, 'centripetal');
  const ojo = new THREE.CatmullRomCurve3([V(0, 1.42, -6), V(0, 1.36, -8), V(.06, 1.26, -10), V(.42, 1.08, -8.6), V(.74, 1.0, -7.75), B.clone().add(V(.012, .004, -.01)), B.clone(), B.clone()], false, 'centripetal');

  const mancha = crearMancha();
  const o = new THREE.Vector3();
  return {
    aliviar(k) { H.count = Math.round(datos.length * k); },
    medir(a, w, h) { cam.aspect = a; this.fov = a < .9 ? 62 : 48; cam.fov = this.fov; cam.updateProjectionMatrix(); mancha.medir(w, h); },
    precargar(R) { R.compile(escena, cam); },
    // p 0..1 a lo largo de la portada; t en segundos
    empuje: 0, fov: 48,          // grados de más mientras la cámara va lanzada: da sensación de velocidad
    dibujar(R, p, px, py, t) {
      const fv = this.fov + this.empuje; if (Math.abs(cam.fov - fv) > .01) { cam.fov = fv; cam.updateProjectionMatrix(); }
      const u = tramo(p, .03, .84), k = u < .5 ? mezcla(0, .5, suave(u / .5) * .35 + (u / .5) * .65) : u; G.uT.value = t; pos.getPoint(k, cam.position); ojo.getPoint(k, o); const m = 1 - tramo(p, .45, .7);
      cam.position.x += px * .16 * m; cam.position.y += (-py * .08 + Math.sin(k * 46) * .012 * tramo(p, .05, .12)) * m; cam.lookAt(o); cam.rotateZ(-.05 * Math.sin(k * Math.PI) * m);
      mancha.dibujar(R, tramo(p, .80, .985), () => R.render(escena, cam));
    },
  };
}
