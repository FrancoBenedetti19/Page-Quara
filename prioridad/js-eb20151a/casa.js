// La bodega: el grabado del logo, sobre papel, se acomoda encima de la foto del mismo edificio y se vuelve real a medida que se baja.
const limitar = (x) => Math.min(1, Math.max(0, x)), tramo = (x, a, b) => limitar((x - a) / (b - a)), suave = (x) => x * x * (3 - 2 * x), mezcla = (a, b, t) => a + (b - a) * t;
const FOTO = 2048 / 1152, DIBUJO = 1165 / 577, TORRE = [.376, .325], EN_DIBUJO = [.553, .055], ANCHO = .66;      // dónde está la torre en la foto y en el dibujo, y cuánto ocupa el dibujo sobre la foto

export function crearCasa(casa, quieto) {
  const $ = (s) => casa.querySelector(s), foto = $('.casa-foto'), grab = $('.casa-grabado'), papel = $('.casa-papel'), txt = $('.casa-txt'), fotos = [...casa.querySelectorAll('.casa-fotos figure')]; let W = 0, H = 0, F = null, A = null, B = null, ult = -1;
  function medir() {
    W = casa.clientWidth; H = $('.casa-fijo').clientHeight; const w = Math.max(W, H * FOTO), h = w / FOTO, x = Math.min(0, Math.max(W - w, W / 2 - w * (W < H ? .45 : .5))), y = (H - h) * .4; F = { x, y, w, h };
    const g = w * ANCHO; B = { x: x + w * TORRE[0] - g * EN_DIBUJO[0], y: y + h * TORRE[1] - g / DIBUJO * EN_DIBUJO[1], w: g }; const a = Math.min(W * (W < H ? .94 : .66), H * .74 * DIBUJO); A = { x: (W - a) / 2, y: (H - a / DIBUJO) / 2 + H * .02, w: a };
    foto.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`; grab.style.width = `${g}px`; grab.style.height = `${g / DIBUJO}px`; ult = -1; mover();
  }
  function mover() {
    const r = casa.getBoundingClientRect(); if (r.top > innerHeight || r.bottom < 0 || !r.height) return; const largo = $('.casa-pista').offsetHeight - H, p = quieto ? 1 : limitar(-r.top / Math.max(1, largo)); 
    if (p !== ult) { ult = p; const k = suave(tramo(p, .04, .55)), v = suave(tramo(p, .24, .66)), e = mezcla(A.w, B.w, k) / B.w; grab.style.transform = `translate(${mezcla(A.x, B.x, k)}px, ${mezcla(A.y, B.y, k)}px) scale(${e})`; grab.style.opacity = 1 - tramo(p, .42, .74); papel.style.opacity = 1 - v; foto.style.transform = `scale(${1 + .05 * (1 - tramo(p, .2, 1))})`; txt.style.setProperty('--v', suave(tramo(p, .56, .82))); }
    if (!quieto) for (const f of fotos) { const q = f.getBoundingClientRect(), u = (q.top + q.height / 2 - innerHeight / 2) / innerHeight; if (Math.abs(u) < 1.2) f.firstElementChild.style.setProperty('--u', u.toFixed(3)); }
  }
  addEventListener('scroll', mover, { passive: true }); new ResizeObserver(medir).observe(casa); medir();
}
