// Botella 3D armada con la foto oficial.
// El vidrio y la cápsula se leen según el ángulo de la cámara (los reflejos quedan quietos al girar)
// y la etiqueta según el ángulo del cilindro (gira con la botella). De frente es idéntica a la foto.
import * as THREE from '../vendor/three.module.min.js';
import { textura, CHICO } from './recursos.js';

export const ALTO = 3.1;

const vert = /* glsl */`
  varying vec3 vP; varying float vV; varying vec3 vCam; varying vec3 vN;
  void main(){
    vP = position; vV = uv.y; vN = normal;
    vCam = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;
const frag = /* glsl */`
  precision highp float;
  uniform sampler2D tVidrio, tEtiqueta, tDorso;
  uniform vec2 uRectD;
  uniform vec4 uRect;      // etiqueta v0,v1 · cápsula v0,v1
  uniform float uCorte, uLado;
  uniform float uAtlas, uLuz, uBrillo, uBorde, uDorso, uAlfa;
  varying vec3 vP; varying float vV; varying vec3 vCam; varying vec3 vN;
  const float PI = 3.14159265;
  float lado(float a){ return .80 + .20 * pow(max(cos(a), 0.), .6); }
  void main(){
    if (uCorte > 0. && (uLado > .5 ? vV > uCorte : vV < uCorte)) discard;
    float th = atan(vP.x, vP.z);
    float cam = atan(vCam.x, vCam.z);
    float ph = th - cam; ph = atan(sin(ph), cos(ph));
    float s = clamp(sin(ph), -1., 1.);
    float h = vV;                                   // 0 arriba, 1 base
    vec3 col = texture2D(tVidrio, vec2(s * .5 + .5, 1. - h)).rgb;
    float gloss = pow(max(cos(ph - uLuz), 0.), 90.);
    float cuerpo = smoothstep(.24, .34, h);
    col += gloss * .16 * mix(.8, 1., cuerpo);
    // etiqueta y texto de la cápsula
    float u = th / PI + .5;
    float v1 = (h - uRect.x) / (uRect.y - uRect.x);
    float v2 = (h - uRect.z) / (uRect.w - uRect.z);
    vec4 e1 = texture2D(tEtiqueta, vec2(u, 1. - clamp(v1, 0., 1.) * uAtlas));
    vec4 e2 = texture2D(tEtiqueta, vec2(u, 1. - (uAtlas + clamp(v2, 0., 1.) * (1. - uAtlas))));
    float d1 = step(0., v1) * step(v1, 1.) * step(abs(th), PI * .5) * e1.a;
    float d2 = step(0., v2) * step(v2, 1.) * step(abs(th), PI * .5) * e2.a * step(uAtlas, .999);
    float luz = lado(ph) / lado(th);
    col = mix(col, e1.rgb * mix(1., luz, .85) + gloss * .07, d1);
    col = mix(col, e2.rgb, d2);
    // contraetiqueta digital con la ficha
    float tb = atan(-vP.x, -vP.z);
    float vd = (h - uRectD.x) / (uRectD.y - uRectD.x); vec2 ub = vec2(tb / 2.4 + .5, 1. - vd);
    vec4 b = texture2D(tDorso, clamp(ub, 0., 1.));
    float db = uDorso * step(0., vd) * step(vd, 1.) * (1. - smoothstep(1.185, 1.2, abs(tb))) * b.a;
    col = mix(col, b.rgb * lado(ph) + gloss * .06, db);
    float fr = pow(1. - abs(cos(ph)), 3.);
    col = col * uBrillo + uBorde * fr * vec3(.85, .62, .32) * (1. - d1 * .7);
    if (uCorte > 0. && gl_FrontFacing) col *= .38;
    gl_FragColor = vec4(col, uAlfa);
  }`;

function dibujarDorso(d, t, aspecto) {
  const W = 760, H = Math.round(W / aspecto), c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#f6f0e4'; g.beginPath(); g.roundRect(0, 0, W, H, 10); g.fill();
  g.strokeStyle = d.color; g.lineWidth = 3; g.strokeRect(22, 22, W - 44, H - 44);
  g.fillStyle = '#4a1c24'; g.textAlign = 'center';
  g.font = '700 46px "Alegreya SC"'; g.fillText(d.nombre, W / 2, 104, W - 90);
  g.font = 'italic 400 31px Alegreya'; g.fillStyle = '#6d4148'; if (d.varietal) g.fillText(d.varietal, W / 2, 150, W - 90);
  let y = 176;
  if (d.gancho) { g.font = '700 50px "Cormorant Garamond"'; g.fillStyle = d.color; let q = '', yq = y + 54; for (const p of d.gancho.split(' ')) { if (g.measureText(q + p).width > W - 120) { g.fillText(q.trim(), W / 2, yq); yq += 52; q = ''; } q += p + ' '; } g.fillText(q.trim(), W / 2, yq); y = yq + 6; }
  if (d.datos.length) {
    d.datos.forEach(([k, v], i) => {
      const x = W * (i % 2 ? .72 : .28), yy = y + 62 + Math.floor(i / 2) * 132;
      g.fillStyle = d.color; g.font = '700 58px "Alegreya Sans"'; g.fillText(v, x, yy, 280);
      g.fillStyle = '#4a1c24'; g.font = '500 25px "Alegreya Sans"'; g.fillText(k, x, yy + 34, 300);
    });
    y += 132 * Math.ceil(d.datos.length / 2) + 26;
  }
  // sin análisis, el texto se agranda y ocupa el lugar de los números
  const F = d.datos.length ? 32 : 40, alto = F * 1.28; g.fillStyle = '#4a1c24'; g.font = `400 ${F}px "Alegreya Sans"`; g.textAlign = d.datos.length ? 'left' : 'center';
  const xt = d.datos.length ? 65 : W / 2; let l = '', yy = y + (d.datos.length ? 34 : 70); const tope = H - 104, lin = [];
  for (const p of (d.cata || '').split(' ')) { if (g.measureText(l + p).width > W - 130) { lin.push(l); l = ''; } l += p + ' '; } lin.push(l);
  const caben = Math.max(0, Math.floor((tope - yy) / alto) + 1); if (lin.length > caben) { lin.length = caben; if (caben) lin[caben - 1] = lin[caben - 1].replace(/[ ,.;]+$/, '') + '…'; }
  for (const x of lin) { g.fillText(x.trim(), xt, yy); yy += alto; }
  g.textAlign = 'center'; g.fillStyle = d.color; g.font = '700 28px "Alegreya Sans"'; g.fillText(d.caja, W / 2, H - 52, W - 90);
  t.image = c; t.needsUpdate = true;
}

// chica: usa la etiqueta liviana (en la rocola entran 19 a la vez); nitida() carga después la grande.
export async function crearBotella(id, meta, { chica = CHICO } = {}) {
  const [v, e] = await Promise.all([
    textura(`img/tex/${id}-vidrio.webp`),
    textura(`img/tex/${id}-etiqueta${chica ? '-m' : ''}.webp`),
  ]);
  const pts = meta.perfil.map(([h, r]) => new THREE.Vector2(Math.max(r, .0005) * ALTO, (1 - h) * ALTO));
  // Tapa y base cerradas: se repite la primera y la última altura con radio 0.
  const tope = pts[0].clone(); tope.x = 0; const base = pts.at(-1).clone(); base.x = 0;
  const hs = [0, ...meta.perfil.map((p) => p[0]), 1];
  const seg = 72, geo = new THREE.LatheGeometry([tope, ...pts, base], seg);
  const uv = geo.attributes.uv; const n = hs.length;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), hs[i % n]);
  const td = new THREE.CanvasTexture(document.createElement('canvas')); td.anisotropy = 8; td.colorSpace = THREE.NoColorSpace;
  // el dorso ocupa la misma altura que la etiqueta (con un mínimo para que entren los datos)
  const d1 = meta.etiqueta[1], d0 = Math.min(meta.etiqueta[0] + .012, d1 - .36), rm = meta.perfil.reduce((m, p) => Math.max(m, p[1]), 0), aspecto = (2.4 * rm) / (d1 - d0);
  const mat = new THREE.ShaderMaterial({
    vertexShader: vert, fragmentShader: frag, side: THREE.DoubleSide,
    uniforms: {
      tVidrio: { value: v }, tEtiqueta: { value: e }, tDorso: { value: td },
      uRect: { value: new THREE.Vector4(...meta.etiqueta, ...(meta.capsula || [2, 3])) },
      uRectD: { value: new THREE.Vector2(d0, d1) }, uAtlas: { value: meta.atlas }, uLuz: { value: -.7 }, uBrillo: { value: 1 }, uBorde: { value: 0 }, uDorso: { value: 0 }, uAlfa: { value: 1 }, uCorte: { value: 0 }, uLado: { value: 0 },
    },
  });
  const malla = new THREE.Mesh(geo, mat);
  const grupo = new THREE.Group(); grupo.add(malla);
  const sombra = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.5), sombraMat()); sombra.rotation.x = -Math.PI / 2; sombra.position.set(.18, .004, .02); sombra.renderOrder = 20;
  grupo.add(sombra);
  // ---- descorche: la parte de arriba de la cápsula (o la tapa a rosca) se separa del cuerpo; debajo aparece el corcho
  const CORTE = .056, rosca = /torrontes$|rosado|blanco-dulce$|fresco/.test(id) && !/cuesta|pecado/.test(id), yc = (1 - CORTE) * ALTO, rc = (meta.perfil.find(([h]) => h >= CORTE) ?? [0, .045])[1] * ALTO; let ab = null;
  function preparar(color) {
    if (ab) return ab; const mt = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, side: THREE.DoubleSide, uniforms: { ...mat.uniforms, uCorte: { value: CORTE }, uLado: { value: 1 } } });
    const eje = new THREE.Group(), tapa = new THREE.Mesh(geo, mt); tapa.position.y = -yc; eje.position.y = yc; eje.add(tapa);
    const boca = new THREE.Mesh(new THREE.CircleGeometry(rc * .97, 40), new THREE.MeshBasicMaterial({ color: '#150509' })); boca.rotation.x = -Math.PI / 2; boca.position.y = yc - .004;
    const aro = new THREE.Mesh(new THREE.TorusGeometry(rc * .80, rc * .13, 10, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(.55).lerp(new THREE.Color('#d8d2c4'), .35) })); aro.rotation.x = Math.PI / 2; aro.position.y = yc + .003;
    let corcho = null; if (!rosca) { corcho = new THREE.Mesh(new THREE.CylinderGeometry(rc * .66, rc * .62, .42, 28), corchoMat()); corcho.position.y = yc - .21; }
    const todo = new THREE.Group(); todo.add(eje, boca, aro); if (corcho) todo.add(corcho); malla.add(todo); return (ab = { todo, eje, corcho });
  }
  return {
    id, grupo, malla, sombra, rosca,
    boca: () => malla.localToWorld(new THREE.Vector3(0, yc, 0)),
    // k: 0 cerrada · hasta 1 el corcho sube haciendo fuerza · más de 1 ya salió volando (segundos de vuelo)
    destapar(k, color, vuelo = 0) {
      const a = preparar(color); a.todo.visible = k > 0; mat.uniforms.uCorte.value = k > 0 ? CORTE : 0; if (k <= 0) return; const v = vuelo;
      if (rosca) { const y = v * 4.6 - v * v * 2.2; a.eje.position.set(v * 1.3, yc + k * k * .11 + y, v * .8); a.eje.rotation.set(v * 6, k * 9 + v * 7, v * -7); return; }
      // primero se va la cápsula hacia un costado; después sube el corcho, haciendo fuerza, y salta
      const c = Math.min(1, k / .34), w = Math.max(0, k - .34) * 1.05 + v, h = Math.max(0, (k - .30) / .70), y = v * 4.4 - v * v * 1.9; a.eje.position.set(w * 1.9, yc + c * c * .07 + w * 1.5 - w * w * 3.4, w * .7); a.eje.rotation.set(w * 4, c * .6, w * -7);
      a.corcho.position.set(v * -.30, yc - .20 + h * h * .29 + y, v * 1.1); a.corcho.rotation.set(v * -6, h * 2.2, v * 8);
    }, u: mat.uniforms,
    dorso(d) { dibujarDorso(d, td, aspecto); mat.uniforms.uDorso.value = 1; },
    ver(x) { grupo.visible = x; },
    nitida() { if (!chica || CHICO || this.pedida) return Promise.resolve(false); this.pedida = true; return textura(`img/tex/${id}-etiqueta.webp`).then((t) => { mat.uniforms.tEtiqueta.value = t; return true; }).catch(() => { this.pedida = false; return false; }); },
  };
}

let _c;
function corchoMat() {
  if (!_c) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 160; const g = c.getContext('2d'); g.fillStyle = '#cfa673'; g.fillRect(0, 0, 256, 160);
    for (let i = 0; i < 900; i++) { const x = (i * 73.7) % 256, y = (i * 41.3 + (i % 7) * 13) % 160, r = .5 + (i % 5) * .5; g.fillStyle = ['#b88a56', '#e0bd8d', '#8f6438', '#d8b27f'][i % 4]; g.globalAlpha = .55; g.beginPath(); g.ellipse(x, y, r * 1.9, r, i, 0, 7); g.fill(); }
    g.globalAlpha = 1; const d = g.createLinearGradient(0, 0, 0, 160); d.addColorStop(.72, 'rgba(90,12,34,0)'); d.addColorStop(1, 'rgba(90,12,34,.85)'); g.fillStyle = d; g.fillRect(0, 0, 256, 160);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; _c = new THREE.MeshLambertMaterial({ map: t });
  }
  return _c;
}
let _s;
export function sombraMat() {
  if (!_s) {
    const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
    const r = g.createRadialGradient(64, 64, 4, 64, 64, 62); r.addColorStop(0, 'rgba(50,18,18,.62)'); r.addColorStop(.35, 'rgba(50,18,18,.30)'); r.addColorStop(1, 'rgba(50,18,18,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    _s = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false });
  }
  return _s;
}
