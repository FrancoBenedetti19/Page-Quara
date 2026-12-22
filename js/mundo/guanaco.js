// El guanaco dorado del Single Vineyard, en volumen: contorno y relieve de la imagen oficial.
import * as THREE from '../vendor/three.module.min.js';
import { SVGLoader } from '../vendor/SVGLoader.js';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';
import { textura } from './recursos.js';

export async function crearGuanaco(renderer) {
  const [svg, t] = await Promise.all([new SVGLoader().loadAsync('img/logos/silueta.svg'), textura('img/logos/guanaco-dorado.webp', { srgb: true })]);
  const pm = new THREE.PMREMGenerator(renderer), env = pm.fromScene(new RoomEnvironment(), .03).texture;
  const formas = svg.paths.flatMap((p) => SVGLoader.createShapes(p)).filter((s) => s.getLength() > 900);
  const g = new THREE.ExtrudeGeometry(formas, { depth: 70, bevelEnabled: true, bevelThickness: 16, bevelSize: 9, bevelOffset: -9, bevelSegments: 5, curveSegments: 10 });
  g.computeBoundingBox(); const VW = 1311, VH = 1581, uv = g.attributes.uv, p = g.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / VW, 1 - p.getY(i) / VH);
  const c = g.boundingBox.getCenter(new THREE.Vector3()), k = 1 / (g.boundingBox.max.y - g.boundingBox.min.y); g.translate(-c.x, -c.y, -c.z); g.scale(k, -k, k);
  // al invertir Y se invierte el sentido de las caras
  const ix = g.index; if (ix) { const a = ix.array; for (let i = 0; i < a.length; i += 3) [a[i], a[i + 1]] = [a[i + 1], a[i]]; } else for (const at of Object.values(g.attributes)) { const s = at.itemSize, a = at.array; for (let i = 0; i < a.length; i += 3 * s) for (let j = 0; j < s; j++) [a[i + j], a[i + s + j]] = [a[i + s + j], a[i + j]]; }
  g.computeVertexNormals();
  const oro = new THREE.MeshStandardMaterial({ map: t, color: '#ffe2ad', metalness: .82, roughness: .30, envMap: env, envMapIntensity: 1.5, emissive: '#4a2c0a', emissiveIntensity: .35 });
  const m = new THREE.Mesh(g, oro), gr = new THREE.Group(); gr.add(m); return { grupo: gr, malla: m, oro };
}
