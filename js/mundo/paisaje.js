// El paisaje de la etiqueta como libro pop-up. El arte está en gris y cada varietal aporta su degradé
// (paletas.png, dos filas por paleta), así el color se derrama de un vino al siguiente.
import * as THREE from '../vendor/three.module.min.js';
import { textura, rebote, tramo, mezcla } from './recursos.js';

export const PALETAS = ['quara-malbec', 'quara-cabernet-sauvignon', 'quara-merlot', 'quara-syrah', 'quara-tannat', 'quara-torrontes', 'quara-rosado', 'quara-blanco-dulce', 'altura', 'noche', 'durazno', 'frutos', 'naranja'];
const CIELOS = ['#f7ebdf', '#f7e9e4', '#eaf0f3', '#f8e8ee', '#eeeaf4', '#f8efd9', '#fae8ee', '#e6f2f7', '#eceded', '#140709', '#fbe0cb', '#f7d5de', '#fae2bd'];
const PISOS = ['#f1dfcf', '#f0dad3', '#d9e5ec', '#f0d6e0', '#ded6ec', '#f1e2bf', '#f3d6e0', '#d3e8f2', '#dfe1e2', '#1d0a0d', '#f8cfb0', '#f0bccb', '#f6d49c'];
const rgb = (h) => new THREE.Vector3(...[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255));

