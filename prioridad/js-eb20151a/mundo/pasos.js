// Cómo se pasa de un vino al siguiente. Cada paso recibe k (0 → 1, atado al scroll), las botellas que se van (A) y las que llegan (B).
// Una botella es { x, y, z, rx, ry, rz, s, v, centro, corte }: posición de la base, giros, tamaño, si se ve, si gira sobre su centro
// (y no sobre la base) y por dónde está cortada. e: medio (medio ancho visible), alto (alto visible), vertical.
import { tramo, suave, mezcla, limitar } from './recursos.js';
const sale = (x) => 1 - (1 - x) ** 3, entra = (x) => x * x * x;
const pique = (x) => { const n = 7.5625, d = 2.75; if (x < 1 / d) return n * x * x; if (x < 2 / d) return n * (x -= 1.5 / d) * x + .75; if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + .9375; return n * (x -= 2.625 / d) * x + .984375; };
const pasada = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2);      // se pasa un poco y vuelve

export const PASOS = {
  // un remolino de fruta se la traga y de ahí sale la otra
  remolino(k, A, B) { const u = tramo(k, 0, .54), w = tramo(k, .44, 1); A.forEach((a) => { a.centro = true; a.ry += u * u * 15; a.y += u * u * 1.2; a.rz = u * u * .7; a.s *= 1 - entra(u); a.v = u < 1; }); B.forEach((b) => { b.centro = true; b.ry -= (1 - sale(w)) * 15; b.y += (1 - sale(w)) * 1.2; b.rz = -(1 - sale(w)) * .7; b.s *= Math.max(.001, pasada(w)); b.v = w > 0; }); },
  // se va haciendo la rueda, de punta a punta, como una naranja que cae de la mesa; la otra entra igual y frena parada
  rodar(k, A, B, e) { const q = (o, u, lado) => { const d = e.medio + 2.6; o.centro = true; o.rz = -lado * u * 6.2832; o.x += lado * u * d; o.y += -Math.abs(Math.sin(u * 6.2832)) * 1.05; }; A.forEach((a) => { const u = entra(tramo(k, .02, .64)); q(a, u, -1); a.v = u < 1; }); B.forEach((b) => { const u = 1 - sale(tramo(k, .34, 1)); q(b, u, 1); b.v = k > .34; }); },
  // el vino llena la pantalla; cuando baja, ya es otro
  ola(k, A, B) { A.forEach((a) => { a.y += suave(tramo(k, .1, .5)) * .9; a.rz = Math.sin(k * 16) * .12 * tramo(k, .1, .4); a.v = k < .5; }); B.forEach((b) => { b.y += (1 - suave(tramo(k, .5, .9))) * .9; b.rz = Math.sin(k * 16) * .12 * (1 - tramo(k, .55, .95)); b.v = k >= .5; }); },
  // cae desde arriba, pica, y del golpe la otra se va como un dominó
  caida(k, A, B, e) { const g = tramo(k, .40, 1); A.forEach((a) => { const t = entra(tramo(g, 0, .55)); a.rz = 1.5 * t; a.x -= .5 * t + sale(tramo(g, .3, 1)) * (e.medio + 3.2); a.y += .30 * t; a.v = g < 1; }); B.forEach((b) => { const c = tramo(k, .12, .92); b.y += (1 - pique(c)) * (e.alto + 1.4); b.rz = Math.sin(c * 20) * .09 * (1 - c); b.v = c > 0; }); },
  // bailan: una da la vuelta por adelante y la otra por detrás
  baile(k, A, B, e) { const w = suave(k) * Math.PI, r = Math.min(2.5, e.medio * .72); const o = (b, t) => { b.x += Math.sin(t) * r; b.z += (Math.cos(t) - 1) * 2.1; }; A.forEach((a) => { o(a, w); a.ry += k * 6.2832; a.s *= 1 - .5 * tramo(k, .72, 1); a.v = k < .985; }); B.forEach((b) => { o(b, w + Math.PI); b.ry -= (1 - k) * 6.2832; b.s *= .5 + .5 * tramo(k, 0, .28); b.v = k > .015; }); },
  // un aro de luz la recorre y la transforma en otra
  aro(k, A, B, e) { const c = tramo(k, .08, .92); A.forEach((a) => { a.ry += k * 6.2832; a.corte = [c, 0]; a.v = c < 1; }); B.forEach((b) => { b.ry += (k - 1) * 6.2832; b.corte = [c, 1]; b.v = c > 0; }); e.aro = c; },
  // la cámara la atraviesa y la siguiente viene desde lejos
  atraviesa(k, A, B, e) { const u = entra(tramo(k, 0, .7)); A.forEach((a) => { a.z += u * (e.d - .4); a.x += suave(tramo(k, .12, .7)) * 1.5; a.ry -= u * 2.4; a.v = k < .7; }); B.forEach((b) => { const w = sale(tramo(k, .12, 1)); b.z -= (1 - w) * 42; b.x -= (1 - w) * 5; b.ry += (1 - w) * 9; b.y += Math.sin(w * Math.PI) * .7; b.v = k > .12; }); },
  // tornado: sube girando hasta perderse; la otra baja por el mismo lugar
  tornado(k, A, B, e) { const u = entra(tramo(k, 0, .6)), w = tramo(k, .36, 1); A.forEach((a) => { a.y += u * (e.alto + 1); a.ry += u * 26; a.x += Math.sin(u * 13) * u * .9; a.rz = Math.sin(u * 13) * .25 * u; a.v = u < 1; }); B.forEach((b) => { const q = 1 - sale(w); b.y += q * (e.alto + 1); b.ry -= q * 26; b.x += Math.sin(q * 13) * q * .9; b.rz = Math.sin(q * 13) * .25 * q; b.v = w > 0; }); },
  // entra hamacándose como un péndulo y de un golpe saca a la que estaba
  pendulo(k, A, B, e) { const w = tramo(k, .05, 1), L = 7.5, an = Math.cos(w * Math.PI * 2.5) * (1 - w) ** 1.5 * -1.25; B.forEach((b) => { b.x += Math.sin(an) * L; b.y += L - Math.cos(an) * L; b.rz = an; b.v = w > 0; }); const g = tramo(k, .22, .72); A.forEach((a) => { a.centro = true; a.x += sale(g) * (e.medio + 3.5); a.y += Math.sin(g * Math.PI * .8) * 1.9; a.rz = -g * 9; a.v = g < 1; }); },
  // saltan y se cruzan en el aire dando una vuelta entera
  voltereta(k, A, B, e) { const u = tramo(k, 0, .78), w = tramo(k, .20, 1), arco = (x) => 4 * x * (1 - x); A.forEach((a) => { a.centro = true; a.x -= u * u * (e.medio + 1.6); a.y += arco(u) * .75; a.rx = -u * 6.2832; a.z -= u * 1.5; a.v = u < 1; }); B.forEach((b) => { const q = 1 - w; b.centro = true; b.x += q * q * (e.medio + 1.6); b.y += arco(w) * .75; b.rx = q * 6.2832; b.z += q * .8; b.v = w > 0; }); },
  // se sube la montaña: todo baja y las de Altura llegan desde arriba, planeando
  subida(k, A, B, e) { A.forEach((a) => { const u = entra(tramo(k, 0, .66)); a.y -= u * (e.alto + 2.4); a.rz = u * .2; a.v = u < 1; }); B.forEach((b, i) => { const w = tramo(k, .22 + i * .12, .88 + i * .12), q = 1 - sale(w); b.y += q * (e.alto + 2); b.x += Math.sin(q * 5 + i * 2) * q * 1.3; b.rz = Math.sin(q * 5 + i * 2) * .22 * q; b.v = w > 0; }); },
  // se abren como un telón; al fondo, de noche, espera el Single Vineyard
  telon(k, A, B, e) { const u = suave(tramo(k, .05, .8)); A.forEach((a, i) => { const l = i < A.length / 2 ? -1 : 1; a.x += l * u * (e.medio + 1.2); a.ry += l * u * 1.5; a.z += u * 1.6; a.v = u < 1; }); B.forEach((b) => { const w = sale(tramo(k, .18, 1)); b.z -= (1 - w) * 15; b.ry += (1 - w) * 6.2832; b.v = k > .1; }); },
  // llegan en fila, una atrás de la otra, y frenan inclinándose
  fila(k, A, B, e) { A.forEach((a) => { const u = entra(tramo(k, 0, .5)); a.x -= u * (e.medio + 2.5); a.rz = -.22 * tramo(k, 0, .15) * (1 - tramo(k, .3, .5)); a.v = u < 1; }); B.forEach((b, i) => { const w = tramo(k, .22 + i * .13, .72 + i * .13), q = 1 - sale(w); b.x += q * (e.medio * 2 + 3); b.rz = Math.sin(tramo(w, .55, 1) * Math.PI) * -.20 + q * .14; b.ry += q * 7; b.v = w > 0; }); },
  // bolos: los Pecado entran deslizándose y no dejan una en pie
  bolos(k, A, B, e) { const g = tramo(k, .34, 1); A.forEach((a, i) => { const l = i - (A.length - 1) / 2 || .25; a.centro = g > 0; a.x += l * sale(g) * (e.medio + 2) * 1.1; a.y += Math.sin(g * Math.PI * .75) * (2.2 + (i % 2) * .9) - entra(g) * 2; a.z -= sale(g) * 3; a.rz = -l * g * 8; a.rx = -g * (4 + i); a.v = g < 1; }); B.forEach((b, i) => { const w = sale(tramo(k, .04 + i * .05, .74 + i * .05)); b.z += (1 - w) * (e.d + 1); b.x += (i ? 1 : -1) * (1 - w) * .4; b.ry += (1 - w) * (i ? -5 : 5); b.rz = Math.sin(tramo(k, .55, 1) * 15 + i) * .07 * (1 - tramo(k, .6, 1)); b.v = k > .04; }); },
};
// qué paso lleva a cada vino o grupo (la clave es la que llega). Si falta alguno, se van turnando.
export const LLEGA = { 'quara-fresco-durazno': 'remolino', 'quara-fresco-naranja': 'rodar', 'quara-malbec': 'ola', 'quara-cabernet-sauvignon': 'caida', 'quara-merlot': 'baile', 'quara-syrah': 'aro', 'quara-tannat': 'atraviesa', 'quara-torrontes': 'tornado', 'quara-rosado': 'pendulo', 'quara-blanco-dulce': 'voltereta', 'Quara Altura': 'subida', 'Quara Single Vineyard': 'telon', 'Cuesta del Solar': 'fila', Pecado: 'bolos' };
const TURNO = Object.keys(PASOS); export const pasoDe = (clave, i) => LLEGA[clave] ?? TURNO[i % TURNO.length];
