// El final de la portada: lo que haya en pantalla se abre como una mancha de vino y deja ver la etiqueta.
import * as THREE from '../vendor/three.module.min.js';

export function crearMancha() {
  const rt = new THREE.WebGLRenderTarget(4, 4, { samples: 4, colorSpace: THREE.NoColorSpace }), U = { tE: { value: rt.texture }, uDis: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) } };
  const pase = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); let W = 4, H = 4;
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform sampler2D tE; uniform float uDis; uniform vec2 uRes; varying vec2 vUv; float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float ruido(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
      float fbm(vec2 p){ float v = 0., a = .5; mat2 r = mat2(.8, -.6, .6, .8); for (int i = 0; i < 6; i++){ v += a * ruido(p); p = r * p * 2.03 + 17.; a *= .5; } return v; }
      void main(){ vec2 a = vec2(uRes.x / uRes.y, 1.); vec2 w = vUv * a * 2.; float n = fbm(w + 1.4 * vec2(fbm(w + 3.), fbm(w + 9.))); float d = length((vUv - .5) * a);
        float k = d * .95 + n * .55 - uDis * (length(a) * .5 + .70) + .07; float q = smoothstep(0., .035, k); vec3 c = texture2D(tE, vUv).rgb;
        c = mix(vec3(.36, .05, .16), c, smoothstep(.0, .20, k)); gl_FragColor = vec4(c, q * mix(.72, 1., smoothstep(.03, .10, k))); }` }));
  q.frustumCulled = false; pase.add(q);
  return {
    medir(w, h) { W = Math.round(w); H = Math.round(h); U.uRes.value.set(W, H); },
    dibujar(R, dis, escena) {
      if (dis >= 1) return; if (dis <= 0) { R.clearDepth(); escena(); return; }
      if (rt.width !== W || rt.height !== H) rt.setSize(W, H); U.uDis.value = dis; R.setRenderTarget(rt); R.clear(); escena(); R.setRenderTarget(null); R.render(pase, cam);
    },
  };
}
