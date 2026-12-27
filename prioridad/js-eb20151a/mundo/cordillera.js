// Fondo de Quara, Altura y Single Vineyard: la cordillera real en dos planos (fotos del Aconcagua en gris) teñida con el color de cada vino.
// Cada vino tiene su encuadre de la sierra; al avanzar, los planos se corren a distinta velocidad y el vino siguiente entra desde la derecha como una aguada.
import * as THREE from '../vendor/three.module.min.js';
import { textura, rebote, tramo, mezcla, CHICO } from './recursos.js';

// cielo alto, bruma, piso, luz de la piedra, color del vino, sombra
const TONOS = {
  'quara-malbec': ['#efc9a4', '#fbeedd', '#f3dfcc', '#fff1dd', '#d8742f', '#4f1c0e'],
  'quara-cabernet-sauvignon': ['#ecc2b8', '#faebe5', '#f1dcd5', '#fff0ea', '#c23a34', '#450d12'],
  'quara-merlot': ['#b9cfe0', '#ecf2f6', '#dbe5ec', '#f5fafd', '#3f7aa6', '#10263c'],
  'quara-syrah': ['#e8bccf', '#f9e9ef', '#f0d8e1', '#fff1f6', '#b93a78', '#3c0d28'],
  'quara-tannat': ['#cbbde0', '#f0ebf6', '#dfd7ea', '#f8f4fd', '#7453a4', '#231240'],
  'quara-torrontes': ['#efd593', '#fbf2d9', '#f2e4c2', '#fffbe9', '#c8942c', '#4b300a'],
  'quara-rosado': ['#f3c3cc', '#fdeef0', '#f4dade', '#fff5f5', '#dc7a90', '#5c1f31'],
  'quara-blanco-dulce': ['#b0d9e9', '#ecf6f9', '#d8e9ef', '#f8fdff', '#4aa3c6', '#123f54'],
  altura: ['#c3c9ce', '#f0f1f1', '#dfe1e2', '#ffffff', '#868e95', '#1e2327'],
  noche: ['#0b0406', '#2b1012', '#1d0a0d', '#efc377', '#6d3420', '#100507'],
  durazno: ['#fbe0cb', '#fbe0cb', '#f8cfb0', '#fff1e2', '#e9854e', '#8f3517'],
  frutos: ['#f7d5de', '#f7d5de', '#f0bccb', '#fff0f4', '#cc3c72', '#5f1034'],
  naranja: ['#fae2bd', '#fae2bd', '#f6d49c', '#fff6e2', '#e97d20', '#753206'],
};
export const PALETAS = Object.keys(TONOS); const NOCHE = PALETAS.indexOf('noche');
const TINTAS = PALETAS.map((k) => TONOS[k].map((h) => new THREE.Vector3(...[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255))));

const comun = /* glsl */`
  precision highp float;
  uniform vec2 uPal, uRes; uniform float uMix; uniform vec3 uA[6], uB[6];
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float ruido(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 5; i++){ v += a * ruido(p); p = mat2(.8, -.6, .6, .8) * p * 2.04 + 9.; a *= .5; } return v; }
  float gBorde, gPig;                                // 0 = color que se va, 1 = el que entra; pigmento acumulado en el borde
  void aguada(){ if (uMix <= .001) { gBorde = 0.; gPig = 0.; return; } if (uMix >= .999) { gBorde = 1.; gPig = 0.; return; } vec2 q = gl_FragCoord.xy / uRes; float a = uRes.x / uRes.y, b = mix(1.45, -.45, uMix), x = (q.x - b) * a;
    float n = fbm(vec2(x * 2.2 + uPal.y * 7., q.y * 2.6)) - .5; float d = x + n * .62; gBorde = smoothstep(-.012, .035, d); gPig = exp(-pow((d - .015) / .045, 2.)); }
  #define T(i) mix(uA[i], uB[i], gBorde)
`;

