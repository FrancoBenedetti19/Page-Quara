// Cajas de cartón y pallet. Las caras tienen el diseño de las cajas de la bodega (herramientas/cajas.py; las de Fresco, de la foto oficial).
import * as THREE from '../vendor/three.module.min.js';
import { textura } from './recursos.js';
import { sombraMat } from './botella.js';

export const H = 3.3, W = H * .778, D = H * .519;
export const carasDe = (n) => Promise.all([textura(`img/cajas/${n}-frente.webp`, { srgb: true }), textura(`img/cajas/${n}-lado.webp`, { srgb: true })]);
// borde del cartón corrugado: papel, onda, papel
const onda = (() => { let t; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = 256; c.height = 16; const g = c.getContext('2d'); g.fillStyle = '#5d4128'; g.fillRect(0, 0, 256, 16); g.strokeStyle = '#d0a679'; g.lineWidth = 2; g.beginPath(); for (let x = 0; x <= 256; x++) g.lineTo(x, 8 + Math.sin(x / 256 * Math.PI * 24) * 5); g.stroke(); g.fillStyle = '#c99e70'; g.fillRect(0, 0, 256, 2.5); g.fillRect(0, 13.5, 256, 2.5); t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.repeat.set(3, 1); t.colorSpace = THREE.SRGBColorSpace; return t; }; })();

export function crearCaja([tf, tl], carton, noche) {
  const L = (o) => new THREE.MeshStandardMaterial({ roughness: .94, ...o }), tc = carton.clone(); tc.repeat.set(1, 1); tc.needsUpdate = true;
  const mf = L({ map: tf }), ml = L({ map: tl }), mk = L({ map: tc }), mi = L({ map: tc, color: '#c2a183', side: THREE.BackSide }), mo = L({ map: onda() });
  const g = new THREE.Group(), G = .055, cara = (w, h, m, x, z, ry) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); q.position.set(x, h / 2, z); q.rotation.y = ry; g.add(q); const r = new THREE.Mesh(q.geometry, mi); r.position.copy(q.position); r.rotation.copy(q.rotation); g.add(r); };
  cara(W, H, mf, 0, D / 2, 0); cara(W, H, mf, 0, -D / 2, Math.PI); cara(D, H, ml, W / 2, 0, Math.PI / 2); cara(D, H, ml, -W / 2, 0, -Math.PI / 2);
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(W, D), mk); piso.rotation.x = -Math.PI / 2; piso.position.y = .01; g.add(piso);
  // separadores entre las botellas
  const separa = new THREE.Group(), ms = L({ map: tc, color: '#cfae8d', side: THREE.DoubleSide }); g.add(separa); for (const x of [-.4, .4]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(D - .04, 2.1), ms); q.rotation.y = Math.PI / 2; q.position.set(x, 1.06, 0); separa.add(q); } { const q = new THREE.Mesh(new THREE.PlaneGeometry(W - .04, 2.1), ms); q.position.y = 1.06; separa.add(q); }
  // solapas con espesor: bisagra en el borde superior
  const solapas = [], solapa = (w, l, x, z, ry, y) => { const b = new THREE.Group(); b.position.set(x, H + y, z); b.rotation.y = ry; const e = new THREE.Group(); b.add(e); const q = new THREE.Mesh(new THREE.BoxGeometry(w - .03, l, G), [mo, mo, mo, mo, mk, mk]); q.position.set(0, l / 2, -G / 2); e.add(q); g.add(b); solapas.push(e); };
  solapa(D, W * .42, W / 2, 0, Math.PI / 2, 0); solapa(D, W * .42, -W / 2, 0, -Math.PI / 2, 0); solapa(W, D / 2, 0, D / 2, 0, G + .005); solapa(W, D / 2, 0, -D / 2, Math.PI, G + .005);
  const s = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.9, D * 2.3), sombraMat()); s.rotation.x = -Math.PI / 2; s.position.set(.25, .015, .1); s.renderOrder = 20; g.add(s);
  const tono = (n) => { for (const m of [mk]) m.color.set(n ? '#3a2f2e' : '#ffffff'); }; tono(noche);
  return {
    grupo: g, sombra: s, separa, mats: { mf, ml, mk },
    vestir([f, l], n) { mf.map = f; ml.map = l; tono(n); },      // cambia el arte sin rehacer la caja (el pallet comparte los materiales)
    cerrar(p) { const a = [Math.min(1, p * 2), Math.min(1, p * 2), Math.max(0, p * 2 - 1), Math.max(0, p * 2 - 1)]; solapas.forEach((e, i) => { e.rotation.x = 2.35 - a[i] * (2.35 + Math.PI / 2); }); },      // 0 abierta de par en par, 1 cerrada
  };
}

