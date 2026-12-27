// Carga de texturas compartida, con versión liviana para pantallas chicas.
import * as THREE from '../vendor/three.module.min.js';

export const CHICO = matchMedia('(max-width: 760px)').matches;
const cargador = new THREE.TextureLoader();
const cache = new Map();

export function textura(url, { srgb = false, repetir = false, mip = true } = {}) {
  const k = url + srgb + repetir;
  if (!cache.has(k)) {
    const pedir = () => cargador.loadAsync(url), otra = () => new Promise((r) => setTimeout(r, 700)).then(pedir);
    cache.set(k, pedir().catch(otra).catch(otra).then(async (t) => {
      await t.image?.decode?.().catch(() => {});      // descomprimida fuera del hilo principal: sin tirones al subirla
      t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      if (repetir) t.wrapS = repetir === 'espejo' ? THREE.MirroredRepeatWrapping : THREE.RepeatWrapping;
      t.generateMipmaps = mip;
      t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
      t.anisotropy = 8;
      return t;
    }));
  }
  return cache.get(k);
}

export const limitar = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const tramo = (x, a, b) => limitar((x - a) / (b - a));
export const suave = (x) => x * x * (3 - 2 * x);
export const mezcla = (a, b, t) => a + (b - a) * t;
// Sube y se pasa un poco, como un papel que se despliega.
export const rebote = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2);
