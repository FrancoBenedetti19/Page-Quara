import { CONFIG } from './config.js';
import { crearMundo, FIN_VINA } from './mundo/escenario.js';
import { crearVitrina } from './mundo/vitrina.js';
import { crearPresentacion } from './vino.js';
import { crearOla } from './ola.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const params = new URLSearchParams(location.search), BORRADOR = params.has('borrador');
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const raiz = document.documentElement;
const json = (u, n = 3) => fetch(u).then((r) => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); }).catch((e) => { if (n <= 1) throw e; return new Promise((r) => setTimeout(r, 700)).then(() => json(u, n - 1)); });
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

let guardado = null; try { guardado = localStorage.getItem('idioma'); } catch {}
let idioma = params.get('lang') || guardado || 'es'; if (!['es', 'en'].includes(idioma)) idioma = 'es';
const [es, en, { vinos }, { marcas, acentos }, metas, { frases }, capitulos] = await Promise.all([json('i18n-0f15f510/es.json'), json('i18n-0f15f510/en.json'), json('data-0f15f510/vinos.json'), json('data-0f15f510/marcas.json'), json('data-0f15f510/botellas.json'), json('data-0f15f510/frases.json'), json('data-0f15f510/capitulos.json')]);
const textos = { es, en };
const t = (k, v = {}) => { const s = k.split('.').reduce((o, p) => o?.[p], textos[idioma]) ?? k; return s.replace(/\{(\w+)\}/g, (_, n) => v[n] ?? ''); };
const l = (v, k) => (idioma === 'en' && v[k + '_en']) || v[k] || '';
const porId = Object.fromEntries(vinos.map((v) => [v.id, v]));
const color = (v) => acentos[v.acento] || '#7b1e3a';
const marcaDe = (v) => marcas.find((m) => m.nombre === v.marca);
const lineaDe = (v) => marcaDe(v)?.lineas.find((x) => x.id === v.linea);
const deLinea = (x) => vinos.filter((v) => v.linea === x).map((v) => v.id);
const corto = (v) => v.nombre.replace(/^Fresco /, '');
const nombreCompleto = (v) => (v.nombre.startsWith(v.marca) ? v.nombre : `${v.marca} ${v.nombre}`);
const formato = (v) => (v.presentacion ? v.presentacion.toLowerCase().replace(/\s*ml/, '').replace('x', '×').replace('1125', idioma === 'es' ? '1.125' : '1,125') + ' ml' : '');
const num = (s) => (idioma === 'en' && s ? String(s).replace(/[.,]/g, (c) => (c === ',' ? '.' : ',')) : s);
const kg = (s) => num(s)?.replace(/\s*KG/i, ' kg');
const frase = (v) => frases[v.id]?.[idioma] ?? { gancho: l(v, 'varietal'), bajada: l(v, 'notas_cata') };
const analisis = (v) => { const a = v.analisis || {}; return [['alcohol', a.alcohol_pct, ' %'], ['acidez', a.acidez_total_gl, ' g/l'], ['azucar', a.azucar_residual_gl, ' g/l'], ['ph', a.ph, '']].filter((x) => x[1]).map(([k, x, u]) => [t('ficha.' + k), num(x) + u]); };
const dorso = (id) => { const v = porId[id]; return { nombre: v.nombre, varietal: l(v, 'varietal'), color: color(v), datos: analisis(v), gancho: frase(v).gancho, cata: frase(v).bajada, caja: formato(v) ? t('ficha.caja_de', { p: formato(v) }) : 'Viñas de Altura' }; };
const logo = (m, cls = '') => `<span class="logo ${cls}" role="img" aria-label="${esc(m.nombre)}" style="--logo:url('${new URL(m.logo, document.baseURI).href}');--prop:${m.proporcion}"></span>`;
const ARTE = { 'quara-fresco-durazno': 'durazno', 'quara-fresco-frutos-rojos': 'frutos', 'quara-fresco-naranja': 'naranja' };      // caras de caja tomadas de la foto oficial
const esClaro = (v) => { const c = capitulos.vinos[v.id].copa; return parseInt(c.slice(3, 5), 16) > 100; };

