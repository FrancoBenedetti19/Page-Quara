// La presentación de un vino, contada al deslizar. Cada dato de la ficha se muestra de una manera distinta:
// el color en una copa que se sirve, los aromas con sus frutas, el análisis en dibujos que se cuentan, la tierra en un corte, la bodega en un tanque y la caja en un pallet.
import { limitar, tramo, suave, mezcla } from './mundo/recursos.js';
import { REPOSO } from './mundo/vitrina.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const N = (s) => (s ? parseFloat(String(s).replace(/\./g, '').replace(',', '.')) : NaN);
const aro = (cx, cy, r, a0, a1) => { const p = (a) => `${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`; return `M${cx} ${cy}L${p(a0)}A${r} ${r} 0 0 1 ${p(a1)}Z`; };

// ---------- los cuatro dibujos del análisis. `llenar(p)` los completa de a poco
function racimo(valor, tono) {        // 100 uvas: se pintan tantas como grados de alcohol
  const filas = [5, 8, 9, 10, 10, 10, 9, 9, 8, 7, 6, 4, 3, 2], r = 6.1, L = []; filas.forEach((n, f) => { for (let i = 0; i < n; i++) L.push([100 + (i - (n - 1) / 2) * r * 1.98 + ((f * 7 + i * 3) % 5 - 2) * .22, 36 + f * r * 1.60]); });
  const orden = L.map((_, i) => i).sort((a, b) => L[b][1] - L[a][1] || L[a][0] - L[b][0]), lleno = new Map(orden.map((k, i) => [k, limitar(valor - i)]));
  const im = (x, y, q, c, x2 = '') => `<image class="${c}" ${x2} href="img/real/uva-${tono}.webp" x="${(x - q).toFixed(1)}" y="${(y - q * 1.06).toFixed(1)}" width="${(q * 2).toFixed(2)}" height="${(q * 2.12).toFixed(2)}"/>`;
  return `<svg viewBox="0 0 200 168" aria-hidden="true"><path class="tallo" d="M100 34C100 20 104 12 112 4"/>${L.map(([x, y], i) => im(x, y, r * 1.12, 'uva') + (lleno.get(i) > 0 ? im(x, y, r * 1.12 * Math.sqrt(lleno.get(i)), 'uva si', `data-n="${orden.indexOf(i)}" data-k="${lleno.get(i).toFixed(3)}"`) : '')).join('')}</svg>`;
}
function rodaja(valor) {        // una rodaja de verdad en 10 partes, una por gramo
  const g = 2 * Math.PI / 10, a0 = -Math.PI / 2, foto = (x) => `<image href="img/frutas/naranja-rodaja.webp" x="20" y="6" width="160" height="156" preserveAspectRatio="none" ${x}/>`; return `<svg viewBox="0 0 200 168" aria-hidden="true"><defs><clipPath id="corte"><path class="abre" data-valor="${valor}" d=""/></clipPath></defs><g class="rod">${foto('')}</g><g clip-path="url(#corte)">${foto('')}</g>${Array.from({ length: 10 }, (_, i) => { const a = a0 + i * g; return `<path class="marca" d="M${(100 + 66 * Math.cos(a)).toFixed(1)} ${(84 + 66 * Math.sin(a)).toFixed(1)}L${(100 + 78 * Math.cos(a)).toFixed(1)} ${(84 + 78 * Math.sin(a)).toFixed(1)}"/>`; }).join('')}</svg>`;
}
const porcion = (v) => aro(100, 84, 90, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(.9999, v / 10)).replace('A90 90 0 0 1', `A90 90 0 ${v > 5 ? 1 : 0} 1`);
function cubitos(valor) {       // 50 lugares, un terrón por gramo
  const c = 10, l = 17.2, L = Array.from({ length: 50 }, (_, i) => [14 + (i % c) * l, 124 - Math.floor(i / c) * l * 1.02]); return `<svg viewBox="0 0 200 168" aria-hidden="true"><defs>${L.map(([x, y], i) => (valor - i > 0 && valor - i < 1 ? `<clipPath id="terron"><rect x="${x - 2}" y="${(y + 18 * (1 - (valor - i))).toFixed(1)}" width="22" height="22"/></clipPath>` : '')).join('')}</defs><path class="mesa" d="M8 146H192"/>${L.map(([x, y], i) => { const k = limitar(valor - i); return k > 0 ? `<g ${k < 1 ? 'clip-path="url(#terron)"' : ''}><image class="cubo si" data-n="${i}" data-k="${k.toFixed(3)}" href="img/real/terron.webp" x="${(x - 1.4).toFixed(1)}" y="${(y + 2).toFixed(1)}" width="19.4" height="17.4"/></g>` : `<rect class="cubo" x="${x + 1}" y="${y + 3}" width="14" height="14" rx="2"/>`; }).join('')}</svg>`;
}
function escala(valor, otros) { // pH: este vino entre los demás de la casa
  const x = (v) => 14 + (v - 3) * 172; return `<svg viewBox="0 0 200 168" aria-hidden="true"><path class="regla" d="M14 104H186"/>${[3, 3.5, 4].map((v) => `<path class="regla" d="M${x(v)} 98v12"/><text x="${x(v)}" y="128">${String(v).replace('.', ',')}</text>`).join('')}${otros.map((o) => `<path class="otro" d="M${x(o.v).toFixed(1)} 90v28"><title>${o.n}: ${o.t}</title></path>`).join('')}<g class="gota" data-x="${x(valor).toFixed(1)}"><path d="M0 101C-3 84 -21 76 -21 56A21 21 0 0 1 21 56C21 76 3 84 0 101Z"/><path class="luz" d="M-11 60C-13 50 -8 44 -2 42"/></g></svg>`;
}