// Pallet de madera con la cantidad real de cajas por piso.
export function crearPallet(mats, porPiso, pisos, tablas) {
  const g = new THREE.Group(), geo = new THREE.BoxGeometry(W * .992, H * .994, D * .992), col = porPiso % 5 || porPiso === 20 ? 4 : 5, fil = porPiso / col, cp = Math.floor((col - 1) / 2), m = new THREE.InstancedMesh(geo, [mats.ml, mats.ml, mats.mk, mats.mk, mats.mf, mats.mf], porPiso * pisos);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; g.add(m); const an = col * W, pr = fil * D, maderas = [];
  let n = 0; const tabla = (w, h, d, x, y, z) => { const t = tablas.clone(), largo = Math.max(w, d), ancho = Math.min(w, d); t.repeat.set(largo / 9, ancho / 9 * .9); t.offset.set((n * .37) % 1, (n * .061 + .012) % 1); t.needsUpdate = true; n++; const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ map: t, color: ['#f0d6b4', '#e2c49e', '#ead0ab'][n % 3], roughness: .95 })); if (d > w) { const u = q.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i), u.getX(i)); } q.position.set(x, y, z); g.add(q); maderas.push(q); };
  for (let i = 0; i < 7; i++) tabla(an / 8.6, .11, pr, -an / 2 + an * (i + .5) / 7, -.06, 0); for (let i = 0; i < 3; i++) { tabla(an, .10, .75, 0, -.165, (i - 1) * (pr / 2 - .4)); tabla(an, .09, .75, 0, -.505, (i - 1) * (pr / 2 - .4)); for (let j = 0; j < 3; j++) tabla(1.1, .25, .72, (j - 1) * (an / 2 - .58), -.34, (i - 1) * (pr / 2 - .4)); }
  const s = new THREE.Mesh(new THREE.PlaneGeometry(an * 1.5, pr * 1.6), sombraMat()); s.rotation.x = -Math.PI / 2; s.position.set(.6, -.53, .5); s.renderOrder = 20; g.add(s);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), K = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), az = (i, k) => ((Math.sin(i * 127.1 + k * 311.7) * 43758.5453) % 1);
  const ancla = new THREE.Vector3(-an / 2 + W * (cp + .5), 0, pr / 2 - D / 2);      // la caja protagonista es la del frente, piso 0, columna central
  return {
    grupo: g, ancla, alto: H * pisos, ancho: an, hondo: pr, sombra: s, total: porPiso * pisos,
    // se arma piso por piso; ninguna caja queda perfectamente alineada
    armar(p, conProta = false) {
      let i = 0; for (let y = 0; y < pisos; y++) for (let f = 0; f < fil; f++) for (let c = 0; c < col; c++, i++) {
        const prota = !conProta && y === 0 && f === fil - 1 && c === cp, t0 = y / pisos * .84 + (f * col + c) / porPiso * .10, q = Math.min(1, Math.max(0, (p - t0) / .075)), e = 1 - (1 - q) ** 3, k = prota || q <= 0 ? .0001 : 1;
        P.set(-an / 2 + W * (c + .5) + az(i, 1) * .022, H * (y + .5) + (1 - e) * 1.9, -pr / 2 + D * (f + .5) + az(i, 2) * .03); Q.setFromAxisAngle(Y, az(i, 3) * .012); K.setScalar(k); m.setMatrixAt(i, M.compose(P, Q, K));
      } m.instanceMatrix.needsUpdate = true;
    },
  };
}