// ---------- textos y secciones armadas desde los datos
function pintarTextos() {
  raiz.lang = idioma; document.title = t('meta.titulo'); $('meta[name=description]').content = t('meta.desc');
  $$('[data-t]').forEach((e) => { e.textContent = t(e.dataset.t); });
  $('#idioma').lang = idioma === 'es' ? 'en' : 'es';
  $('.baja').textContent = t(raiz.classList.contains('con-vina') ? 'hero.baja_vina' : 'hero.baja');
  if (CONFIG.FRASE_HERO[idioma]) $('#hero-sub').textContent = CONFIG.FRASE_HERO[idioma];
  $('#teclas').innerHTML = vinos.map((v) => `<button type="button" data-id="${v.id}">${esc(t('rocola.tecla', { vino: nombreCompleto(v) }))}</button>`).join('');
  $('#gira-izq').setAttribute('aria-label', t('rocola.izq')); $('#gira-der').setAttribute('aria-label', t('rocola.der')); pintarVisor(); pintarFiltros(); pintarGrilla(); pintarContacto(); pintarHistoria();
}
function pintarHistoria() {
  const h = CONFIG.HISTORIA, s = $('#bodega'); s.hidden = !h && !BORRADOR;
  s.innerHTML = h ? h.map((b) => `<article><h2>${esc(b.titulo[idioma])}</h2><p>${esc(b.texto[idioma])}</p></article>`).join('') : BORRADOR ? `<p class="falta">${t('borrador.historia')}</p>` : '';
}
function pintarContacto() {
  const v = []; if (CONFIG.WHATSAPP) v.push(`<a class="boton" href="https://wa.me/${CONFIG.WHATSAPP}?text=${encodeURIComponent(t('contacto.wa'))}">${t('contacto.whatsapp')}</a>`); else if (BORRADOR) v.push(`<span class="falta">${t('borrador.whatsapp')}</span>`);
  if (CONFIG.EMAIL) v.push(`<a href="mailto:${esc(CONFIG.EMAIL)}">${esc(CONFIG.EMAIL)}</a>`); if (CONFIG.DIRECCION) v.push(esc(CONFIG.DIRECCION)); if (CONFIG.INSTAGRAM) v.push(`<a href="${esc(CONFIG.INSTAGRAM)}">${t('contacto.instagram')}</a>`);
  if (BORRADOR && !CONFIG.EMAIL) v.push(`<span class="falta">${t('borrador.contacto')}</span>`);
  v.push(`<a href="${esc(CONFIG.MAPA)}" target="_blank" rel="noopener">${t('contacto.mapa')} ↗</a>`); $('#vias').innerHTML = v.map((x) => `<li>${x}</li>`).join('');
}

