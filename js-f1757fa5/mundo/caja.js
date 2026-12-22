// Cajas reales de Quara Fresco: las caras salen de la foto oficial, rectificadas.
import * as THREE from '../vendor/three.module.min.js';
import { textura } from './recursos.js';
import { sombraMat } from './botella.js';

export const H = 3.3, W = H * .778, D = H * .519;

export async function crearCaja(n) {
  const [tf, tl] = await Promise.all([textura(`img/cajas/${n}-frente.webp`, { srgb: true }), textura(`img/cajas/${n}-lado.webp`, { srgb: true })]);
  // cartón liso: se toma de la franja superior de la cara frontal
  const tk = tf.clone(); tk.repeat.set(.30, .06); tk.offset.set(.04, .93); tk.needsUpdate = true;
  const L = (o) => new THREE.MeshLambertMaterial(o);
  const mf = L({ map: tf }), ml = L({ map: tl }), mk = L({ map: tk, side: THREE.DoubleSide }), mi = L({ color: '#8f6a48', side: THREE.BackSide });
  const g = new THREE.Group();
  const cara = (w, h, m, x, z, ry) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); q.position.set(x, h / 2, z); q.rotation.y = ry; g.add(q); const r = new THREE.Mesh(q.geometry, mi); r.position.copy(q.position); r.rotation.copy(q.rotation); g.add(r); };
  cara(W, H, mf, 0, D / 2, 0); cara(W, H, mf, 0, -D / 2, Math.PI); cara(D, H, ml, W / 2, 0, Math.PI / 2); cara(D, H, ml, -W / 2, 0, -Math.PI / 2);
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(W, D), L({ color: '#8f6a48', side: THREE.DoubleSide })); piso.rotation.x = -Math.PI / 2; piso.position.y = .01; g.add(piso);
  // solapas: bisagra en el borde superior
  const solapas = [];
  const solapa = (w, l, x, z, ry, y) => { const b = new THREE.Group(); b.position.set(x, H + y, z); b.rotation.y = ry; const e = new THREE.Group(); b.add(e); const q = new THREE.Mesh(new THREE.PlaneGeometry(w, l), mk); q.position.y = l / 2; e.add(q); g.add(b); solapas.push(e); };
  solapa(D, W * .42, W / 2, 0, Math.PI / 2, 0); solapa(D, W * .42, -W / 2, 0, -Math.PI / 2, 0);
  solapa(W, D / 2, 0, D / 2, 0, .012); solapa(W, D / 2, 0, -D / 2, Math.PI, .012);
  const s = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.9, D * 2.3), sombraMat()); s.rotation.x = -Math.PI / 2; s.position.set(.25, .003, .1); s.renderOrder = 20; g.add(s);
  return {
    grupo: g, sombra: s, mats: { mf, ml, mk },
    // 0 abierta de par en par, 1 cerrada
    cerrar(p) { const a = [Math.min(1, p * 2), Math.min(1, p * 2), Math.max(0, p * 2 - 1), Math.max(0, p * 2 - 1)]; solapas.forEach((e, i) => { e.rotation.x = 2.35 - a[i] * (2.35 + Math.PI / 2); }); },
  };
}

// Pallet: un piso por vez, con la cantidad real de cajas por piso.
export function crearPallet(mats, porPiso, pisos) {
  const g = new THREE.Group(), geo = new THREE.BoxGeometry(W * .985, H * .985, D * .985);
  const col = porPiso === 20 ? 4 : 5, fil = porPiso / col, m = new THREE.InstancedMesh(geo, [mats.ml, mats.ml, mats.mk, mats.mk, mats.mf, mats.mf], porPiso * pisos);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; g.add(m);
  const madera = new THREE.MeshLambertMaterial({ color: '#b98b58' }), an = col * W, pr = fil * D;
  const tabla = (w, h, d, x, y, z) => { const t = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), madera); t.position.set(x, y, z); g.add(t); };
  for (let i = 0; i < 7; i++) tabla(an / 8.4, .12, pr, -an / 2 + an * (i + .5) / 7, -.06, 0);
  for (let i = 0; i < 3; i++) tabla(an, .42, .34, 0, -.33, -pr / 2 + pr * (.08 + .42 * i));
  const s = new THREE.Mesh(new THREE.PlaneGeometry(an * 1.6, pr * 1.9), sombraMat()); s.rotation.x = -Math.PI / 2; s.position.set(1, -.53, .8); s.renderOrder = 20; g.add(s);
  const M = new THREE.Matrix4();
  // la caja protagonista es la del frente, piso 0, columna central
  const ancla = new THREE.Vector3(0, 0, pr / 2 - D / 2);
  return {
    grupo: g, ancla, alto: H * pisos, ancho: an,
    armar(p) {
      let i = 0; for (let y = 0; y < pisos; y++) for (let f = 0; f < fil; f++) for (let c = 0; c < col; c++, i++) {
        const prota = y === 0 && f === fil - 1 && c === (col - 1) / 2, t0 = y / pisos * .82 + ((c * 7 + f * 3) % porPiso) / porPiso * .10, q = Math.min(1, Math.max(0, (p - t0) / .1)), e = 1 - (1 - q) ** 3;
        const k = prota || q <= 0 ? 0.0001 : 1; M.makeScale(k, k, k); M.setPosition(-an / 2 + W * (c + .5), H * (y + .5) + (1 - e) * 9, -pr / 2 + D * (f + .5)); m.setMatrixAt(i, M);
      } m.instanceMatrix.needsUpdate = true;
    },
  };
}
