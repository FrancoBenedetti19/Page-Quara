// El guanaco dorado del Single Vineyard, en volumen y con movimiento: camina, frena junto a la botella y se queda respirando.
// Sale del contorno y el relieve de la imagen oficial; las articulaciones se doblan en el sombreador.
import * as THREE from '../vendor/three.module.min.js';
import { SVGLoader } from '../vendor/SVGLoader.js';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';
import { TessellateModifier } from '../vendor/TessellateModifier.js';
import { textura } from './recursos.js';

// Coordenadas del dibujo (1311 × 1581). Cada pieza gira alrededor de su articulación; `s` va creciendo hacia la punta.
const huesos = /* glsl */`
  attribute vec2 aO; uniform vec4 uPatas; uniform vec4 uCuerpo; uniform float uOreja, uPar; uniform vec3 uCentro; varying vec2 vO; varying float vSombra;
  float gAng = 0.;
  vec2 girar(vec2 p, vec2 c, float a){ float s = sin(a), k = cos(a); p -= c; return c + vec2(p.x * k - p.y * s, p.x * s + p.y * k); }
  void hueso(inout vec2 p, vec2 c, float a, float w){ p = girar(p, c, a * w); gAng += a * w; }
  vec2 armar(vec2 o){ vec2 p = o; bool frente = o.x > 720.; float pierna = smoothstep(900., 1060., o.y);
    if (o.y > 880.) { if (frente) { hueso(p, vec2(880., 1160.), uPatas.y, smoothstep(1100., 1240., o.y)); hueso(p, vec2(882., 930.), uPatas.x, pierna); }
      else if (o.x > 300. || o.y > 1010.) { hueso(p, vec2(430., 1060.), uPatas.w, smoothstep(1000., 1170., o.y)); hueso(p, vec2(380., 930.), uPatas.z, pierna); } }
    if (o.x < 330. && o.y > 800. && o.y < 1040.) hueso(p, vec2(312., 850.), uCuerpo.z, smoothstep(325., 288., o.x));
    if (o.x < 400. && o.y < 790.) hueso(p, vec2(372., 770.), uCuerpo.z * -.6, smoothstep(780., 700., o.y));
    if (o.y < 780. && o.x > 760.) { if (o.y < 310. && o.x < 960.) hueso(p, vec2(880., 305.), uOreja, smoothstep(305., 240., o.y));
      bool barba = o.x > 965. && o.y > 480. && o.y < 640.; if (barba) hueso(p, vec2(1005., 505.), uCuerpo.z * .8, smoothstep(505., 560., o.y));
      hueso(p, vec2(880., 480.), uCuerpo.y, barba ? 1. : smoothstep(560., 440., o.y)); hueso(p, vec2(880., 770.), uCuerpo.x, barba ? .95 : smoothstep(775., 520., o.y)); }
    p.y += uCuerpo.w; return p; }`;