// ---------- grilla y filtros
const filtro = { linea: '', tipo: '' };
function pintarFiltros() {
  const L = marcas.flatMap((m) => m.lineas.map((x) => [x.id, m.lineas.length > 1 ? `${m.nombre} ${x.filtro?.[idioma] ?? x.id}` : m.nombre])).filter(([id]) => vinos.some((v) => v.linea === id));
  const T = ['tinto', 'blanco', 'rosado', 'dulce'].filter((x) => vinos.some((v) => v.tipo === x)).map((x) => [x, t('tipos.' + x)]);
  const chips = (k, xs, todo) => `<div role="group" aria-label="${t('vinos.' + k)}"><span class="filtro-n">${t('vinos.' + k)}</span>${[['', todo], ...xs].map(([v, n]) => `<button type="button" class="chip" data-k="${k}" data-v="${esc(v)}" aria-pressed="${filtro[k] === v}">${esc(n)}</button>`).join('')}</div>`;
  $('#filtros').innerHTML = chips('linea', L, t('vinos.todas')) + chips('tipo', T, t('vinos.todos')) + '<p id="cuenta" role="status"></p>'; contar();
}
const pasa = (v) => (!filtro.linea || v.linea === filtro.linea) && (!filtro.tipo || v.tipo === filtro.tipo);
const contar = () => { const n = vinos.filter(pasa).length; $('#cuenta').textContent = n === 1 ? t('vinos.n1') : t('vinos.n', { n }); $('#vacio').hidden = n > 0; };
function pintarGrilla() {
  $('#grupos').innerHTML = marcas.flatMap((m) => m.lineas.map((x) => {
    const vs = vinos.filter((v) => v.linea === x.id); if (!vs.length) return '';
    return `<section class="grupo ${x.destacada ? 'destacada' : ''} g-${m.id}" data-linea="${esc(x.id)}" data-n="${vs.length}" style="--n:${vs.length};--marca:${m.color};--letra:${esc(m.tipografia).replace(/&quot;/g, "'")}">
      <header>${logo(m)}${x.titulo ? `<h3>${esc(x.titulo)}</h3>` : `<h3 class="vh">${esc(m.nombre)}</h3>`}<p>${esc(x.texto[idioma])}</p></header>
      <div class="fila" style="--n:${vs.length}">${vs.map((v) => `<a class="ficha-vino f-${x.fondo || 'arte'}" href="#${v.id}" data-id="${v.id}" style="--acento:${color(v)};view-transition-name:v-${v.id}">
        <span class="papel">${x.fondo === 'fruta' ? `<img class="arte" src="img/cajas/${{ 'quara-fresco-durazno': 'durazno', 'quara-fresco-frutos-rojos': 'frutos', 'quara-fresco-naranja': 'naranja' }[v.id] || 'frutos'}-frente.webp" alt="" loading="lazy">` : !x.fondo && metas[v.id]?.capsula ? `<img class="arte" src="img/fondos/${v.id}.webp" alt="" loading="lazy">` : ''}
        <img class="bot" src="${v.foto}" alt="${esc(nombreCompleto(v))}" width="${Math.round(1200 * (metas[v.id]?.proporcion ?? .25))}" height="1200" loading="lazy"></span>
        <span class="rotulo"><b>${esc(corto(v))}</b><i>${esc(frase(v).gancho)}</i><small>${esc(formato(v) ? t('ficha.caja_de', { p: formato(v) }) : '')}</small></span></a>`).join('')}</div></section>`;
  })).join(''); aplicar();
  $$('.ficha-vino').forEach(inclinar); $$('.grupo').forEach((g) => ver.observe(g));
}
function aplicar() {
  $$('.ficha-vino').forEach((c) => { c.hidden = !pasa(porId[c.dataset.id]); });
  $$('.grupo').forEach((g) => { const n = $$('.ficha-vino:not([hidden])', g).length; g.hidden = !n; }); contar();
}
const ver = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('visto'); ver.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
function filtrar(k, v) {
  filtro[k] = v; $$(`.chip[data-k=${k}]`).forEach((c) => c.setAttribute('aria-pressed', c.dataset.v === v)); $$('.grupo').forEach((g) => g.classList.add('visto'));
  if (document.startViewTransition && !quieto) document.startViewTransition(aplicar); else aplicar();
}
function inclinar(c) {
  if (quieto || !matchMedia('(hover: hover)').matches) return;
  c.addEventListener('pointermove', (e) => { const r = c.getBoundingClientRect(); c.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5).toFixed(3)); c.style.setProperty('--rx', ((e.clientY - r.top) / r.height - .5).toFixed(3)); });
  c.addEventListener('pointerleave', () => { c.style.setProperty('--ry', 0); c.style.setProperty('--rx', 0); });
}

