// Las frutas de cada Quara Fresco: fotos reales recortadas (herramientas/frutas.py; créditos en README). Saltan de la caja con la botella
// y quedan dando vueltas alrededor: unas pasan por delante y otras por detrás.
import * as THREE from '../vendor/three.module.min.js';
import { textura, CHICO, suave, tramo } from './recursos.js';

// nombre · x, y, z respecto del cuello de la botella · tamaño
const PUESTOS = {
  durazno: [['durazno-b', -1.14, .62, .55, .62], ['durazno-c', 1.20, .86, -.35, .54], ['durazno-b', 1.42, -.42, .62, .48], ['durazno-c', -.66, 1.34, -.8, .34], ['durazno-b', -1.62, -.72, -.5, .42], ['durazno-b', .78, 1.42, -.9, .30], ['hoja', -1.58, .22, -.8, .40], ['hoja', 1.74, .34, .1, .44], ['hoja', .34, 1.56, .5, .28], ['hoja', -.95, -.35, .9, .34]],
  frutos: [['frutos-mitad', -1.12, .68, .55, .66], ['frutos-mora', 1.18, .92, -.35, .50], ['frutos-frambuesa2', 1.42, -.38, .62, .46], ['frutos-arandano', .74, 1.36, .3, .24], ['frutos-arandano2', -1.58, -.10, -.4, .27], ['frutos-frutilla', -.60, 1.42, -.8, .44], ['frutos-mora', -1.45, -.85, .5, .42], ['frutos-frambuesa', 1.74, .42, -.7, .36], ['frutos-arandano', 1.05, .12, .95, .21], ['frutos-lado', 1.66, -.95, -.3, .46], ['frutos-frambuesa3', -1.76, .52, -.8, .32], ['hoja', .30, 1.62, -.3, .30]],
  naranja: [['naranja-rodaja', -1.14, .66, .55, .62], ['naranja-media', 1.20, .90, -.35, .56], ['naranja-entera', 1.42, -.42, .62, .52], ['naranja-rodaja', .80, 1.40, -.9, .34], ['naranja-media', -1.60, -.72, -.5, .46], ['naranja-entera', -.68, 1.38, -.6, .32], ['hoja', -1.58, .18, -.8, .40], ['hoja', 1.74, .36, .1, .44], ['hoja', .34, 1.56, .5, .28], ['naranja-media', -.98, -.42, .9, .30]],
};
// una fruta grande y fuera de foco, muy cerca de la cámara
const CERCA = { durazno: ['durazno-c', 'hoja'], frutos: ['frutos-mitad', 'frutos-frambuesa2'], naranja: ['naranja-media', 'naranja-rodaja'] };
const geo = new THREE.PlaneGeometry(1, 1);

function desenfocar(t) {       // desenfoque parejo en cualquier navegador: muchas copias corridas, en dos pasadas
  const i = t.image, L = 256, k = Math.min((L * .64) / i.width, (L * .64) / i.height), w = i.width * k, h = i.height * k; let o = document.createElement('canvas'); o.width = o.height = L; o.getContext('2d').drawImage(i, (L - w) / 2, (L - h) / 2, w, h);
  for (const r of [11, 6, 3]) { const c = document.createElement('canvas'); c.width = c.height = L; const g = c.getContext('2d'), n = 20; for (let j = 0; j < n; j++) { g.globalAlpha = 1 / (j + 1); const a = j * 2.39996, q = r * Math.sqrt((j + .5) / n); g.drawImage(o, Math.cos(a) * q, Math.sin(a) * q); } o = c; }
  const x = new THREE.CanvasTexture(o); x.colorSpace = THREE.SRGBColorSpace; return x;
}

export async function crearFrutas(clave) {
  const nombres = [...new Set([...PUESTOS[clave].map((p) => p[0]), ...CERCA[clave]])], T = Object.fromEntries(await Promise.all(nombres.map(async (n) => [n, await textura(`img/frutas/${n}${CHICO ? '-m' : ''}.webp`, { srgb: true })])));
  const grupo = new THREE.Group(), prop = (t) => t.image.width / t.image.height, mat = {};
  const una = (n) => (mat[n] ??= new THREE.MeshBasicMaterial({ map: T[n], transparent: true, alphaTest: .3, side: THREE.DoubleSide }));
  const piezas = PUESTOS[clave].slice(0, CHICO ? 9 : 99).map(([n, x, y, z, s], i) => { const m = new THREE.Mesh(geo, una(n)), a = prop(T[n]); m.renderOrder = 30; grupo.add(m); return { m, x, y, z, w: s * Math.sqrt(a), h: s / Math.sqrt(a), f: i * 2.399 }; });
  const cerca = CERCA[clave].map((n, i) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: desenfocar(T[n]), transparent: true, depthTest: false, depthWrite: false })); m.renderOrder = 60 + i; grupo.add(m); return { m, a: 1 }; });
  return {
    grupo, texturas: Object.values(T),
    // a: 0 guardadas en la caja, 1 en el aire · giro: vuelta acumulada por el scroll · boca y centro en unidades de escena
    mover(a, giro, t, boca, centro, esc, medio, vertical, px) {
      grupo.visible = a > .004; if (!grupo.visible) return; const an = vertical ? .74 : 1;
      piezas.forEach(({ m, x, y, z, w, h, f }, i) => {
        const k = tramo(a, i * .028, i * .028 + .62), e = 1 - (1 - k) ** 3, v = giro * .9 + t * .10, c = Math.cos(v), s = Math.sin(v), X = (x * c + z * 1.25 * s) * an, Z = -x * .62 * s + z * c;
        const X2 = X + Math.sign(X || 1) * Math.max(0, .62 - Math.abs(X)) * (Z > 0 ? .9 : .25);                       // al pasar por delante esquiva la etiqueta
        m.position.set(boca.x + (centro.x + X2 * esc - boca.x) * e + Math.sin(t * .5 + f) * .04, boca.y + (centro.y + (y * (vertical ? 1 : .70) - (vertical ? 0 : .10)) * esc - boca.y) * e + Math.sin(k * Math.PI) * .55 + Math.sin(t * .8 + f * 1.7) * .055, centro.z + Z * esc * e + .02 * i + px * .02 * Z);
        m.rotation.set(Math.sin(v * 1.1 + f) * .34, Math.sin(v * .9 + f * 2) * .42, Math.sin(f) * .7 + Math.sin(t * .45 + f) * .16 + giro * .5 * (i % 2 ? 1 : -1) + (1 - e) * 5);
        const q = .15 + .85 * Math.min(1, e * 1.25); m.scale.set(w * esc * q, h * esc * q, 1); m.visible = k > 0;
      });
      cerca.forEach(({ m, a: p }, i) => { const e = suave(tramo(a, .25, 1)), l = i ? 1 : -1; m.visible = e > .01 && !vertical; m.material.opacity = e * .92; const s = 1.25;
        m.position.set(l * medio * (vertical ? .60 : .57) + (1 - e) * l * 1.4 + px * -.10, (i ? 1.15 : .75) - (giro - 2.6) * .28 * l + Math.sin(t * .35 + i * 2) * .06, 3.1); m.rotation.z = giro * .7 * l + Math.sin(t * .3 + i) * .1 + i; m.scale.set(s * Math.sqrt(p), s / Math.sqrt(p), 1); });
    },
  };
}
