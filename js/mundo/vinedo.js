// La foto real del viñedo (portada del portfolio) con relieve: cada punto se aleja según su profundidad,
// los postes son una capa aparte y al final la foto se disuelve en el papel.
import * as THREE from '../vendor/three.module.min.js';
import { textura, CHICO, mezcla, tramo, suave } from './recursos.js';

const PROP = 2400 / 1484, T = .5;
export async function crearVinedo() {
  const [foto, prof, postes] = await Promise.all([textura(`img/foto/vinedo${CHICO ? '-m' : ''}.webp`), textura('img/foto/profundidad.png', { mip: false }), textura('img/foto/postes.webp')]);
  const escena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, .05, 100);
  const U = { tF: { value: foto }, tD: { value: prof }, uDis: { value: 0 }, uPapel: { value: 1 }, uRes: { value: new THREE.Vector2(1, 1) }, uCielo: { value: new THREE.Vector3(.968, .925, .875) } };
  const dis = /* glsl */`uniform float uDis, uPapel; uniform vec2 uRes; uniform vec3 uCielo;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float ruido(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
    float fbm(vec2 p){ float v = 0., a = .5; mat2 r = mat2(.8, -.6, .6, .8); for (int i = 0; i < 6; i++){ v += a * ruido(p); p = r * p * 2.03 + 17.; a *= .5; } return v; }
    float queda(float L){ vec2 q = gl_FragCoord.xy / uRes; vec2 a = vec2(uRes.x/uRes.y, 1.); vec2 w = q * a * 2.2; float n = fbm(w + 1.3 * vec2(fbm(w + 3.), fbm(w + 9.)));
      float d = length((q - vec2(.5,.40))*a); return smoothstep(0., .16, n * .95 + d * .55 + (.5 - L) * .22 - uDis * 1.95 + .12); }
    vec3 papel(vec3 c, float y){ return mix(c, uCielo, smoothstep(.52, .80, y) * .94 * uPapel); }`;
  const fondo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2, 240, 148), new THREE.ShaderMaterial({
    uniforms: U, transparent: true,
    vertexShader: `uniform sampler2D tD; varying vec2 vUv; void main(){ vUv = uv; float d = texture2D(tD, uv).r;
      float z = 1. / mix(1./60., 1./2.3, pow(d, .85)); vec3 p = vec3(position.x * ${(T * PROP).toFixed(4)} * z, position.y * ${T.toFixed(3)} * z, -z);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
    fragmentShader: dis + `uniform sampler2D tF; varying vec2 vUv; void main(){ vec2 q = gl_FragCoord.xy / uRes; vec3 c = texture2D(tF, vUv).rgb;
      c = pow(c, vec3(.94)) * vec3(1.03, 1.0, .95); c = papel(c, q.y); c *= mix(1., .62, smoothstep(.42, 0., q.y)); c += (hash(gl_FragCoord.xy) - .5) * .05;
      gl_FragColor = vec4(c, queda(dot(c, vec3(.33)))); }`,
  })); fondo.frustumCulled = false; escena.add(fondo);
  const z = 1.75, pos = new THREE.Mesh(new THREE.PlaneGeometry(2 * T * PROP * z, 2 * T * z), new THREE.ShaderMaterial({
    uniforms: { ...U, tP: { value: postes } }, transparent: true, depthWrite: false, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: dis + `uniform sampler2D tP; varying vec2 vUv; void main(){ vec4 t = texture2D(tP, vUv); vec2 q = gl_FragCoord.xy / uRes; vec3 c = papel(t.rgb, q.y) * mix(1., .62, smoothstep(.42, 0., q.y)); gl_FragColor = vec4(c + (hash(gl_FragCoord.xy)-.5)*.05, t.a * queda(dot(c, vec3(.33)))); }`,
  })); pos.position.z = -z; pos.renderOrder = 2; escena.add(pos);

  return {
    escena, cam, U,
    medir(a) { const t = Math.min(T, T * PROP / a) * .9; cam.fov = 2 * Math.atan(t) * 180 / Math.PI; cam.aspect = a; cam.updateProjectionMatrix(); this.libre = Math.max(0, T * PROP - t * a); },
    // p: 0 quieto, 1 al final del callejón; mx,my: puntero
    mover(p, mx, my) {
      const k = suave(p), vx = -.164 * T * PROP;   // punto de fuga del callejón
      cam.position.set(mezcla(0, vx * 1.6, k) + mx * .07 * (1 - k), mezcla(0, .02, k) - my * .04 * (1 - k), mezcla(0, -1.3, k));
      cam.rotation.set(0, mezcla(this.libre > .3 ? .1 : 0, -Math.atan(vx) * .35, k), 0);
      U.uDis.value = tramo(p, .52, 1); U.uPapel.value = 1 - .8 * tramo(p, .05, .4); 
    },
  };
}