// ---------- la rocola
let enVisor = null; const tacto = matchMedia('(hover: none)').matches;
function pintarVisor() {
  const v = porId[enVisor], e = $('#visor'); e.classList.toggle('con-vino', !!v); if (v) e.style.setProperty('--acento', color(v));
  e.innerHTML = v ? `<div class="visor-t">${logo(marcaDe(v))}<div><b style="font-family:${esc(marcaDe(v).tipografia).replace(/"/g, "'").replace(/&quot;/g, "'")}">${esc(corto(v))}</b><i>${esc(frase(v).gancho)}</i></div></div><button type="button" class="boton" id="elegir">${t('rocola.elegir')}</button>` : `<div class="visor-t sola"><div><b>${t('rocola.invita')}</b><i>${t(tacto ? 'rocola.pista_tacto' : 'rocola.pista_mouse')}</i></div></div>`;
}
const alSobresalir = (id) => { if (id === enVisor || raiz.classList.contains('viajando')) return; enVisor = id; pintarVisor(); };
const seccion = $('#inicio'), yRocola = () => seccion.offsetTop + (seccion.offsetHeight - innerHeight) * ((raiz.classList.contains('con-vina') ? FIN_VINA : 0) + .10);
const deslizar = (hasta, ms) => new Promise((r) => { const de = scrollY, t0 = performance.now(); (function f() { const u = Math.min(1, (performance.now() - t0) / ms), k = u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2; scrollTo({ top: de + (hasta - de) * k, behavior: 'instant' }); if (u < 1) requestAnimationFrame(f); else r(); })(); });
let abierta; const portadaAbierta = new Promise((r) => { abierta = r; });
// por el viñedo, a toda velocidad, hasta la rocola
async function irRocola() {
  if (ocupado) return; ocupado = true; await portadaAbierta; if (sin3d) { ocupado = false; return irCatalogo(); }
  if (vista === 'catalogo') { const p = () => { ponerVista('presentacion'); scrollTo({ top: yRocola(), behavior: 'instant' }); history.pushState(null, '', location.pathname + location.search); }; if (quieto) p(); else { await ola.llenar('#6b1128'); p(); await ola.vaciar('#6b1128'); } } else if (quieto) scrollTo({ top: yRocola(), behavior: 'instant' }); else await deslizar(yRocola(), Math.abs(yRocola() - scrollY) > innerHeight ? 2300 : 700); ocupado = false;
}
for (const [b, d] of [['#gira-izq', -1], ['#gira-der', 1]]) $(b).addEventListener('click', () => mundo?.pasar(d));
$('#salon').addEventListener('click', (e) => { if (e.target.closest('#elegir') && enVisor) elegir(enVisor); });
$('#teclas').addEventListener('focusin', (e) => { const id = e.target.dataset.id; if (!id || !mundo || ocupado) return; if (Math.abs(scrollY - yRocola()) > innerHeight * .4) scrollTo({ top: yRocola(), behavior: 'instant' }); if (e.target.matches(':focus-visible')) { mundo.sacar(id); alSobresalir(id); } });
$('#teclas').addEventListener('click', (e) => { const id = e.target.dataset.id; if (id) elegir(id); });
$('#teclas').addEventListener('keydown', (e) => { const L = $$('#teclas button'), i = L.indexOf(e.target), d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 4, ArrowUp: -4 }[e.key]; if (d && L[i + d]) { e.preventDefault(); L[i + d].focus(); } });