const comun = /* glsl */`
  uniform sampler2D tPal; uniform vec2 uPal, uRes, uCentro; uniform float uMix;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float ruido(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
  float mancha(){                                   // tinta que se expande desde la botella
    vec2 q = gl_FragCoord.xy / uRes; vec2 a = vec2(uRes.x / uRes.y, 1.);
    float d = length((q - uCentro) * a) + (ruido(q * a * 5.) - .5) * .28 + (ruido(q * a * 22.) - .5) * .06;
    float R = uMix * (length(a) + .3) - .15;
    return 1. - smoothstep(R - .05, R, d);
  }
  vec3 tono(float i, float fila){ float m = mancha();
    vec3 a = texture2D(tPal, vec2(i*.992+.004, 1. - (uPal.x * 2. + fila + .5) / 26.)).rgb;
    vec3 b = texture2D(tPal, vec2(i*.992+.004, 1. - (uPal.y * 2. + fila + .5) / 26.)).rgb;
    return mix(a, b, m); }
`;
const vUv = `varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;

export async function crearPaisaje() {
  const [montes, frente, tinte, pal] = await Promise.all([
    textura('img/arte/montes.webp', { repetir: true }), textura('img/arte/frente.webp'),
    textura('img/arte/tinte.webp'), textura('img/arte/paletas.png', { mip: false }),
  ]);
  const U = {
    tPal: { value: pal }, uPal: { value: new THREE.Vector2(0, 0) }, uMix: { value: 0 },
    uRes: { value: new THREE.Vector2(1, 1) }, uCentro: { value: new THREE.Vector2(.55, .3) },
    uCieloA: { value: rgb(CIELOS[0]) }, uCieloB: { value: rgb(CIELOS[0]) }, uPisoA: { value: rgb(PISOS[0]) }, uPisoB: { value: rgb(PISOS[0]) },
    uVerde: { value: 1 }, uNoche: { value: 0 }, uNiebla: { value: 0 },
  };
  const grupo = new THREE.Group();
  const mat = (fragmentShader, extra = {}, op = {}) => new THREE.ShaderMaterial({ vertexShader: vUv, fragmentShader: comun + fragmentShader, uniforms: { ...U, ...extra }, transparent: true, depthWrite: false, ...op });

  // papel de fondo
  const fondo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, .9999, 1.); }',
    fragmentShader: comun + /* glsl */`uniform vec3 uCieloA, uCieloB; uniform float uNoche; varying vec2 vUv;
      void main(){ vec3 c = mix(uCieloA, uCieloB, mancha());
        c = mix(c, c + .035, smoothstep(.2, .9, vUv.y));
        c += (hash(gl_FragCoord.xy) - .5) * .018 + (ruido(gl_FragCoord.xy * .35) - .5) * .014;
        float v = length((vUv - vec2(.55, .55)) * vec2(1.1, 1.)); c += uNoche * vec3(.20, .07, .05) * (1. - smoothstep(0., .62, v));
        gl_FragColor = vec4(c, 1.); }`, uniforms: U, depthTest: false, depthWrite: false }));
  fondo.frustumCulled = false; fondo.renderOrder = -10; grupo.add(fondo);

  const piso = new THREE.Mesh(new THREE.PlaneGeometry(60, 20), mat(/* glsl */`uniform vec3 uPisoA, uPisoB, uCieloA, uCieloB; varying vec2 vUv; varying vec3 vW;
    void main(){ float m = mancha(); vec3 c = mix(uPisoA, uPisoB, m), s = mix(uCieloA, uCieloB, m);
      float z = smoothstep(-7., 4., vW.z); c = mix(c, s, z * .75); c += (hash(gl_FragCoord.xy) - .5) * .018;
      gl_FragColor = vec4(c, 1.); }`));
  piso.rotation.x = -Math.PI / 2; piso.position.z = 1; piso.renderOrder = 0; grupo.add(piso);

  // capas con bisagra en la base
  const capas = {};
  const capa = (nombre, { u0, u1, v0, v1, ancho, z, orden, borde, rep = 1, frag }) => {
    // u en ancho del arte; v desde arriba (0) hasta abajo (1)
    const k = ancho, w = (u1 - u0) * k * rep, h = (v1 - v0) * k * (982 / 1600);
    const g = new THREE.PlaneGeometry(w, h); g.translate(0, h / 2, 0);
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, mezcla(u0 - (rep - 1) / 2 * (u1 - u0), u1 + (rep - 1) / 2 * (u1 - u0), uv.getX(i)), 1 - mezcla(v1, v0, uv.getY(i)));
    const m = new THREE.Mesh(g, frag); m.renderOrder = orden; m.position.z = z;
    const b = new THREE.Group(); b.add(m); b.position.z = z; m.position.z = 0; grupo.add(b);
    capas[nombre] = { b, m, z, w, h, borde }; return capas[nombre];
  };
  const fMontes = (fila) => mat(/* glsl */`uniform sampler2D tM; uniform float uNoche, uNiebla; varying vec2 vUv; varying vec3 vW;
    void main(){ vec4 t = texture2D(tM, vUv); vec3 c = tono(t.r, ${fila}.);
      c = mix(c, tono(.93, 0.), .16 * smoothstep(.55, .2, vUv.y) * (1. - uNoche));
      float n = uNiebla * smoothstep(.75, .30, vUv.y + (ruido(vUv * vec2(9., 5.)) - .5) * .25); c = mix(c, tono(.97, 0.), n);
      gl_FragColor = vec4(c, t.a); }`, { tM: { value: montes } }, { side: THREE.DoubleSide });
  // recorte: 1 = árboles de la izquierda, 2 = cardones y árbol derecho, 3 = viñedo
  const fFrente = (corte) => mat(/* glsl */`uniform sampler2D tF, tT; uniform float uVerde, uNoche; varying vec2 vUv; varying vec3 vW;
    float linea(float x){ return x < .36 ? 2. : x < .48 ? mix(.939, .866, (x-.36)/.12) : x < .62 ? mix(.866, .838, (x-.48)/.14) : x < .87 ? mix(.838, .818, (x-.62)/.25) : mix(.818, .731, (x-.87)/.13); }
    void main(){ vec4 t = texture2D(tF, vUv); float ti = texture2D(tT, vUv).r; float y = 1. - vUv.y; float l = linea(vUv.x);
      ${corte === 3 ? 'if (y < l - .006) discard; float s = 1.;' : corte === 1 ? 'if (vUv.x > .475 || y > l + .02) discard; float s = 1.;' : 'if (vUv.x < .475 || y > l + .05) discard; float s = 1.;'}
      float L = dot(t.rgb, vec3(.3, .59, .11)); vec3 g = mix(tono(L * .8, 0.), t.rgb, uVerde); g = mix(g, g * vec3(.40, .26, .20) + tono(L, 0.) * .25, uNoche);
      vec3 c = mix(g, tono(t.r, 1.), ti);
      ${corte === 3 ? 't.a *= smoothstep(.36, .47, vUv.x + (ruido(vUv * 60.) - .5) * .05);' : ''}
      gl_FragColor = vec4(c, t.a); }`, { tF: { value: frente }, tT: { value: tinte } }, { side: THREE.DoubleSide });

  capa('lejos', { u0: 0, u1: 1, v0: 0, v1: .55, ancho: 13.2, z: -6.4, orden: 2, rep: 5, frag: fMontes(0) });
  capa('surcos', { u0: .36, u1: 1, v0: .70, v1: 1, ancho: 9, z: -3.4, orden: 5, borde: 'der', frag: fFrente(3) });
  capa('cardones', { u0: .475, u1: 1, v0: .1, v1: .9, ancho: 6.0, z: -2.5, orden: 6, borde: 'der', frag: fFrente(2) });
  capa('arboles', { u0: 0, u1: .475, v0: .5, v1: 1, ancho: 6.6, z: -2.1, orden: 7, borde: 'izq', frag: fFrente(1) });
  capa('vina', { u0: .36, u1: 1, v0: .70, v1: 1, ancho: 7.0, z: -1.5, orden: 8, borde: 'der', frag: fFrente(3) });

  // nombre del varietal que asoma como un sol detrás de la cordillera
  const letras = [0, 1].map(() => {
    const c = document.createElement('canvas'); c.width = 2048; c.height = 512; const t = new THREE.CanvasTexture(c); t.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, .25), mat(/* glsl */`uniform sampler2D tL; uniform float uA; varying vec2 vUv; varying vec3 vW;
      void main(){ float a = texture2D(tL, vUv).a; gl_FragColor = vec4(tono(.30 + .25 * vUv.y, 0.), a * uA); }`, { tL: { value: t }, uA: { value: 1 } }));
    m.position.z = -7.4; m.renderOrder = 1; grupo.add(m); return { c, t, m, txt: null, prop: 1 };
  });
  function escribir(L, txt) {
    if (L.txt === txt) return; L.txt = txt; const g = L.c.getContext('2d'); g.clearRect(0, 0, 2048, 512);
    g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#000'; g.letterSpacing = '18px';
    let s = 420; g.font = `600 ${s}px "Cormorant Garamond"`; s = Math.min(420, s * 1960 / g.measureText(txt).width); g.font = `600 ${s}px "Cormorant Garamond"`;
    g.fillText(txt, 1024, 440); L.t.needsUpdate = true;
  }

  const api = {
    grupo, U, capas, letras, piso,
    color(a, b, m) {
      U.uPal.value.set(a, b); U.uMix.value = m;
      U.uCieloA.value = rgb(CIELOS[a]); U.uCieloB.value = rgb(CIELOS[b]); U.uPisoA.value = rgb(PISOS[a]); U.uPisoB.value = rgb(PISOS[b]);
      U.uNoche.value = mezcla(a === 9 ? 1 : 0, b === 9 ? 1 : 0, m);
      U.uVerde.value = mezcla(a === 8 ? .12 : 1, b === 8 ? .12 : 1, m); U.uNiebla.value = mezcla(a === 8 ? 1 : 0, b === 8 ? 1 : 0, m);
    },
    nombres(a, b, k, alto) {     // a se esconde, b asoma
      [[letras[0], a, k * 2], [letras[1], b, (1 - k) * 2]].forEach(([L, txt, q]) => {
        L.m.visible = !!txt && q < 1 && alto > 0; if (!L.m.visible) return; escribir(L, txt); L.m.position.y = mezcla(api.yLetras, 0.2, suaveIn(q)) - (1 - alto) * 4;
      });
    },
    desplegar(p, frente_ = 1) {  // 0 plegado contra la página, 1 de pie
      const o = { lejos: 0, surcos: .25, cardones: .38, arboles: .3, vina: .45 };
      for (const k in capas) {
        const q = rebote(tramo(p, o[k], o[k] + .55)); let f = k === 'lejos' ? q : q * frente_;
        capas[k].b.rotation.x = (1 - f) * Math.PI * .497; capas[k].b.visible = f > .004;
      }
    },
    acomodar(medio, dist, vertical) {  // medio: medio ancho visible en z = 0
      const an = (z) => medio * (dist - z) / dist;
      for (const c of Object.values(capas)) if (c.borde) c.b.position.x = c.borde === 'der' ? an(c.z) * 1.09 - c.w / 2 : -an(c.z) * 1.09 + c.w / 2;
      capas.lejos.m.position.x = vertical ? 2.4 : .55;
      const w = Math.min(an(-7.4) * (vertical ? 1.8 : 1.52), 11); for (const L of letras) { L.m.scale.set(w, w, 1); L.m.position.x = vertical ? 0 : an(-7.4) * .13; }
      api.yLetras = vertical ? 3.7 : 4.15;
    },
    yLetras: 4.15,
  };
  const suaveIn = (x) => x * x;
  return api;
}