export async function crearPaisaje(liviano = false) {
  const m = CHICO || liviano ? '-m' : '', [cerca, lejos] = await Promise.all(['cerca', 'lejos'].map((n) => textura(`img/sierra/${n}${m}.webp`, { repetir: 'espejo' })));
  const letra = () => { const c = document.createElement('canvas'); c.width = 2048; c.height = 512; const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return { c, t, txt: null }; };
  const letras = [letra(), letra()];
  const U = {
    tC: { value: cerca }, tL: { value: lejos }, tA: { value: letras[0].t }, tB: { value: letras[1].t }, uA: { value: TINTAS[0] }, uB: { value: TINTAS[0] },
    uPal: { value: new THREE.Vector2(0, 0) }, uMix: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uVA: { value: new THREE.Vector4(.5, 1, 1, 0) }, uVB: { value: new THREE.Vector4(.5, 1, 1, 0) }, uNoche: { value: 0 }, uAlfaPiso: { value: 0 },
    uEsc: { value: 1 }, uX0: { value: .5 }, uBaja: { value: new THREE.Vector2(0, 0) }, uPop: { value: 0 }, uPunt: { value: new THREE.Vector2(0, 0) }, uT: { value: 0 },
    uLA: { value: new THREE.Vector4(0, .8, 1, 0) }, uLB: { value: new THREE.Vector4(0, .8, 1, 0) },    // letras: x, y, ancho, opacidad · uVA, uVB, vista de cada vino: centro, espejo, acercamiento, corrimiento
  };
  const grupo = new THREE.Group();
  const fondo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: U, depthTest: false, depthWrite: false, vertexShader: 'void main(){ gl_Position = vec4(position.xy, .9999, 1.); }',
    fragmentShader: comun + /* glsl */`
      uniform sampler2D tC, tL, tA, tB; uniform float uNoche, uEsc, uX0, uT, uPop; uniform vec4 uLA, uLB, uVA, uVB; uniform vec2 uPunt, uBaja;
      vec2 p; vec3 alto, bruma, piso, luz, vino, honda;
      vec3 duo(float l){ l = pow(l, mix(.78, 1.15, uNoche)); return l < .46 ? mix(honda, vino, l / .46) : mix(vino, luz, (l - .46) / .54); }
      vec3 nombre(vec3 c, sampler2D t, vec4 L){ if (L.w < .004) return c; vec2 q = vec2((p.x - L.x) / L.z + .5, (p.y - L.y) / (L.z * .25) + .5); if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) return c;
        return mix(c, mix(mix(honda, vino, .55 + .45 * q.y), mix(vino, luz, .45 + .4 * q.y), uNoche), texture2D(t, q).a * L.w); }
      vec4 foto(sampler2D t, vec2 u, float h, float ar){ return textureGrad(t, vec2(u.x, clamp(u.y, .004, .996)), vec2(1. / (uRes.y * h * ar), 0.), vec2(0., 1. / (uRes.y * h))); }
      void main(){ aguada(); vec2 n = gl_FragCoord.xy / uRes; float asp = uRes.x / uRes.y, d; p = vec2((n.x - uX0) * asp, n.y); vec4 t;
        alto = T(0); bruma = T(1); piso = T(2); luz = T(3); vino = T(4); honda = T(5);
        vec3 c = mix(bruma, alto, smoothstep(.42, 1.08, n.y)); d = length(p - vec2(0., .56)); float halo = exp(-d * d * 5.5);
        c += uNoche * vec3(.34, .14, .07) * halo; c = nombre(nombre(c, tA, uLA), tB, uLB);
        if (uPop > .001) {
          // plano lejano, comido por el aire
          vec4 V = gBorde < .5 ? uVA : uVB; float h = .60 * uEsc, z; vec2 u = vec2(((p.x + uPunt.x * .010) / (h * 2.72) + V.w * .45) * V.y + mix(.5, V.x, .6), (p.y - .085 * uEsc + uBaja.x) / h);
          t = foto(tL, u, h, 2.72); c = mix(c, mix(duo(t.r), mix(bruma, alto, .35), mix(.56, .30, uNoche)), t.a);
          // plano cercano
          z = V.z * uEsc; h = .98 * z; u = vec2(((p.x + uPunt.x * .024) / (h * 2.205) + V.w) * V.y + V.x, (p.y + .115 + (z - 1.) * .74 + uBaja.y) / h);
          t = foto(tC, u, h, 2.205); vec3 m = duo(t.r); m = mix(m, bruma, (1. - uNoche) * (.10 + .20 * halo)); m += uNoche * vec3(.20, .09, .04) * halo * t.r; c = mix(c, m, t.a);
          // bruma al pie y piso liso de estudio
          float b = p.y + (ruido(vec2(p.x * 2.1 - uT * .045, p.y * 5.)) - .5) * .11 + (ruido(vec2(p.x * 4.7 + uT * .03, p.y * 9. + 4.)) - .5) * .045;
          c = mix(c, bruma, uPop * smoothstep(.40, .17, b) * mix(1., .94, uNoche));
        }
        c = mix(c, mix(piso * .955, piso, smoothstep(0., .17, n.y)), uPop * smoothstep(.215, .10, n.y));
        c *= 1. - .10 * gPig; c += (hash(gl_FragCoord.xy) - .5) * .014;
        gl_FragColor = vec4(c, 1.); }` }));
  fondo.frustumCulled = false; fondo.renderOrder = -10; grupo.add(fondo);

  // piso liso del mundo de las frutas
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(60, 20), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false,
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: comun + `uniform float uAlfaPiso; varying vec3 vW; void main(){ aguada(); vec3 c = mix(T(2), T(1), smoothstep(-7., 4., vW.z) * .75); gl_FragColor = vec4(c + (hash(gl_FragCoord.xy) - .5) * .016, uAlfaPiso * smoothstep(-9., -6.2, vW.z)); }` }));
  piso.rotation.x = -Math.PI / 2; piso.position.z = 1; piso.renderOrder = 0; grupo.add(piso);

  let rt = null; const chico = new THREE.Scene(), camO = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), copia = new THREE.Mesh(fondo.geometry, new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, .9999, 1.); }', fragmentShader: 'uniform sampler2D t; varying vec2 v; void main(){ gl_FragColor = texture2D(t, v); }' }));
  copia.frustumCulled = false; copia.renderOrder = -10; copia.visible = false; grupo.add(copia);
  function escribir(L, txt) {
    if (L.txt === txt) return; L.txt = txt; const g = L.c.getContext('2d'); g.clearRect(0, 0, 2048, 512); g.textAlign = 'center'; g.fillStyle = '#000'; g.letterSpacing = '18px';
    let s = 420; for (let i = 0; i < 4; i++) { g.font = `600 ${s}px "Cormorant Garamond"`; s = Math.min(420, s * 1940 / g.measureText(txt).width); } g.font = `600 ${s}px "Cormorant Garamond"`; g.fillText(txt, 1024, 256 + s * .33); L.t.needsUpdate = true;
  }
  return {
    grupo, U,
    color(a, b, m) { U.uPal.value.set(a, b); U.uMix.value = m; U.uA.value = TINTAS[a]; U.uB.value = TINTAS[b]; U.uNoche.value = mezcla(+(a === NOCHE), +(b === NOCHE), m); },
    // k: avance entre los dos nombres; cada uno viaja con su vino, más lento que la botella
    nombres(a, b, k, alfa, { y, ancho, sep }) {
      [[letras[0], a, -k, U.uLA], [letras[1], b, 1 - k, U.uLB]].forEach(([L, txt, d, u]) => { if (txt) escribir(L, txt); u.value.set(d * sep, y, ancho, txt ? alfa * (1 - tramo(Math.abs(d), .75, 1)) : 0); });
    },
    // 0: solo color (las frutas) · 1: las montañas arriba
    desplegar(pop) { const q = (o) => (1 - rebote(tramo(pop, o, o + .7))) * 1.05; U.uBaja.value.set(q(.05), q(.25)); U.uPop.value = tramo(pop, .05, .5); U.uAlfaPiso.value = 1 - tramo(pop, 0, .25); },
    // escala < 1: se compone aparte en baja resolución
    preparar(R, escala, w, h) {
      if (escala >= 1) { if (!fondo.parent || fondo.parent !== grupo) grupo.add(fondo); copia.visible = false; U.uRes.value.set(w, h); return; }
      const a = Math.max(2, Math.round(w * escala)), b = Math.max(2, Math.round(h * escala)); if (!rt) rt = new THREE.WebGLRenderTarget(a, b, { depthBuffer: false, colorSpace: THREE.NoColorSpace }); if (rt.width !== a || rt.height !== b) rt.setSize(a, b);
      if (fondo.parent !== chico) chico.add(fondo); copia.visible = true; copia.material.uniforms.t.value = rt.texture; U.uRes.value.set(a, b); const antes = R.getRenderTarget(); R.setRenderTarget(rt); R.render(chico, camO); R.setRenderTarget(antes); U.uRes.value.set(w, h);
    },
    acomodar(aspecto) { U.uEsc.value = aspecto < .9 ? .94 : Math.max(1, aspecto / 1.9); },
    // va, vb: encuadre del vino que se va y del que entra · m: avance entre los dos
    mover(va, vb, m, amplio, px, py, t) { U.uVA.value.set(...va, m * amplio); U.uVB.value.set(...vb, (m - 1) * amplio); U.uPunt.value.set(px, py); U.uT.value = t; },
  };
}