// ---------- el viaje: caja, pallet, camión… y el costado del camión se corre para mostrar la presentación
let viajes = 0; const costado = $('#costado'), frenar = (e) => e.preventDefault();
const correrCostado = async (entra) => { costado.hidden = false; if (entra) await costado.animate([{ transform: 'translateX(-104%)' }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.4, 0, .3, 1)' }).finished; };
async function elegir(id) {
  if (ocupado) return; if (quieto || sin3d || !mundo) { location.hash = id; return; } ocupado = true; raiz.classList.add('viajando'); $('#salon').inert = true; addEventListener('wheel', frenar, { passive: false }); addEventListener('touchmove', frenar, { passive: false });
  let salteado = false; const boton = $('#saltar-viaje'), salta = () => { salteado = true; mundo.saltar(); }; boton.onclick = salta; const tecla = (e) => { if (e.key === 'Escape') salta(); }; addEventListener('keydown', tecla);
  const ok = await mundo.viajar(id, viajes++ ? 1.45 : 1); removeEventListener('keydown', tecla); removeEventListener('wheel', frenar); removeEventListener('touchmove', frenar);
  if (ok) { dlg.classList.add('de-golpe'); if (salteado) { document.body.append(costado); await correrCostado(true); dlg.append(costado); } costado.hidden = false; location.hash = id; ruta(); await new Promise((r) => setTimeout(r, 90)); await costado.animate([{ transform: 'none' }, { transform: 'translateX(102%)' }], { duration: 1450, easing: 'cubic-bezier(.5, 0, .35, 1)' }).finished; costado.hidden = true; setTimeout(() => dlg.classList.remove('de-golpe'), 200); }
  else { const c = capitulos.vinos[id].copa; await ola.llenar(c); await pasar(id, c); }
  mundo.volver(); raiz.classList.remove('viajando'); alSobresalir(null); $('#salon').inert = false; ocupado = false;
}

// ---------- la presentación de un vino
const dlg = $('#ficha'); let actual = null, vitrina = null, sin3d = false, mundo = null;
function barras(c) {      // EAN-13 real, dibujado desde el número
  if (!/^\d{13}$/.test(c) || [...c].reduce((s, d, i) => s + d * (i % 2 ? 3 : 1), 0) % 10) return '';
  const A = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'], P = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'][c[0]], inv = (s) => [...s].map((b) => 1 - b).join('');
  let b = '101'; for (let i = 0; i < 6; i++) { const a = A[c[i + 1]]; b += P[i] === 'L' ? a : [...inv(a)].reverse().join(''); } b += '01010'; for (let i = 7; i < 13; i++) b += inv(A[c[i]]); b += '101';
  return `<svg class="ean" viewBox="0 0 95 26" preserveAspectRatio="none" aria-hidden="true"><path d="${[...b].map((x, i) => (x === '1' ? `M${i} 0h1v26h-1z` : '')).join('')}"/></svg>`;
}
const guion = crearPresentacion({ dlg, rollo: $('#rollo'), cont: $('#capitulos'), quieto, vitrina: () => vitrina });
function pintarFicha() {
  const v = actual; if (!v) return; const m = marcaDe(v), x = lineaDe(v), C = capitulos.vinos[v.id], sig = vinos[(vinos.indexOf(v) + 1) % vinos.length];
  dlg.style.setProperty('--acento', color(v)); dlg.style.setProperty('--letra', m.tipografia); dlg.style.setProperty('--vino', C.copa); dlg.dataset.fondo = x?.fondo || 'arte';
  guion.pintar({ t, esc, v, C, A: v.analisis || {}, i: idioma, e: idioma === 'es' ? 0 : 1, num, barras, procesos: capitulos.procesos, color: color(v), claro: esClaro(v), uva: v.tipo === 'rosado' ? 'rosa' : esClaro(v) ? 'blanca' : 'tinta', fresco: v.linea === 'Quara Fresco', logo: logo(m), sub: x?.titulo && !corto(v).includes(x.titulo) ? esc(x.titulo) : '', titulo: `${esc(corto(v))}${v.anada ? ` ${v.anada}` : ''}`, nombre: nombreCompleto(v), gancho: esc(frase(v).gancho), bajada: esc(frase(v).bajada), formato: formato(v), kg: kg(v.peso_bruto_caja),
    aroma: (a) => t('aromas.' + a), otrosPh: vinos.filter((o) => o !== v && o.analisis?.ph).map((o) => ({ v: parseFloat(o.analisis.ph.replace(',', '.')), n: esc(nombreCompleto(o)), t: num(o.analisis.ph) })), pdf: v.premium ? '' : `pdf/${idioma === 'en' ? 'en/' : ''}${v.id}.pdf`, siguiente: nombreCompleto(sig) });
  $('#ficha-paisaje').style.backgroundImage = !x?.fondo && metas[v.id]?.capsula ? `url(img/fondos/${v.id}.webp)` : 'none';
  $('#vitrina').setAttribute('aria-label', t('ficha.botella3d', { vino: nombreCompleto(v) })); $('#ficha-img').src = v.foto; $('#ficha-img').alt = nombreCompleto(v);
  $('#ficha-ant').setAttribute('aria-label', t('ficha.ant')); $('#ficha-sig').setAttribute('aria-label', t('ficha.sig')); $('#ficha-x').setAttribute('aria-label', t('ficha.cerrar')); $('#ficha-volver').textContent = '← ' + t(vista === 'catalogo' ? 'nav.catalogo' : 'ficha.rocola');
}
function abrir(id) {
  actual = porId[id]; if (!dlg.open) dlg.showModal(); if (!sin3d) try { vitrina ??= crearVitrina($('#vitrina'), metas, dorso, quieto); dlg.classList.add('con-3d'); } catch { sin3d = true; dlg.classList.remove('con-3d'); }
  pintarFicha(); mundo?.activar(false); if (!sin3d) { const C = capitulos.vinos[id]; vitrina.mostrar(id, { copa: C.copa, aromas: C.aromas, tipoClaro: esClaro(actual), pallet: actual.paletizado ? { arte: ARTE[id] ?? id, noche: !!actual.premium, porPiso: +actual.paletizado.cajas_x_piso, pisos: +actual.paletizado.cajas_x_pallet / +actual.paletizado.cajas_x_piso } : null }).catch(() => dlg.classList.remove('con-3d')); } guion.abrir();
}
const vecino = async (d) => { if (ocupado || !actual) return; const v = vinos[(vinos.indexOf(actual) + d + vinos.length) % vinos.length], ir = () => { history.replaceState(null, '', '#' + v.id); ruta(); }; if (quieto) return ir(); ocupado = true; const c = capitulos.vinos[v.id].copa; await olaFicha.llenar(c, 480); ir(); ocupado = false; await olaFicha.vaciar(c, 700); };
function ruta() { const id = decodeURIComponent(location.hash.slice(1)); if (id === 'catalogo' && vista !== 'catalogo') ponerVista('catalogo'); else if (!id && vista === 'catalogo' && !sin3d) ponerVista('presentacion'); if (porId[id]) { if (!dlg.open || actual?.id !== id) abrir(id); } else if (dlg.open) dlg.close(); }
dlg.addEventListener('close', () => { vitrina?.parar(); guion.cerrar(); actual = null; if (porId[location.hash.slice(1)]) history.replaceState(null, '', location.pathname + location.search + (vista === 'catalogo' ? '#catalogo' : '')); if (vista === 'presentacion' && !dlg.dataset.sale) scrollTo({ top: yRocola(), behavior: 'instant' }); delete dlg.dataset.sale; visibles(); });
$('#ficha-ant').addEventListener('click', () => vecino(-1)); $('#ficha-sig').addEventListener('click', () => vecino(1)); for (const b of ['#ficha-x', '#ficha-volver']) $(b).addEventListener('click', () => dlg.close());
$('#capitulos').addEventListener('click', (e) => { if (e.target.closest('[data-otro]')) dlg.close(); else if (e.target.closest('[data-prox]')) vecino(1); });
$('#vitrina').addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); vitrina?.giro(e.key === 'ArrowLeft' ? -1 : 1); } });
addEventListener('hashchange', ruta);

