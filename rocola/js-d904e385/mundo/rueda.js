// La rocola: los 19 vinos uno al lado del otro formando un círculo, sobre un plato de madera que gira.
// El que se señala sobresale; las flechas (o arrastrar) hacen girar el plato.
import * as THREE from '../vendor/three.module.min.js';
import { crearBotella, ALTO } from './botella.js';
import { textura, limitar, mezcla, suave, tramo, CHICO } from './recursos.js';

const TAU = Math.PI * 2;
export const cubrir = (tex) => new THREE.ShaderMaterial({ uniforms: { t: { value: tex }, r: { value: 1 }, c: { value: new THREE.Vector2(.5, .5) }, z: { value: 1 }, luz: { value: 1 } }, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, .9999, 1.); }',
  // foto de fondo que cubre toda la pantalla (r: proporción pantalla/foto · c: centro · z: acercamiento). Abajo puede pasarse del borde: ahí la tapan la mesa o el piso
  fragmentShader: 'uniform sampler2D t; uniform float r, z, luz; uniform vec2 c; varying vec2 v; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } void main(){ vec2 q = (v - .5) / z; if (r > 1.) q.y /= r; else q.x *= r; vec2 m = .5 / z * (r > 1. ? vec2(1., 1. / r) : vec2(r, 1.)); q += vec2(clamp(c.x, m.x, 1. - m.x), min(c.y, 1. - m.y)); vec3 k = texture2D(t, q).rgb * luz; gl_FragColor = vec4(k + (h(gl_FragCoord.xy) - .5) * .012, 1.); }' });

