// El paisaje de la etiqueta como panorama continuo a pantalla completa: cielo, cordones de montañas y viñedo
// se componen en un solo sombreador, sin bordes a la vista. Al avanzar, cada plano se corre a su velocidad y el
// color de cada vino entra desde la derecha como una aguada. paletas.png trae dos filas por paleta.
import * as THREE from '../vendor/three.module.min.js';
import { textura, rebote, tramo, mezcla } from './recursos.js';

export const PALETAS = ['quara-malbec', 'quara-cabernet-sauvignon', 'quara-merlot', 'quara-syrah', 'quara-tannat', 'quara-torrontes', 'quara-rosado', 'quara-blanco-dulce', 'altura', 'noche', 'durazno', 'frutos', 'naranja'];
const CIELOS = ['#f6ede2', '#f6ebe5', '#eff0ee', '#f6eaec', '#f0ebf0', '#f7efde', '#f8eaed', '#edf1f1', '#eceded', '#140709', '#fbe0cb', '#f7d5de', '#fae2bd'];
const PISOS = ['#f1dfcf', '#f0dad3', '#d9e5ec', '#f0d6e0', '#ded6ec', '#f1e2bf', '#f3d6e0', '#d3e8f2', '#dfe1e2', '#1d0a0d', '#f8cfb0', '#f0bccb', '#f6d49c'];
const rgb = (h) => new THREE.Vector3(...[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255));

const comun = /* glsl */`
  precision highp float;
  uniform sampler2D tPal; uniform vec2 uPal, uRes; uniform float uMix, uViaje; uniform vec3 uCieloA, uCieloB, uPisoA, uPisoB;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float ruido(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 5; i++){ v += a * ruido(p); p = mat2(.8, -.6, .6, .8) * p * 2.04 + 9.; a *= .5; } return v; }
  float gBorde, gPig;                                // 0 = paleta que se va, 1 = la que entra; pigmento acumulado en el borde
  void aguada(){ if (uMix <= .001) { gBorde = 0.; gPig = 0.; return; } if (uMix >= .999) { gBorde = 1.; gPig = 0.; return; } vec2 q = gl_FragCoord.xy / uRes; float a = uRes.x / uRes.y, b = mix(1.45, -.45, uMix), x = (q.x - b) * a;
    float n = fbm(vec2(x * 2.2 + uPal.y * 7., q.y * 2.6)) - .5; float d = x + n * .62; gBorde = smoothstep(-.012, .035, d); gPig = exp(-pow((d - .015) / .045, 2.)) * step(.001, uMix) * step(uMix, .999); }
  vec3 tono(float i, float fila){ i = i * .992 + .004; if (gBorde <= 0. || gBorde >= 1.) return texture2D(tPal, vec2(i, 1. - ((gBorde <= 0. ? uPal.x : uPal.y) * 2. + fila + .5) / 26.)).rgb * (1. - .16 * gPig);
    vec3 a = texture2D(tPal, vec2(i, 1. - (uPal.x * 2. + fila + .5) / 26.)).rgb, b = texture2D(tPal, vec2(i, 1. - (uPal.y * 2. + fila + .5) / 26.)).rgb;
    return mix(a, b, gBorde) * (1. - .16 * gPig); }`;