// ---------- dos vistas: la rocola y la lista de vinos
let vista = 'presentacion', yPresentacion = 0;
function ponerVista(v) {
  if (v === vista) return; if (v === 'catalogo') yPresentacion = scrollY; vista = v; document.body.dataset.vista = v; scrollTo({ top: v === 'catalogo' ? 0 : yPresentacion, behavior: 'instant' });
  if (v === 'catalogo') { mundo?.activar(false); $$('.grupo').forEach((g) => g.classList.add('visto')); } else mundo?.medir(); visibles();
}
// Los vinos salen disparados del centro y cada uno cae en su lugar.
function estallido(cx, cy) {
  if (quieto) return; const cartas = $$('.ficha-vino:not([hidden])');
  cartas.forEach((c, i) => {
    const b = $('.bot', c), p = $('.papel', c), r = b.getBoundingClientRect(), dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2), g = ((i * 137.5) % 360) - 180, esp = 90 + i * 32, op = { delay: esp, fill: 'backwards' }; c.classList.add('volando');
    b.animate([{ translate: `${dx}px ${dy}px`, rotate: `${g}deg`, scale: .12, opacity: 0 }, { opacity: 1, offset: .12 }, { translate: `${dx * .42}px ${dy * .42 - 60}px`, rotate: `${g * .35}deg`, scale: 1.28, offset: .5, easing: 'cubic-bezier(.3, 0, .2, 1)' }, { translate: '0 0', rotate: `${g > 0 ? -5 : 5}deg`, scale: 1.04, offset: .86 }, { translate: '0 0', rotate: '0deg', scale: 1 }], { ...op, duration: 1050, easing: 'cubic-bezier(.12, .7, .3, 1)' }).finished.finally(() => c.classList.remove('volando'));
    p.animate([{ backgroundColor: 'transparent', boxShadow: 'none' }, {}], { ...op, duration: 900 }); $$('.arte', c).forEach((a) => a.animate([{ opacity: 0, translate: '0 30px' }, { opacity: 0, translate: '0 30px', offset: .55 }, { opacity: 1, translate: '0 0' }], { ...op, duration: 1150, easing: 'ease-out' })); $('.rotulo', c).animate([{ opacity: 0 }, { opacity: 0, offset: .7 }, { opacity: 1 }], { ...op, duration: 1250 });
  });
  $$('.vinos-cab > *, .filtros, .grupo > header').forEach((e, i) => e.animate([{ opacity: 0, translate: '0 34px' }, { opacity: 1, translate: '0 0' }], { duration: 700, delay: 260 + i * 60, easing: 'cubic-bezier(.16, 1, .3, 1)', fill: 'backwards' }));
}
async function irCatalogo() {
  if (vista === 'catalogo') { scrollTo({ top: 0, behavior: quieto ? 'auto' : 'smooth' }); return; } if (ocupado) return; ocupado = true; await portadaAbierta; const poner = () => { ponerVista('catalogo'); history.pushState(null, '', '#catalogo'); };
  if (quieto) poner(); else { await ola.llenar('#6b1128'); poner(); setTimeout(() => estallido(innerWidth / 2, innerHeight * .55), 180); await ola.vaciar('#6b1128'); } ocupado = false;
}
async function irInicio() {
  if (vista !== 'catalogo') { scrollTo({ top: 0, behavior: quieto ? 'auto' : 'smooth' }); return; } if (ocupado) return; ocupado = true; const poner = () => { yPresentacion = 0; ponerVista('presentacion'); history.pushState(null, '', location.pathname + location.search); }; if (quieto) poner(); else { await ola.llenar('#6b1128'); poner(); await ola.vaciar('#6b1128'); } ocupado = false;
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]'), id = a && decodeURIComponent(a.getAttribute('href').slice(1)); if (!id || e.ctrlKey || e.metaKey || e.shiftKey) return;
  const ir = { catalogo: irCatalogo, rocola: irRocola, inicio: irInicio }[id]; if (ir) { e.preventDefault(); ir(); return; }
  if (porId[id]) { e.preventDefault(); if (ocupado) return; if (quieto || sin3d) { location.hash = id; return; } ocupado = true; const c = capitulos.vinos[id].copa; ola.llenar(c).then(() => pasar(id, c)).finally(() => { ocupado = false; }); }
});
// el vino ya tapa todo: se abre la presentación debajo, sin fundido, y la segunda ola (dentro de ella) sigue desde el mismo punto
const ola = crearOla($('#ola')), olaFicha = crearOla($('#ola-ficha')); let ocupado = false;
function pasar(id, c) { dlg.classList.add('de-golpe'); location.hash = id; ruta(); const baja = olaFicha.vaciar(c); ola.quitar(); setTimeout(() => dlg.classList.remove('de-golpe'), 700); return baja; }

