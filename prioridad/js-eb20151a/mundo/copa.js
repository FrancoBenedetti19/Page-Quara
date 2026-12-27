// Copa de vino en volumen: cristal con reflejos de estudio y el vino que sube con el color de cada uno.
import * as THREE from '../vendor/three.module.min.js';

// perfil interior del cáliz: [radio, altura]; el pie y la base van aparte
const CALIZ = [[0, 0], [.10, .012], [.24, .07], [.38, .18], [.485, .33], [.54, .50], [.548, .66], [.52, .86], [.475, 1.06], [.435, 1.22]];
const curva = new THREE.SplineCurve(CALIZ.map((p) => new THREE.Vector2(...p))), PTS = curva.getPoints(70), PIE = .92;
const radio = (y) => { for (let i = 1; i < PTS.length; i++) if (PTS[i].y >= y) { const a = PTS[i - 1], b = PTS[i]; return a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y || 1); } return PTS.at(-1).x; };
const VERT = 'varying vec3 vN, vV, vP; void main(){ vP = position; vec4 p = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }';

export function crearCopa() {
  const g = new THREE.Group(), U = { c: { value: new THREE.Color('#6d0f2e') }, n: { value: 0 }, claro: { value: 0 }, t: { value: 0 }, m: { value: 0 }, alfa: { value: 1 } };
  const vidrio = (lado) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: lado, uniforms: U, vertexShader: VERT, fragmentShader: `uniform float alfa; varying vec3 vN, vV, vP; void main(){ vec3 n = normalize(vN) * (gl_FrontFacing ? 1. : -1.); float f = 1. - abs(dot(n, vV)); float borde = pow(f, 3.4);
      float ventana = smoothstep(.03, .0, abs(n.x + .56) - .055) * smoothstep(-.35, .1, n.y + .3) * .62 + smoothstep(.02, .0, abs(n.x - .72) - .025) * .34; float a = borde * .58 + ventana * ${lado === THREE.BackSide ? '.22' : '.92'} + .012;
      vec3 c = mix(vec3(.60, .47, .43), vec3(1.), clamp(ventana * 1.6 + pow(f, 10.) * .8, 0., 1.)); gl_FragColor = vec4(c, a * alfa); }` });
  const p2 = PTS.map((p) => new THREE.Vector2(p.x + .012, p.y + PIE)), geo = new THREE.LatheGeometry(p2, 72);
  const pie = new THREE.LatheGeometry([[.43, .012], [.425, .026], [.30, .045], [.12, .085], [.050, .16], [.036, .30], [.034, .55], [.042, .76], [.075, .87], [.12, PIE + .02]].map((p) => new THREE.Vector2(...p)), 56);
  // el vino: el mismo cáliz recortado al nivel, más la superficie
  const vino = new THREE.Mesh(new THREE.LatheGeometry(PTS.map((p) => new THREE.Vector2(Math.max(0, p.x - .012), p.y + .008)), 72), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, transparent: true, vertexShader: VERT,
    fragmentShader: `uniform vec3 c; uniform float n, claro, m, t, alfa; varying vec3 vN, vV, vP; void main(){ float ang = atan(vP.z, vP.x), ola = sin(ang * 2. + t * 5.) * .012 * m; if (vP.y > n + ola || n < .004) discard; float f = abs(dot(normalize(vN), vV)); float h = clamp(vP.y / max(n, .02), 0., 1.);
      vec3 hondo = c * mix(.26, .80, claro), luz = mix(c * 1.18 + vec3(.05, .004, .012), c * 1.12 + .10, claro); vec3 k = mix(luz, hondo, smoothstep(.15, .95, f) * (1. - .35 * h)); k += pow(1. - f, 3.) * c * mix(.38, .7, claro); k += vec3(1., .85, .75) * smoothstep(.035, 0., abs(normalize(vN).x + .55)) * .16; k = mix(k, vec3(1., .965, .86), claro * .30 * (1. - smoothstep(.2, .0, c.g - c.b) * .8)); gl_FragColor = vec4(k, mix(.985, .74, claro) * alfa); }` }));
  vino.position.y = PIE; const cara = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.ShaderMaterial({ uniforms: U, transparent: true, side: THREE.DoubleSide, vertexShader: 'varying vec2 q; uniform float t, m; void main(){ q = position.xy; vec3 p = position; p.z += sin(atan(q.y, q.x) * 2. - t * 5.) * .014 * m * length(q); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }',
    fragmentShader: 'uniform vec3 c; uniform float claro, m, t, alfa; varying vec2 q; void main(){ float r = length(q); vec3 k = mix(c * mix(.42, .95, claro), c * mix(1.30, 1.55, claro) + vec3(.09, .03, .035), smoothstep(.80, 1., r)); k += .16 * m * smoothstep(.06, 0., abs(sin(r * 13. - t * 9.)) * .5) * (1. - r); k += .10 * smoothstep(.5, 0., length(q - vec2(-.35, .3))); k = mix(k, vec3(1., .965, .86), claro * .30 * (1. - smoothstep(.2, .0, c.g - c.b) * .8)); gl_FragColor = vec4(k, mix(1., .82, claro) * alfa); }' })); cara.rotation.x = -Math.PI / 2;
  const atras = new THREE.Mesh(geo, vidrio(THREE.BackSide)), frente = new THREE.Mesh(geo, vidrio(THREE.FrontSide)), tallo = new THREE.Mesh(pie, vidrio(THREE.FrontSide)), labio = new THREE.Mesh(new THREE.TorusGeometry(PTS.at(-1).x + .012, .008, 8, 72), new THREE.MeshBasicMaterial({ color: '#fffaf2', transparent: true, opacity: .75 })); labio.rotation.x = Math.PI / 2; labio.position.y = PIE + PTS.at(-1).y;
  [atras, vino, cara, tallo, frente, labio].forEach((m, i) => { m.renderOrder = 34 + i; g.add(m); });
  return { grupo: g, alto: PIE + 1.22, U,
    // nivel 0 vacía · 1 servida · m: cuánto se mueve
    servir(nivel, m, t, color, claro) { const n = nivel * .56; U.c.value.copy(color); U.claro.value = claro; U.n.value = n; U.t.value = t; U.m.value = m; vino.visible = cara.visible = nivel > .05; cara.position.y = PIE + n; const r = Math.max(.01, radio(n) - .014); cara.scale.set(r, r, 1); },
    superficie: (nivel) => PIE + nivel * .56 };
}