export async function crearGuanaco(renderer) {
  const [svg, t] = await Promise.all([new SVGLoader().loadAsync('img/logos/silueta.svg'), textura('img/logos/guanaco-dorado.webp', { srgb: true })]);
  const pm = new THREE.PMREMGenerator(renderer), env = pm.fromScene(new RoomEnvironment(), .03).texture;
  const formas = svg.paths.flatMap((p) => SVGLoader.createShapes(p)).filter((s) => s.getLength() > 900);
  let g = new THREE.ExtrudeGeometry(formas, { depth: 70, bevelEnabled: true, bevelThickness: 16, bevelSize: 9, bevelOffset: -9, bevelSegments: 4, curveSegments: 8 });
  g = new TessellateModifier(46, 5).modify(g);                                                  // caras chicas, para que doble sin quebrarse
  g.computeBoundingBox(); const p = g.attributes.position, uv = g.attributes.uv, aO = new Float32Array(p.count * 2), c = g.boundingBox.getCenter(new THREE.Vector3()), k = 1 / (g.boundingBox.max.y - g.boundingBox.min.y);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); aO[i * 2] = x; aO[i * 2 + 1] = y; uv.setXY(i, x / 1311, 1 - y / 1581); p.setXYZ(i, (x - c.x) * k, -(y - c.y) * k, (p.getZ(i) - c.z) * k); }
  g.setAttribute('aO', new THREE.BufferAttribute(aO, 2));
  for (const at of Object.values(g.attributes)) { const s = at.itemSize, a = at.array; for (let i = 0; i < a.length; i += 3 * s) for (let j = 0; j < s; j++) [a[i + j], a[i + s + j]] = [a[i + s + j], a[i + j]]; }
  g.computeVertexNormals();
  const comun = { uCuerpo: { value: new THREE.Vector4() }, uOreja: { value: 0 }, uCentro: { value: new THREE.Vector3(c.x, c.y, k) }, uDestello: { value: -1 } };
  const oro = (par) => {           // par 1: las dos patas del otro lado, un poco más oscuras
    const u = { ...comun, uPatas: { value: new THREE.Vector4() }, uPar: { value: par } };
    const m = new THREE.MeshStandardMaterial({ map: t, color: par ? '#a88546' : '#ffe2ad', metalness: .82, roughness: .30, envMap: env, envMapIntensity: par ? .8 : 1.5, emissive: '#4a2c0a', emissiveIntensity: par ? .15 : .35 });
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u);
      s.vertexShader = huesos + '\n' + s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n vec2 pg = armar(aO); vO = aO; objectNormal.xy = mat2(cos(-gAng), sin(-gAng), -sin(-gAng), cos(-gAng)) * objectNormal.xy;').replace('#include <begin_vertex>', 'vec3 transformed = vec3((pg.x - uCentro.x) * uCentro.z, -(pg.y - uCentro.y) * uCentro.z, position.z);');
      s.fragmentShader = 'uniform float uPar, uDestello; varying vec2 vO;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if (uPar > .5 && (vO.y < 905. || (vO.x < 318. && vO.y < 1020.))) discard;').replace('#include <opaque_fragment>', 'float ds = exp(-pow((vO.x + (1581. - vO.y) * .45 - uDestello) / 70., 2.)); outgoingLight += vec3(1., .82, .48) * ds * .75;\n#include <opaque_fragment>');
    };
    m.customProgramCacheKey = () => 'guanaco'; const malla = new THREE.Mesh(g, m); malla.frustumCulled = false; return { malla, u };
  };
  const A = oro(0), B = oro(1), gr = new THREE.Group(); B.malla.position.z = -.085; gr.add(A.malla, B.malla);
  return {
    grupo: gr, malla: A.malla, oro: A.malla.material,
    // fase: avance del paso · paso: 0 quieto, 1 caminando · t: segundos · gesto: 0 mira al frente, 1 baja la cabeza hacia la botella
    mover(fase, paso, t, gesto) {
      const pata = (f) => [Math.sin(f) * .36 * paso, Math.max(0, Math.cos(f)) * .50 * paso], [a1, k1] = pata(fase), [a2, k2] = pata(fase + Math.PI), r = 1 - paso;
      A.u.uPatas.value.set(a1, k1, a2 * .9, k2 * .9); B.u.uPatas.value.set(a2 - .05 * r, k2, a1 * .9 + .10 * r, k1 * .9);
      const parpadeo = Math.max(0, Math.sin(t * 1.9)) ** 24;
      comun.uCuerpo.value.set(Math.sin(fase * 2 + .6) * .055 * paso + Math.sin(t * .8) * .018 * r + gesto * .13, Math.sin(fase * 2 + 1.4) * .06 * paso + Math.sin(t * .62 + 1) * .035 * r + gesto * .15, Math.sin(fase * 2) * .20 * paso + Math.sin(t * 2.3) * .16 * (r * .5 + .5 * parpadeo), -Math.abs(Math.sin(fase)) * 20 * paso - Math.sin(t * 1.1) * 3 * r);
      comun.uOreja.value = -.28 * parpadeo + Math.sin(fase * 2) * .09 * paso; comun.uDestello.value = ((t * 330 + fase * 60) % 3600) - 300;
    },
  };
}