// ---------- formulario
const form = $('#form'), aviso = $('#form-aviso');
form.addEventListener('submit', async (e) => {
  e.preventDefault(); form.classList.add('probado'); if (!form.reportValidity()) return;
  if (!CONFIG.FORM_ENDPOINT) { aviso.textContent = t('form.prototipo'); return; }
  aviso.textContent = t('form.enviando');
  try { const r = await fetch(CONFIG.FORM_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(form))) }); if (!r.ok) throw 0; aviso.textContent = t('form.ok'); form.reset(); form.classList.remove('probado'); } catch { aviso.textContent = t('form.error'); }
});

// ---------- navegación
document.addEventListener('click', (e) => {
  const c = e.target.closest('[data-consulta]'); if (c) { const m = $('#f-mensaje'), x = t('form.me_interesa', { vino: nombreCompleto(porId[c.dataset.consulta]) }); if (!m.value.includes(x)) m.value = (m.value ? m.value.trim() + '\n' : '') + x; dlg.dataset.sale = 1; dlg.close(); }
  const chip = e.target.closest('.chip'); if (chip) filtrar(chip.dataset.k, chip.dataset.v);
});
$('#limpiar').addEventListener('click', () => { filtro.linea = filtro.tipo = ''; pintarFiltros(); aplicar(); });
$('#idioma').addEventListener('click', () => { idioma = idioma === 'es' ? 'en' : 'es'; try { localStorage.setItem('idioma', idioma); } catch {} pintarTextos(); mundo?.traducir(); });
// El 3D descansa cuando una sección opaca tapa toda la pantalla.
const solidos = $$('.solido');
function visibles() {
  const R = solidos.map((s) => s.getBoundingClientRect()), tapa = R.some((r) => r.top <= 0 && r.bottom >= innerHeight), p = scrollY / Math.max(1, seccion.offsetHeight - innerHeight), pre = vista === 'presentacion', vina = raiz.classList.contains('con-vina'), C = $('#cabecera').classList; if (!raiz.classList.contains('viajando')) mundo?.activar(pre && !tapa && !dlg.open);
  const papel = R.some((r) => r.top < 40 && r.bottom > 40); C.toggle('sobre-papel', papel); C.toggle('sobre-vina', pre && vina && p > .09 && p < FIN_VINA * .82); C.toggle('sobre-noche', false); C.toggle('arriba', pre && vina && scrollY < innerHeight * .8); raiz.classList.toggle('saliendo', $('#contacto').getBoundingClientRect().top < innerHeight * .93); raiz.classList.toggle('en-rocola', pre && (!vina || p > FIN_VINA * .93));
}
addEventListener('scroll', visibles, { passive: true });

