// El recorrido del viñedo ya filmado, para equipos que no pueden dibujarlo en vivo. Son cuadros del mismo modelo 3D.
// En celulares, una toma vertical propia con la mitad de los cuadros y más definición.
const PARADO = matchMedia('(max-width: 760px) and (orientation: portrait)').matches, N = PARADO ? 48 : 96, url = (i) => `img/pelicula/${PARADO ? 'v/' : ''}${String(i).padStart(2, '0')}.webp`;
export function crearPelicula(lienzo) {
  const g = lienzo.getContext('2d', { alpha: true }), cuadros = new Array(N); let W = 0, H = 0, ult = -1, avisar = null;
  const pedir = async (i) => { if (cuadros[i]) return; for (let k = 0; k < 3; k++) try { const b = await (await fetch(url(i))).blob(); cuadros[i] = await createImageBitmap(b); ult = -1; avisar?.(); return; } catch { await new Promise((r) => setTimeout(r, 500)); } };
  // primero pocos cuadros repartidos y después los del medio: enseguida se puede recorrer entera
  const orden = []; for (const s of [16, 8, 4, 2, 1]) for (let i = 0; i < N; i += s) if (!orden.includes(i)) orden.push(i);
  const listo = Promise.all(orden.slice(0, 6).map(pedir));
  listo.then(async () => { const cola = orden.slice(6); await Promise.all([0, 1, 2, 3].map(async () => { while (cola.length) await pedir(cola.shift()); })); });
  const cerca = (i) => { for (let d = 0; d < N; d++) { if (cuadros[i - d]) return i - d; if (cuadros[i + d]) return i + d; } return -1; };
  const pintar = (i) => { const b = cuadros[i], k = Math.max(W / b.width, H / b.height), w = b.width * k, h = b.height * k; g.drawImage(b, (W - w) / 2, (H - h) / 2, w, h); };
  return {
    listo, alCargar(f) { avisar = f; },
    medir(w, h) { const e = Math.min(devicePixelRatio || 1, 2, 1600 / w); W = lienzo.width = Math.round(w * e); H = lienzo.height = Math.round(h * e); ult = -1; },
    dibujar(f, alfa) {
      lienzo.style.opacity = alfa; lienzo.style.visibility = alfa > .004 ? 'visible' : 'hidden'; if (alfa <= .004) return;
      const i = Math.round(Math.min(1, Math.max(0, f)) * (N - 1)), c = cerca(i); if (c < 0 || c === ult) return; ult = c; pintar(c);
    },
  };
}