export function crearPresentacion({ dlg, rollo, cont, datos, quieto, vitrina }) {
  let caps = [], ys = 0, vivo = false, D = null, alto = 1, sucio = true;
  const palabras = (s) => s.split(' ').map((x) => `<span class="pal">${x}</span>`).join(' ');
  const cap = (id, largo, html, cls = '') => `<section class="cap c-${id} ${cls}" data-cap="${id}" style="--largo:${largo}"><div class="cap-f">${html}</div></section>`;

  function pintar(d) {
    D = d; const { t, C, v, A } = d, x = (k, o) => d.esc(t('cap.' + k, o)), P = v.paletizado || {}, X = [];
    X.push(cap('portada', 118, `<div class="pres">${d.logo}${d.sub ? `<p class="sublinea">${d.sub}</p>` : ''}<h1 id="ficha-t">${d.titulo}</h1><p class="gancho">${d.gancho}</p><p class="cata">${d.bajada}</p><p class="sigue">${x('baja')}</p></div>`));
    if (C.vista) X.push(cap('copa', 165, `<div class="lado"><p class="etapa">${x('vista')}</p><p class="grande">${palabras(d.esc(C.vista[d.i]))}</p></div>`));
    if (C.aromas.length) X.push(cap('aromas', 165, `<div class="lado"><p class="etapa">${x('nariz')}</p><ul class="olores">${C.aromas.map((a) => `<li>${d.esc(d.aroma(a))}</li>`).join('')}</ul><p class="literal">${d.esc(C.nariz[d.i])}</p></div>`));
    if (C.boca) X.push(cap('boca', 135, `<div class="mar" style="--vino:${C.copa}"><i></i></div><div class="centro"><p class="etapa">${x('boca')}</p><p class="grande">${palabras(d.esc(C.boca[d.i]))}</p></div>`, 'claro' + (d.claro ? ' vino-claro' : '')));
    if (A.alcohol_pct) { const n = (k, dib, val, u, extra = '') => `<figure class="dato d-${k}" role="group" aria-label="${d.esc(t('cap.n_' + k))}: ${d.num(val)}${u}">${dib}<figcaption><b><span class="num" data-final="${d.num(val)}">${d.num(val)}</span><small>${u}</small></b><strong>${x('n_' + k)}</strong><span>${x(k)}</span>${extra}</figcaption></figure>`;
      X.push(cap('numeros', 130, `<h2>${x('numeros')}</h2><div class="datos4">${n('alcohol', racimo(N(A.alcohol_pct), d.uva), A.alcohol_pct, ' %')}${n('acidez', rodaja(N(A.acidez_total_gl)), A.acidez_total_gl, ' g/l')}${n('azucar', cubitos(N(A.azucar_residual_gl)), A.azucar_residual_gl, ' g/l')}${n('ph', escala(N(A.ph), d.otrosPh), A.ph, '')}</div>`, 'opaco')); }
    if (C.vendimia) X.push(cap('vina', C.suelo ? 190 : 130, `<div class="paisaje-v"><img src="img/real/vina.webp" srcset="img/real/vina-m.webp 1300w, img/real/vina.webp 2400w" sizes="max(100vw, 162vh)" alt=""><i class="noche-v"></i><i class="sol-v"></i>${C.vendimia === 'lluvia' ? '<i class="lluvia-v"></i>' : ''}</div><div class="sobre-foto"><h2>${x(C.vendimia + '_t')}</h2><p>${x(C.vendimia)}${C.marzo ? ' ' + x('marzo') : ''}</p></div>
      ${C.suelo ? `<div class="suelo"><img src="img/real/tierra.webp" alt=""><svg viewBox="0 0 1200 620" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${['halo', ''].map((k) => `<path class="agua ${k}" pathLength="1" d="M1220 96C1080 104 980 132 860 138S640 150 610 176C590 210 596 250 574 300S520 380 540 450S480 540 486 620"/>`).join('')}<path class="agua fina" pathLength="1" d="M610 176C650 220 690 232 690 300S760 390 742 470S800 560 794 640"/></svg><h2>${x('suelo_t')}</h2><ul>${[1, 2, 3].map((n) => `<li><b>${x('suelo' + n)}</b><span>${x(`suelo${n}b`)}</span></li>`).join('')}</ul></div>` : ''}`, 'opaco'));
    if (C.proceso) { const S = d.procesos[C.proceso]; X.push(cap('bodega', 100 + S.length * 24, `<h2>${x('bodega')}</h2><div class="tanques"><img src="img/real/tanques.webp" alt=""></div><div class="termo-g" aria-hidden="true"><div class="termo"><i></i><b></b></div></div><ol class="pasos-b">${S.map((s, i) => `<li data-n="${i}"><b>${d.esc(s.g[d.e])}</b><strong>${d.esc(s.d[d.e])}</strong><span>${d.esc(s.t[d.e])}</span></li>`).join('')}</ol><div class="linea-b" aria-hidden="true"><i></i>${S.map(() => '<b></b>').join('')}</div>`, 'opaco')); }
    if (v.presentacion) { const pisos = +P.cajas_x_pallet / +P.cajas_x_piso; X.push(cap('caja', 150, `<div class="caja-txt"><h2>${x('caja_t')}</h2><p class="una"><strong>${x('caja')}</strong> ${x('caja_b', { p: d.formato, kg: d.kg })}</p><p class="una"><strong>${x('pallet')}</strong> ${x('pallet_b', { n: P.cajas_x_pallet, pisos, piso: P.cajas_x_piso })}</p><div class="eans">${v.ean_caja ? `<div><span>${x('ean_caja')}</span>${d.barras(v.ean_caja)}<small>${v.ean_caja}</small></div><div><span>${x('ean_botella')}</span>${d.barras(v.ean_botella)}<small>${v.ean_botella}</small></div>` : `<p>${x('ean_pronto')}</p>`}</div></div><div class="pallet-g"><p class="contador"><b data-final="${P.cajas_x_pallet}">${P.cajas_x_pallet}</b></p><p class="medidas"><span>${x('alto', { x: d.num(P.altura_cm) })}</span><span>${x('peso', { x: d.num(P.peso_pallet_kg) })}</span></p></div>`)); }
    if (v.premium) X.push(cap('una', 130, `<div class="lado"><p class="etapa">${x('cosecha')} ${v.anada}</p><p class="grande">${palabras(x('una'))}</p><p class="literal">${x('una_b')}</p></div>`));
    X.push(cap('cierre', 100, `<div class="pres"><h2>${x('cierre')}</h2><p class="cata">${d.esc(d.nombre)}</p><p class="acciones"><a class="boton" href="#contacto" data-consulta="${v.id}">${d.esc(t('ficha.consultar'))}</a>${d.pdf ? `<a class="boton hueco" href="${d.pdf}" download>${x('pdf')}</a>` : ''}</p><p class="mas"><button type="button" class="enlace" data-otro>${x('otro')}</button><button type="button" class="enlace" data-prox>${x('proximo')}: ${d.esc(d.siguiente)} →</button></p></div>`));
    cont.innerHTML = X.join(''); caps = $$('.cap', cont).map((el) => ({ el, id: el.dataset.cap, f: $('.cap-f', el), opaco: el.classList.contains('opaco') })); rollo.scrollTo({ top: 0, behavior: 'instant' }); ys = 0; sucio = true; medir();
  }
  const medir = () => { alto = rollo.clientHeight || innerHeight; for (const c of caps) { c.y = c.el.offsetTop; c.h = c.el.offsetHeight; } sucio = true; };
  new ResizeObserver(medir).observe(rollo);

  // ---------- dónde está la botella en cada capítulo
  const COPA = (v) => (v ? { ccx: .60, ccy: .49, calto: .40 } : { ccx: .40, ccy: .60, calto: .62 });
  const POSE = {
    portada(p, v) { return v ? { cx: .5, cy: .345, alto: .56, giro: p * .16, orbita: p * .8 } : { cx: .32, cy: .5, alto: .90, giro: p * .16, orbita: p * .8 }; },
    // la botella se inclina, sirve y sale por la izquierda; la copa queda sola, al centro
    copa(p, v) { const a = suave(tramo(p, 0, .24)), b = tramo(p, .26, .76), z = suave(tramo(p, .79, .96)), c = COPA(v);
      return { cx: mezcla(v ? .5 : .32, v ? -.75 : -.40, z), cy: mezcla(v ? .345 : .5, v ? .22 : .30, a), alto: mezcla(v ? .56 : .90, v ? .40 : .70, a), giro: mezcla(.16, -.25, a), rz: -a * 1.86 + z * .5, sirve: a * (1 - z), copa: suave(tramo(p, .04, .24)), nivel: suave(b) * .98, chorro: tramo(p, .235, .27) * (1 - tramo(p, .75, .78)), abierta: tramo(p, .05, .24), ...c, ccx: mezcla(c.ccx, v ? .5 : .33, z), calto: c.calto * (1 + z * .07) }; },
    aromas(p, v) { const o = suave(tramo(p, .03, .20)), c = COPA(v); return { cx: mezcla(v ? -.75 : -.40, v ? .5 : .72, o), cy: v ? .37 : .5, alto: v ? .46 : .74, giro: -2.2 * (1 - o) + p * .14, orbita: p * 1.7, frutas: tramo(p, .16, .82), copa: 1 - suave(tramo(p, 0, .15)), nivel: .98, ...c, ccx: v ? .5 : .33, calto: c.calto * 1.07 }; },
    boca(p, v) { return { cx: v ? .5 : .72, cy: v ? .37 : .5, alto: v ? .46 : .74, giro: .14, orbita: 1.7 + p * .3, frutas: 1 }; },
    una(p, v) { return { cx: v ? .5 : .30, cy: v ? .36 : .5, alto: v ? .58 : .96, giro: 1.2 + p * 5.083 }; },
    caja(p, v) { return { cx: .5, cy: v ? -.6 : -.75, alto: .6, giro: 0, pallet: 1, arma: armado(p), pgiro: mezcla(-.55, .35, p) }; },
    cierre(p, v) { return v ? { cx: .5, cy: .32, alto: .50, giro: 0 } : { cx: .30, cy: .5, alto: .88, giro: 0 }; },
  };
  const extra = (s, id) => { s.llama = 1; if (D.fresco && id === 'portada') { s.frutas = 1; s.abren = .80; } if (D.fresco && id === 'copa') s.frutas = 0; return s; };
  const armado = (p) => tramo(p, .06, .84);
  const pose = (c, p, v) => (POSE[c.id] ? extra({ ...REPOSO, ...POSE[c.id](p, v) }, c.id) : null);

  // ---------- qué hace cada capítulo con su avance (p: 0..1 mientras está fijo · e: cuánto entró en pantalla)
  const partes = (raizC, sel, p) => $$(sel, raizC).forEach((x, i, L) => { x.style.setProperty('--v', suave(limitar(p * (L.length + 3) - i, 0, 3) / 3).toFixed(3)); });
  const HACE = {
    copa(c, p) { partes(c.f, '.pal', tramo(p, .24, .80)); $('.lado', c.f).style.setProperty('--v', tramo(p, .08, .24)); },
    aromas(c, p) { const L = $$('.olores li', c.f); L.forEach((x, i) => x.style.setProperty('--v', suave(tramo(p, .22 + i / L.length * .44, .36 + i / L.length * .44)).toFixed(3))); $('.lado', c.f).style.setProperty('--v', tramo(p, .17, .27)); $('.literal', c.f).style.setProperty('--v', tramo(p, .68, .84)); },
    boca(c, p, e) { c.f.style.setProperty('--mar', suave(tramo(e, .30, 1.12)).toFixed(4)); partes(c.f, '.pal', tramo(p, .12, .86)); $('.centro', c.f).style.setProperty('--v', tramo(p, 0, .14)); },
    una(c, p) { partes(c.f, '.pal', tramo(p, .05, .5)); $('.lado', c.f).style.setProperty('--v', tramo(p, 0, .12)); $('.literal', c.f).style.setProperty('--v', tramo(p, .4, .6)); },
    numeros(c, p, e) { const k = limitar((e - .55) / .45) * .25 + p * .75; $$('.dato', c.f).forEach((x, i) => { const q = tramo(k, .08 + i * .15, .42 + i * .15); x.style.setProperty('--v', q.toFixed(3)); const ab = $('.abre', x); if (ab) ab.setAttribute('d', porcion(Math.max(.02, +ab.dataset.valor * suave(q)))); const S = $$('.si', x); S.forEach((s) => { s.style.setProperty('--v', tramo(q * (S.length + 2), +s.dataset.n, +s.dataset.n + 2).toFixed(2)); }); const g = $('.gota', x); if (g) g.setAttribute('transform', `translate(${mezcla(14, +g.dataset.x, suave(q)).toFixed(1)} 0)`); const n = $('.num', x); n.dataset.coma = D.i === 'en' ? '.' : ','; cuentaNum(n, q); }); },
    vina(c, p, e) { const con = D.C.suelo; c.f.style.setProperty('--dia', tramo(limitar(e) * .3 + p, .22, con ? .62 : .95).toFixed(3)); c.f.style.setProperty('--t', tramo(e + p, .55, 1.0).toFixed(3)); c.f.style.setProperty('--baja', con ? suave(tramo(p, .46, .68)).toFixed(4) : 0); c.f.style.setProperty('--raiz', con ? tramo(p, .56, .92).toFixed(3) : 0); $$('.suelo li', c.f).forEach((x, i) => x.style.setProperty('--v', suave(tramo(p, .64 + i * .09, .76 + i * .09)).toFixed(3))); },
    bodega(c, p) { const S = D.procesos[D.C.proceso], n = S.length, x = Math.min(n - .001, p * n), i = Math.floor(x); $$('.pasos-b li', c.f).forEach((l, j) => { l.toggleAttribute('data-activo', j === i); }); $$('.linea-b b', c.f).forEach((b, j) => { b.style.left = `${(j + .5) / n * 100}%`; b.toggleAttribute('data-ya', j <= i); }); c.f.style.setProperty('--av', limitar(p + .5 / n * 0).toFixed(3)); c.f.style.setProperty('--nivel', mezcla(.12, .92, suave(tramo(p, 0, .5))).toFixed(3)); const T = S[i].c; c.f.toggleAttribute('data-frio', T !== null && T <= 6); c.f.toggleAttribute('data-hierve', T !== null && T > 6); c.f.toggleAttribute('data-sin-t', T === null); if (T !== null) c.f.style.setProperty('--temp', limitar(T / 32).toFixed(3)); },
    caja(c, p, e) { const k = armado(p), P = D.v.paletizado; $('.contador b', c.f).textContent = Math.round(+P.cajas_x_pallet * k); $('.contador', c.f).style.opacity = tramo(e, .9, 1); $('.medidas', c.f).style.setProperty('--v', tramo(k, .82, 1)); $('.caja-txt', c.f).style.setProperty('--v', tramo(e, .8, 1)); c.f.style.setProperty('--laser', tramo(p, .15, .75).toFixed(3)); },
  };
  function cuentaNum(n, q) { const f = n.dataset.final, val = parseFloat(D.i === 'en' ? f.replace(/,/g, '') : f.replace(/\./g, '').replace(',', '.')); n.textContent = q >= 1 ? f : (val * q).toFixed(1).replace('.', n.dataset.coma); }

  let ta = 0;
  function cuadro(t) {
    if (!vivo) return; requestAnimationFrame(cuadro); const dt = Math.min(.12, (t - ta) / 1000 || .016); ta = t; const y = rollo.scrollTop, d = y - ys; if (Math.abs(d) < .3 && !sucio) return; ys = quieto || Math.abs(d) < .3 || Math.abs(d) > alto * 4 ? y : ys + d * (1 - Math.exp(-dt * 10)); sucio = Math.abs(y - ys) >= .3; aplicar(ys);
  }
  function aplicar(y) {
    const v = vitrina()?.vertical() ?? innerWidth / innerHeight < .9; let S = null, tapa = false; const E = caps.map((c) => { const p = limitar((y - c.y) / Math.max(1, c.h - alto)), e = (y + alto - c.y) / alto; if (e > 0 && y < c.y + c.h) HACE[c.id]?.(c, p, e); if (!c.opaco && c.id !== 'boca' && c.id !== 'cierre') c.f.style.opacity = (1 - tramo(y - (c.y + c.h - alto), 0, alto * .24)).toFixed(3);      // el texto se va antes de cruzarse con la botella
      if (c.opaco && c.y <= y + .5 && c.y + c.h >= y + alto - .5) tapa = true; return { c, p, e }; });
    // la botella: capítulos transparentes, con pasaje suave entre uno y el siguiente
    const T = E.filter((q) => POSE[q.c.id]); for (let i = 0; i < T.length; i++) { const a = T[i], b = T[i + 1], fin = a.c.y + a.c.h - alto; if (y <= fin || !b) { S = pose(a.c, a.p, v); break; } if (y < b.c.y) { const k = suave(limitar((y - fin) / (b.c.y - fin))), A = pose(a.c, 1, v), B = pose(b.c, 0, v); B.giro = A.giro + Math.atan2(Math.sin(B.giro - A.giro), Math.cos(B.giro - A.giro)); S = {}; for (const q in A) S[q] = mezcla(A[q], B[q], k); break; } }
    if (S) { vitrina()?.poner(S, !tapa); dlg.style.setProperty('--campo', suave(tramo(S.pallet ?? 0, .1, .9)).toFixed(3)); } const ac = E.filter((q) => q.e > .5).at(-1); if (ac && dlg.dataset.cap !== ac.c.id) dlg.dataset.cap = ac.c.id;
  }
  return { pintar, medir, abrir() { medir(); if (!vivo) { vivo = true; requestAnimationFrame(cuadro); } sucio = true; aplicar(rollo.scrollTop); }, cerrar() { vivo = false; }, capitulos: () => caps.map((c) => c.id), asentado: () => !sucio && Math.abs(rollo.scrollTop - ys) < 1, ir(id, p = 0) { const c = caps.find((q) => q.id === id); if (c) rollo.scrollTo({ top: c.y + (c.h - alto) * p, behavior: 'instant' }); } };
}