// ---------- presentación
async function presentar() {
  const intro = $('#intro'), g = $('#intro-guanaco');
  const fin = () => { raiz.classList.remove('cargando'); intro.remove(); };
  if (raiz.classList.contains('sin-intro')) return { abrir: fin, dibujo: Promise.resolve() };
  const svg = await fetch('img/logos/guanaco.svg').then((r) => r.text()), d = svg.match(/ d="([^"]+)"/)[1], sub = d.split(/(?=M )/).filter((x) => x.length > 60);
  g.innerHTML = sub.map((x, i) => `<path class="trazo" pathLength="1" d="${x}" style="--i:${i}"/>`).join('') + `<path class="tinta" fill-rule="evenodd" d="${d}"/>`;
  intro.classList.add('dibujar'); let saltado = false, ok; const salto = new Promise((r) => { ok = r; });
  // cualquier gesto (deslizar, tocar o una tecla) adelanta la presentación
  const saltar = (e) => { if (!intro.isConnected || intro.classList.contains('abrir')) return; const directo = e.target.closest?.('.intro .directo') && (e.type === 'pointerdown' || e.key === 'Enter'); if (e.cancelable && (e.type !== 'keydown' || directo)) e.preventDefault(); saltado = true; ok(); if (directo) irRocola(); };   // el botón actúa al apoyar: la presentación se cierra antes de que llegue el clic
  // solo mientras dura: una escucha así deja la rueda esperando al dibujo en equipos lentos
  const gestos = ['wheel', 'touchmove', 'pointerdown', 'keydown'], soltar = () => gestos.forEach((ev) => removeEventListener(ev, saltar, { passive: false }));
  for (const ev of gestos) addEventListener(ev, saltar, { passive: false });
  const espera = (ms) => Promise.race([new Promise((r) => setTimeout(r, ms)), salto]);
  const dibujo = espera(2100).then(() => { intro.classList.add('firma'); return espera(1700); });
  return { dibujo, abrir() { soltar(); raiz.classList.remove('cargando'); intro.classList.add('abrir'); setTimeout(fin, saltado ? 900 : 1700); } };
}

// ---------- arranque
raiz.classList.toggle('con-vina', (params.get('entrada') ?? CONFIG.ENTRADA) === '3d');
pintarTextos(); if (BORRADOR) document.body.insertAdjacentHTML('beforeend', `<p class="borrador">${t('borrador.aviso')}</p>`);
const pre = await presentar().catch(() => ({ dibujo: Promise.resolve(), abrir() { raiz.classList.remove('cargando'); $('#intro')?.remove(); } }));
await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2500))]);
await Promise.all(['600 100px "Cormorant Garamond"', '700 40px "Alegreya SC"', '400 30px "Alegreya Sans"', '500 30px "Alegreya Sans"', '700 30px "Alegreya Sans"', 'italic 400 30px Alegreya', '400 40px "Pinyon Script"', '400 40px "Love Ya Like A Sister"'].map((f) => document.fonts.load(f))).catch(() => {});
try {
  mundo = await crearMundo({ canvas: $('#mundo'), lienzoPelicula: $('#pelicula'), seccion, ids: vinos.map((v) => v.id), fotos: vinos.map((v) => v.foto), metas, dorso, quieto, conVina: raiz.classList.contains('con-vina'), nivelFijo: params.has('nivel') ? +params.get('nivel') : undefined, alElegir: elegir, alSobresalir,
    medidasPantalla: () => { const v = $('#visor'), alto = $('#fijo').clientHeight; return { alto, visor: alto - v.offsetTop, tope: innerWidth / innerHeight < .9 ? 56 : 66 }; },
    datosViaje: (id) => { const v = porId[id], m = marcaDe(v), P = v.paletizado ?? porId['quara-malbec'].paletizado; return { arte: ARTE[id] ?? id, noche: !!v.premium, porPiso: +P.cajas_x_piso, pisos: +P.cajas_x_pallet / +P.cajas_x_piso, logo: new URL(m.logo, document.baseURI).href, proporcion: m.proporcion, color: color(v) }; } });
  mundo.jugable($('#salon')); raiz.classList.add('con-mundo'); window.__mundo = mundo; window.__guion = guion; window.__vitrina = () => vitrina;
} catch (e) { console.warn('Sin 3D, se muestran las fotos:', e); raiz.classList.add('sin-mundo'); sin3d = true; }
await pre.dibujo; pre.abrir(); if (sin3d && !location.hash) ponerVista('catalogo'); visibles(); ruta(); abierta();
