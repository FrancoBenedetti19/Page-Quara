// El vino que llena la pantalla al descorchar y después baja. Lienzo 2D liviano: tres olas del color de ese vino.
export function crearOla(lienzo) {
  const g = lienzo.getContext('2d'); let id = 0;
  const tono = (h, k) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return `rgb(${c.map((v) => Math.round(k < 1 ? v * k : v + (255 - v) * (k - 1))).join()})`; };
  const claro = (h) => parseInt(h.slice(3, 5), 16) > 110;
  function pintar(nivel, t, color, fuerza) {       // nivel 0 vacío, 1 lleno
    const W = lienzo.width, H = lienzo.height; g.clearRect(0, 0, W, H); if (nivel <= .001) return;
    [[1.30, .10, 1.15, 0], [1, .045, 1, 1.7], [.72, 0, claro(color) ? .95 : .86, 3.1]].forEach(([l, alto, k, f], i) => {
      const y0 = H * (1.10 - nivel * 1.42 - alto * (1 - nivel)), a = H * (.055 * fuerza + .010) * (1 - i * .18); g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= W + 14; x += 14) { const u = x / W; g.lineTo(x, y0 + Math.sin(u * 6.2 * l + t * 5.2 + f) * a + Math.sin(u * 13 * l - t * 7.4 + f * 2) * a * .42 + (u - .5) ** 2 * H * .16 * fuerza); }
      g.lineTo(W, H); g.closePath(); const d = g.createLinearGradient(0, y0, 0, H); d.addColorStop(0, tono(color, k * 1.10)); d.addColorStop(.35, tono(color, k)); d.addColorStop(1, tono(color, k * (claro(color) ? .84 : .62))); g.fillStyle = d; g.globalAlpha = i === 2 ? 1 : .82; g.fill(); g.globalAlpha = 1;
      if (i === 2) { g.strokeStyle = 'rgba(255,255,255,.34)'; g.lineWidth = Math.max(1.5, H * .003); g.stroke(); }
    });
    for (let j = 0; j < 26; j++) { const q = (j * .618 + t * (.16 + (j % 5) * .05)) % 1, x = ((j * 97) % 101) / 101 * W, y = H - q * H * nivel * 1.05, r = H * (.003 + (j % 4) * .0022); g.beginPath(); g.arc(x + Math.sin(t * 3 + j) * 9, y, r, 0, 7); g.fillStyle = 'rgba(255,255,255,.16)'; g.fill(); }
  }
  const correr = (a, b, ms, color, curva) => new Promise((r) => { const n = ++id, e = Math.min(1, 1280 / innerWidth); lienzo.width = Math.round(innerWidth * e); lienzo.height = Math.round(innerHeight * e); lienzo.style.visibility = 'visible'; const t0 = performance.now();
    (function f() { if (n !== id) return r(); const u = Math.min(1, (performance.now() - t0) / ms); pintar(a + (b - a) * curva(u), t0 / 1000 % 60 + u * ms / 1000, color, Math.sin(Math.PI * Math.min(1, u * 1.05)) * .9 + .1); if (u < 1) requestAnimationFrame(f); else { if (b === 0) lienzo.style.visibility = 'hidden'; r(); } })(); });
  return { llenar: (c, ms = 620) => correr(0, 1, ms, c, (u) => 1 - (1 - u) ** 2.2), vaciar: (c, ms = 950) => correr(1, 0, ms, c, (u) => u * u * (3 - 2 * u)), quitar() { id++; lienzo.style.visibility = 'hidden'; } };
}