export async function crearPaisaje() {
  const [montes, frente, tinte, pal] = await Promise.all([
    textura('img/arte/pano-montes.webp', { repetir: true }), textura('img/arte/pano-frente.webp', { repetir: true }),
    textura('img/arte/pano-tinte.webp', { repetir: true }), textura('img/arte/paletas.png', { mip: false }),
  ]);
  const letra = () => { const c = document.createElement('canvas'); c.width = 2048; c.height = 512; const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return { c, t, txt: null }; };
  const letras = [letra(), letra()];
  const U = {
    tPal: { value: pal }, tM: { value: montes }, tF: { value: frente }, tT: { value: tinte }, tA: { value: letras[0].t }, tB: { value: letras[1].t },
    uPal: { value: new THREE.Vector2(0, 0) }, uMix: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uViaje: { value: 0 },
    uCieloA: { value: rgb(CIELOS[0]) }, uCieloB: { value: rgb(CIELOS[0]) }, uPisoA: { value: rgb(PISOS[0]) }, uPisoB: { value: rgb(PISOS[0]) },
    uVerde: { value: 1 }, uNoche: { value: 0 }, uNiebla: { value: 0 }, uAlfaPiso: { value: 0 },
    uEsc: { value: .86 }, uFase: { value: .46 }, uX0: { value: .56 }, uCaida: { value: new THREE.Vector4(0, 0, 0, 0) }, uPunt: { value: new THREE.Vector2(0, 0) }, uT: { value: 0 },
    uLA: { value: new THREE.Vector4(0, .8, 1, 0) }, uLB: { value: new THREE.Vector4(0, .8, 1, 0) },    // letras: x, y, ancho, opacidad
  };
  const grupo = new THREE.Group();
  const fondo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: U, depthTest: false, depthWrite: false, vertexShader: 'void main(){ gl_Position = vec4(position.xy, .9999, 1.); }',
    fragmentShader: comun + /* glsl */`
      uniform sampler2D tM, tF, tT, tA, tB; uniform float uVerde, uNoche, uNiebla, uEsc, uX0, uT, uFase; uniform vec4 uCaida, uLA, uLB; uniform vec2 uPunt;
      const float AR = 1.6293;
      vec2 p; vec3 cielo;
      vec3 cordon(vec3 c, float s, float k, float base, float fase, float aire, float caida){
        float h = s * uEsc; vec2 uv = vec2((p.x + uPunt.x * k * .03) / (h * AR) + fase + uViaje * k, (p.y - base * uEsc + caida) / h);
        vec4 t = texture2D(tM, vec2(uv.x, clamp(uv.y, .002, .998))); vec3 m = mix(tono(t.r, 0.), cielo, max(aire, uNiebla * smoothstep(.62, .36, uv.y)));
        return mix(c, m, t.a * step(uv.y, .998)); }
      vec3 nombre(vec3 c, sampler2D t, vec4 L){ if (L.w < .004) return c; vec2 q = vec2((p.x - L.x) / L.z + .5, (p.y - L.y) / (L.z * .25) + .5); if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) return c;
        return mix(c, tono(.28 + .22 * q.y, 0.), texture2D(t, q).a * L.w); }
      void main(){ aguada(); vec2 n = gl_FragCoord.xy / uRes; float asp = uRes.x / uRes.y; p = vec2((n.x - uX0) * asp, n.y);
        cielo = mix(uCieloA, uCieloB, gBorde) * (1. - .05 * gPig); vec3 c = cielo + .025 * smoothstep(.3, 1., n.y);
        c += uNoche * vec3(.20, .07, .05) * (1. - smoothstep(0., .62, length((n - vec2(.55, .55)) * vec2(1.1, 1.))));
        c = nombre(nombre(c, tA, uLA), tB, uLB);
        c = cordon(c, 1.12, .34, -.02, .52, .52, uCaida.x);
        c = cordon(c, 1.00, .62, .00, uFase * .38, .0, uCaida.y);
        if (uNiebla > .001) c = mix(c, cielo, uNiebla * smoothstep(.40, .16, n.y + (fbm(vec2(p.x * 1.6 - uViaje, p.y * 4.)) - .5) * .20));
        // viñedo, árboles y cardones: la ilustración entera, sin cortar
        vec2 uv = vec2((p.x + uPunt.x * .035) / (uEsc * AR) + uFase + uViaje, (p.y + uCaida.w + .012) / uEsc);
        float y = clamp(uv.y < .006 ? .012 - uv.y : uv.y, .004, .998), ti = texture2D(tT, vec2(uv.x, y)).r; uv.x += sin(uT * 1.5 + uv.x * 22. + y * 9.) * .0010 * (1. - ti) * smoothstep(.12, .5, y);
        vec4 t = texture2D(tF, vec2(uv.x, y)); float L = dot(t.rgb, vec3(.3, .59, .11)); vec3 g = mix(tono(L * .8, 0.), t.rgb, uVerde); g = mix(g, g * vec3(.40, .26, .20) + tono(L, 0.) * .25, uNoche);
        c = mix(c, mix(g, tono(t.r, 1.), ti), t.a * step(uv.y, .998));
        c += (hash(gl_FragCoord.xy) - .5) * .016 + (ruido(gl_FragCoord.xy * .35) - .5) * .012;
        gl_FragColor = vec4(c, 1.); }` }));
  fondo.frustumCulled = false; fondo.renderOrder = -10; grupo.add(fondo);

  // piso liso, solo para las escenas de cajas
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(60, 20), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false,
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: comun + `uniform float uAlfaPiso; varying vec3 vW; void main(){ aguada(); vec3 c = mix(uPisoA, uPisoB, gBorde), s = mix(uCieloA, uCieloB, gBorde); c = mix(c, s, smoothstep(-7., 4., vW.z) * .75); gl_FragColor = vec4(c + (hash(gl_FragCoord.xy) - .5) * .016, uAlfaPiso * smoothstep(-9., -6.2, vW.z)); }` }));
  piso.rotation.x = -Math.PI / 2; piso.position.z = 1; piso.renderOrder = 0; grupo.add(piso);

  let rt = null; const chico = new THREE.Scene(), camO = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), copia = new THREE.Mesh(fondo.geometry, new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, .9999, 1.); }', fragmentShader: 'uniform sampler2D t; varying vec2 v; void main(){ gl_FragColor = texture2D(t, v); }' }));
  copia.frustumCulled = false; copia.renderOrder = -10; copia.visible = false; grupo.add(copia);
  function escribir(L, txt) {
    if (L.txt === txt) return; L.txt = txt; const g = L.c.getContext('2d'); g.clearRect(0, 0, 2048, 512); g.textAlign = 'center'; g.fillStyle = '#000'; g.letterSpacing = '18px';
    let s = 420; for (let i = 0; i < 4; i++) { g.font = `600 ${s}px "Cormorant Garamond"`; s = Math.min(420, s * 1940 / g.measureText(txt).width); } g.font = `600 ${s}px "Cormorant Garamond"`; g.fillText(txt, 1024, 256 + s * .33); L.t.needsUpdate = true;
  }
  const es = (v, x) => mezcla(v[0], v[1], x);
  return {
    grupo, U,
    color(a, b, m) {
      U.uPal.value.set(a, b); U.uMix.value = m; U.uCieloA.value = rgb(CIELOS[a]); U.uCieloB.value = rgb(CIELOS[b]); U.uPisoA.value = rgb(PISOS[a]); U.uPisoB.value = rgb(PISOS[b]);
      U.uNoche.value = mezcla(+(a === 9), +(b === 9), m); U.uVerde.value = mezcla(a === 8 ? .12 : 1, b === 8 ? .12 : 1, m); U.uNiebla.value = mezcla(+(a === 8), +(b === 8), m);
    },
    // k: avance entre los dos nombres; cada uno viaja con su vino, más lento que la botella
    nombres(a, b, k, alfa, { y, ancho, sep }) {
      [[letras[0], a, -k, U.uLA], [letras[1], b, 1 - k, U.uLB]].forEach(([L, txt, d, u]) => { if (txt) escribir(L, txt); u.value.set(d * sep, y, ancho, txt ? alfa * (1 - tramo(Math.abs(d), .75, 1)) : 0); });
    },
    desplegar(pop, frente = 1, alza = 1) {
      const q = (o) => (1 - rebote(tramo(pop, o, o + .6))) * 1.15, b = (1 - alza) * .40; U.uCaida.value.set(q(0) + b * 1.05, q(.1) + b * .85, q(.22) + b, q(.36) + b + (1 - frente) * 1.15); U.uAlfaPiso.value = 1 - tramo(pop, 0, .25);
    },
    // escala < 1: se compone aparte en baja resolución
    preparar(R, escala, w, h) {
      if (escala >= 1) { if (!fondo.parent || fondo.parent !== grupo) grupo.add(fondo); copia.visible = false; U.uRes.value.set(w, h); return; }
      const a = Math.max(2, Math.round(w * escala)), b = Math.max(2, Math.round(h * escala)); if (!rt) rt = new THREE.WebGLRenderTarget(a, b, { depthBuffer: false, colorSpace: THREE.NoColorSpace }); if (rt.width !== a || rt.height !== b) rt.setSize(a, b);
      if (fondo.parent !== chico) chico.add(fondo); copia.visible = true; copia.material.uniforms.t.value = rt.texture; U.uRes.value.set(a, b); R.setRenderTarget(rt); R.render(chico, camO); R.setRenderTarget(null); U.uRes.value.set(w, h);
    },
    acomodar(vertical, x0) { U.uEsc.value = vertical ? .74 : .86; U.uX0.value = x0; },
    mover(viaje, px, py, t) { U.uViaje.value = viaje; U.uPunt.value.set(px, py); U.uT.value = t; },
  };
}