export async function crearRueda(R, { ids, metas, dorso, sombras, fotos }) {
  const N = ids.length, PASO = TAU / N, RAD = 4.55, grupo = new THREE.Group(), plato = new THREE.Group(); grupo.add(plato);
  const [roble, mesa, lejos] = await Promise.all([textura('img/real/roble.webp', { srgb: true, repetir: true }), textura('img/real/mesa.webp', { srgb: true, repetir: true }), textura(`img/real/vina-lejos${CHICO ? '-m' : ''}.webp`)]); for (const t of [roble, mesa]) t.wrapT = THREE.RepeatWrapping;
  const fondo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), cubrir(lejos)); fondo.frustumCulled = false; fondo.renderOrder = -10; grupo.add(fondo);
  // ---- plato y mesa
  const rp = RAD + 1.0, tapa = new THREE.CircleGeometry(rp - .06, 128), ut = tapa.attributes.uv, pt = tapa.attributes.position, q0 = tapa.attributes.position.count; for (let i = 0; i < q0; i++) ut.setXY(i, pt.getX(i) / 9 + .5, pt.getY(i) / 9 + .5);
  const mp = new THREE.MeshStandardMaterial({ map: roble, color: '#dcbd9b', roughness: .55 }), disco = new THREE.Mesh(tapa, mp); disco.rotation.x = -Math.PI / 2; disco.receiveShadow = sombras; plato.add(disco);
  const rc = roble.clone(); rc.repeat.set(9, .12); rc.needsUpdate = true; const canto = new THREE.Mesh(new THREE.LatheGeometry([[rp - .05, -.36], [rp, -.30], [rp, -.07], [rp - .02, -.02], [rp - .065, 0]].map((p) => new THREE.Vector2(...p)), 128), new THREE.MeshStandardMaterial({ map: rc, color: '#c9a37c', roughness: .6, side: THREE.DoubleSide })); plato.add(canto);
  const mt = mesa.clone(); mt.repeat.set(5, 3.4); mt.needsUpdate = true; const tabla = new THREE.Mesh(new THREE.BoxGeometry(60, .5, 30), new THREE.MeshStandardMaterial({ map: mt, color: '#b9a08c', roughness: .72 })); tabla.position.set(0, -.37 - .25, 5.5); tabla.receiveShadow = sombras; grupo.add(tabla);
  const halo = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), q = g.createRadialGradient(128, 128, 70, 128, 128, 126); q.addColorStop(0, 'rgba(20,9,6,.85)'); q.addColorStop(.42, 'rgba(20,9,6,.55)'); q.addColorStop(1, 'rgba(20,9,6,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(rp * 2.9, rp * 2.9), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(.35, -.365, .35); grupo.add(m); return m; })(); halo.renderOrder = 1;
  const botellas = new Array(N), E = ids.map(() => ({ k: 0, v: 0, ry: 0, rx: 0 })), capa2 = (o) => o.traverse((x) => x.layers.set(2));
  const cargar = Promise.all(ids.map(async (id, i) => { const b = await crearBotella(id, metas[id], { chica: true }); b.sombra.scale.set(.62, .72, 1); b.malla.castShadow = sombras; botellas[i] = b; capa2(b.grupo); grupo.add(b.grupo); for (const k of ['tVidrio', 'tEtiqueta']) R.initTexture(b.u[k].value); }));
  // sin sombras calculadas (celular y equipos lentos): cada botella lleva la suya, apoyada en la madera y alargada hacia el lado contrario al sol
  const largas = sombras ? null : (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#1c0b06'; g.globalAlpha = .075; for (let i = 0; i < 46; i++) { const r = 11 * Math.sqrt((i + .5) / 46), w = i * 2.39996; g.setTransform(1, 0, 0, 1, Math.cos(w) * r, Math.sin(w) * r); g.beginPath(); g.moveTo(32, 500); g.lineTo(32, 230); g.quadraticCurveTo(34, 160, 52, 140); g.lineTo(52, 42); g.lineTo(76, 42); g.lineTo(76, 140); g.quadraticCurveTo(94, 160, 96, 230); g.lineTo(96, 500); g.closePath(); g.fill(); } g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; const d = g.createLinearGradient(0, 0, 0, 512); d.addColorStop(0, 'rgba(0,0,0,.05)'); d.addColorStop(.5, 'rgba(0,0,0,.42)'); d.addColorStop(1, 'rgba(0,0,0,.78)'); g.fillStyle = d; g.fillRect(0, 0, 128, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }), q = new THREE.PlaneGeometry(1.15, 2.7); q.translate(0, 1.18, 0); q.rotateX(-Math.PI / 2); return ids.map(() => { const x = new THREE.Mesh(q, m); x.rotation.y = -1.12; x.position.y = .012; x.renderOrder = 3; x.layers.set(2); grupo.add(x); return x; }); })();
  const apoyo = sombras ? null : (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), d = g.createRadialGradient(64, 64, 22, 64, 64, 62); d.addColorStop(0, 'rgba(18,7,4,.95)'); d.addColorStop(.42, 'rgba(18,7,4,.62)'); d.addColorStop(1, 'rgba(18,7,4,0)'); g.fillStyle = d; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }), q = new THREE.PlaneGeometry(1.42, 1.42); q.rotateX(-Math.PI / 2); return ids.map(() => { const x = new THREE.Mesh(q, m); x.position.y = .016; x.renderOrder = 4; x.layers.set(2); grupo.add(x); return x; }); })();
  // equipos lentos: las botellas que no sobresalen son su foto oficial, siempre de frente (se ven igual y casi no cuestan)
  let planas = null; const aplanar = () => { if (planas) return; planas = ids.map((id, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, alphaTest: .4 })); m.visible = false; m.scale.setScalar(.0001); m.layers.set(2); m.renderOrder = 6; grupo.add(m); textura(fotos[i], { srgb: true }).then((t) => { m.material.map = t; m.material.needsUpdate = true; m.scale.set(ALTO * t.image.width / t.image.height, ALTO, 1); m.userData.lista = true; }); return m; }); };
  const lugar = (i, a) => { const t = a + i * PASO; return [Math.sin(t) * RAD, Math.cos(t) * RAD]; };
  const api = {
    grupo, fondo, botellas, cargar, RAD, PASO, N, ajeno: -1, borde: rp,
    // qué giro deja al vino i adelante, por el camino más corto desde a
    alFrente(i, a) { const m = -i * PASO; return a + Math.atan2(Math.sin(m - a), Math.cos(m - a)); }, adelante: (i, a) => Math.cos(a + i * PASO),
    // ang: giro del plato · sel: la que sobresale (-1 ninguna) · giro/inclina: lo que la movió la mano
    mover(dt, { ang, sel, giro, inclina, px, camara, liviana, vertical }) {
      let vivo = false; if (liviana) aplanar(); else plato.rotation.y = ang; const hay = sel >= 0, cx = camara.position.x, cz = camara.position.z;
      botellas.forEach((b, i) => {
        if (!b) return; const s = E[i], a = i === sel ? 1 : 0, f = a ? 80 : 110, z = a ? 14.5 : 19; s.v += ((a - s.k) * f - s.v * z) * dt; s.k += s.v * dt; if (Math.abs(s.v) + Math.abs(a - s.k) > .002) vivo = true; else s.k = a; const k = Math.max(0, s.k);
        if (a) { s.ry = giro; s.rx = inclina; } else { s.ry += (Math.round(s.ry / TAU) * TAU - s.ry) * (1 - Math.exp(-dt * 9)); s.rx *= Math.exp(-dt * 9); }
        // las vecinas le hacen lugar
        let abre = 0; if (hay && !liviana && i !== sel) { let d = ((i - sel) % N + N) % N; if (d > N / 2) d -= N; abre = Math.sign(d) * .085 * Math.exp(-(Math.abs(d) - 1) * .7) * limitar(E[sel].k); }
        const [x, zz] = lugar(i, ang + abre), X = mezcla(x, x * (vertical ? .42 : .86), k), Z = zz + k * (vertical ? .7 : 1.0) + k * Math.max(0, RAD * (vertical ? .95 : .5) - zz) * (vertical ? .9 : .6), e = mezcla(1, vertical ? 1.42 : 1.10, k), prof = limitar((zz / RAD + 1) / 2);
        if (largas) { const v = k < .5 && api.ajeno !== i, w = 1 - limitar(k * 2); largas[i].visible = v && !liviana; apoyo[i].visible = v; largas[i].position.set(x, .012, zz); largas[i].scale.set(w, 1, w); apoyo[i].position.set(x + .04, .016, zz); apoyo[i].scale.setScalar(w); }
        const p = planas?.[i], pl = liviana && p?.userData.lista && k < .03; if (p) { p.visible = pl && api.ajeno !== i; if (pl) { p.position.set(x, ALTO / 2 - .02, zz); p.rotation.y = Math.atan2(cx - x, cz - zz); p.material.color.setScalar(mezcla(.62, 1, prof)); } } b.ver(api.ajeno !== i && !pl); b.grupo.position.set(X, k * (vertical ? .30 : .20), Z); b.grupo.scale.setScalar(e); b.grupo.rotation.set(s.rx, 0, -X * .012 * k);
        b.malla.rotation.y = s.ry + Math.atan2(cx - X, cz - Z) + Math.sin(ang + i * PASO) * .30 * (1 - k); b.u.uBrillo.value = mezcla(mezcla(.74, .98, prof) * (hay && !liviana ? .88 : 1), 1.05, limitar(k)); b.u.uLuz.value = -.75 + px * .5 + Math.sin(ang + i * PASO) * .4; b.u.uBorde.value = .06; b.sombra.visible = sombras && k < .6; b.sombra.material.opacity = 1;
      });
      return vivo;
    },
    dorso(i, nitida = true) { const b = botellas[i]; if (b && !b.conDorso) { b.conDorso = true; b.dorso(dorso(ids[i])); } if (nitida) b?.nitida(); }, traducir() { botellas.forEach((b) => { if (b) b.conDorso = false; }); },
    visibles: () => ids.filter((_, i) => botellas[i]?.grupo.visible || planas?.[i].visible).length, alto: ALTO,
  };
  return api;
}
