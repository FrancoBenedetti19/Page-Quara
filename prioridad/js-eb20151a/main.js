import { CONFIG } from './config.js';
import { crearMundo } from './mundo/escenario.js';
import { crearVitrina } from './mundo/vitrina.js';
import { crearPresentacion } from './vino.js';
import { crearOla } from './ola.js';
import { crearCasa } from './casa.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const params = new URLSearchParams(location.search), BORRADOR = params.has('borrador');
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const raiz = document.documentElement;
const json = (u, n = 3) => fetch(u).then((r) => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); }).catch((e) => { if (n <= 1) throw e; return new Promise((r) => setTimeout(r, 700)).then(() => json(u, n - 1)); });
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

let guardado = null; try { guardado = localStorage.getItem('idioma'); } catch {}
let idioma = params.get('lang') || guardado || 'es'; if (!['es', 'en'].includes(idioma)) idioma = 'es';
const [es, en, { vinos: sueltos }, { marcas, acentos }, metas, { frases }, capitulos] = await Promise.all([json('i18n-eb20151a/es.json'), json('i18n-eb20151a/en.json'), json('data-eb20151a/vinos.json'), json('data-eb20151a/marcas.json'), json('data-eb20151a/botellas.json'), json('data-eb20151a/frases.json'), json('data-eb20151a/capitulos.json')]);
const vinos = [...sueltos].sort((a, b) => CONFIG.PRIORIDAD.indexOf(a.linea) - CONFIG.PRIORIDAD.indexOf(b.linea) || CONFIG.PRIMERO.includes(b.id) - CONFIG.PRIMERO.includes(a.id));      // la prioridad comercial manda en todo el sitio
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
  $$('[data-alt]').forEach((e) => { e.alt = t(e.dataset.alt); });
  $('#menu').setAttribute('aria-label', t('nav.menu')); $('#idioma').lang = idioma === 'es' ? 'en' : 'es';
  $('.baja').textContent = t(raiz.classList.contains('con-vina') ? 'hero.baja_vina' : 'hero.baja');
  if (CONFIG.FRASE_HERO[idioma]) $('#hero-sub').textContent = CONFIG.FRASE_HERO[idioma];
  $('#indice').innerHTML = vinos.map((v) => `<a href="#${v.id}">${esc(t('desfile.ver', { vino: nombreCompleto(v) }))}</a>`).join('');
  const ig = $('#red-instagram'), gm = $('#red-gmail'); ig.hidden = !CONFIG.INSTAGRAM; ig.href = CONFIG.INSTAGRAM; ig.setAttribute('aria-label', t('nav.instagram')); ig.title = 'Instagram';
  if (CONFIG.EMAIL) { gm.href = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(CONFIG.EMAIL)}`; gm.target = '_blank'; gm.rel = 'noopener'; } gm.classList.toggle('pronto', !CONFIG.EMAIL); gm.setAttribute('role', CONFIG.EMAIL ? 'link' : 'img'); gm.title = t(CONFIG.EMAIL ? 'nav.gmail' : 'nav.gmail_pronto'); gm.setAttribute('aria-label', gm.title);
  rotular(); pintarFiltros(); pintarGrilla(); pintarContacto(); pintarHistoria();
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

// ---------- el desfile: una parada por vino en las líneas prioritarias y una por grupo en las demás
const PALETA = { 'quara-fresco-durazno': 'durazno', 'quara-fresco-frutos-rojos': 'frutos', 'quara-fresco-naranja': 'naranja', 'Quara Altura': 'altura', 'Quara Single Vineyard': 'noche' }, MUNDO = { 'Quara Fresco': 'color', Quara: 'paisaje', 'Quara Altura': 'paisaje', 'Quara Single Vineyard': 'noche', 'Cuesta del Solar': 'mesa', Pecado: 'rojo' };
const ROTULO = { 'Quara Altura': 'ALTURA', 'Quara Single Vineyard': 'SINGLE VINEYARD' };
const paradas = CONFIG.PRIORIDAD.flatMap((l) => { const ids = deLinea(l), una = (clave, xs) => ({ clave, linea: l, ids: xs, peso: CONFIG.PESO[l] ?? 1, mundo: MUNDO[l] ?? 'paisaje', paleta: PALETA[clave] ?? (l === 'Quara' ? clave : 'quara-malbec'), nombre: ['mesa', 'rojo'].includes(MUNDO[l]) ? null : ROTULO[l] ?? corto(porId[xs[0]]).toUpperCase() }); return !ids.length ? [] : CONFIG.DE_A_UNO.includes(l) ? ids.map((id) => una(id, [id])) : [una(l, ids)]; });
const total = paradas.reduce((s, p) => s + p.peso, 0), portada = $('#inicio'), tira = $('#tira'); tira.style.setProperty('--largo', Math.round((total + 1) * 100)); let enParada = null;
function rotular() {
  const p = paradas[enParada], e = $('#rotulos'); e.classList.toggle('noche', !!p && ['noche', 'rojo'].includes(p.mundo)); if (!p) { e.classList.remove('hay'); return; } const m = marcaDe(porId[p.ids[0]]), varios = p.ids.length > 1;
  e.style.setProperty('--letra', m.tipografia); e.classList.toggle('varios', varios); e.innerHTML = p.ids.map((id) => `<a href="#${id}" data-id="${id}" aria-label="${esc(t('desfile.ver', { vino: nombreCompleto(porId[id]) }))}">${varios ? esc(corto(porId[id]).replace(/ de Altura 2022| 2022/, '').replace(/ ?Magnum ?/, ' ').replace('Patero Tinto', 'Patero').trim()) : esc(t('desfile.toca'))}</a>`).join('') + (varios ? `<p>${esc(t('desfile.toca_varios'))}</p>` : ''); e.classList.add('hay'); acomodar();
}
// en los grupos, cada nombre va debajo de su botella
function acomodar() { if (enParada === null || !mundo) return; $$('#rotulos a').forEach((a) => { const c = $('#rotulos').classList.contains('varios') && mundo.caja2d(a.dataset.id); const w = a.offsetWidth / 2 + 6; a.style.left = c ? `${Math.min(innerWidth - w, Math.max(w, c.x)).toFixed(1)}px` : ''; }); }
const alCambiar = (i) => { enParada = i; rotular(); visibles(); }; alCambiar.mover = acomodar;
const yVinos = () => mundo?.yDe(0) ?? tira.offsetTop, deslizar = (hasta, ms) => new Promise((r) => { const de = scrollY, t0 = performance.now(); (function f() { const u = Math.min(1, (performance.now() - t0) / ms), k = u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2; scrollTo({ top: de + (hasta - de) * k, behavior: 'instant' }); if (u < 1) requestAnimationFrame(f); else r(); })(); });
let abierta; const portadaAbierta = new Promise((r) => { abierta = r; });
// por el viñedo, a toda velocidad, hasta el primer vino
async function irVinos() {
  if (ocupado) return; ocupado = true; await portadaAbierta; if (sin3d) { ocupado = false; return irCatalogo(); }
  if (vista === 'catalogo') { const p = () => { ponerVista('presentacion'); scrollTo({ top: yVinos(), behavior: 'instant' }); history.pushState(null, '', location.pathname + location.search); }; if (quieto) p(); else { await ola.llenar('#6b1128'); p(); await ola.vaciar('#6b1128'); } } else if (quieto) scrollTo({ top: yVinos(), behavior: 'instant' }); else await deslizar(yVinos(), Math.abs(yVinos() - scrollY) > innerHeight ? 3000 : 700); ocupado = false;
}
// tocar una botella: se descorcha, el vino llena la pantalla y aparece su presentación
async function descorchar(id) {
  if (ocupado) return; const c = capitulos.vinos[id].copa; if (quieto || sin3d || !mundo) { location.hash = id; return; } ocupado = true; raiz.classList.add('descorchando');
  const lleno = new Promise((r) => { const salto = () => setTimeout(() => ola.llenar(c).then(r), 260); if (!mundo.descorchar(id, c, salto)) ola.llenar(c).then(r); }); await Promise.race([lleno, new Promise((r) => setTimeout(r, 4000))]); const baja = pasar(id, c); mundo.tapar(); raiz.classList.remove('descorchando'); await baja; ocupado = false;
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
  $('#vitrina').setAttribute('aria-label', t('ficha.botella3d', { vino: nombreCompleto(v) })); $('#ficha-img').src = v.foto; $('#ficha-img').alt = nombreCompleto(v);
  $('#ficha-ant').setAttribute('aria-label', t('ficha.ant')); $('#ficha-sig').setAttribute('aria-label', t('ficha.sig')); $('#ficha-x').setAttribute('aria-label', t('ficha.cerrar')); $('#ficha-volver').textContent = '← ' + t(vista === 'catalogo' ? 'nav.catalogo' : 'ficha.rocola');
}
function abrir(id) {
  actual = porId[id]; if (!dlg.open) dlg.showModal(); if (!sin3d) try { vitrina ??= crearVitrina($('#vitrina'), metas, dorso, quieto); dlg.classList.add('con-3d'); } catch { sin3d = true; dlg.classList.remove('con-3d'); }
  pintarFicha(); mundo?.activar(false); if (!sin3d) { const C = capitulos.vinos[id]; vitrina.mostrar(id, { copa: C.copa, aromas: C.aromas, tipoClaro: esClaro(actual), pallet: actual.paletizado ? { arte: ARTE[id] ?? id, noche: !!actual.premium, porPiso: +actual.paletizado.cajas_x_piso, pisos: +actual.paletizado.cajas_x_pallet / +actual.paletizado.cajas_x_piso } : null }).catch(() => dlg.classList.remove('con-3d')); } guion.abrir();
}
const vecino = async (d) => { if (ocupado || !actual) return; const v = vinos[(vinos.indexOf(actual) + d + vinos.length) % vinos.length], ir = () => { history.replaceState(null, '', '#' + v.id); ruta(); }; if (quieto) return ir(); ocupado = true; const c = capitulos.vinos[v.id].copa; await olaFicha.llenar(c, 480); ir(); ocupado = false; await olaFicha.vaciar(c, 700); };
function ruta() { const id = decodeURIComponent(location.hash.slice(1)); if (id === 'catalogo' && vista !== 'catalogo') ponerVista('catalogo'); else if (!id && vista === 'catalogo' && !sin3d) ponerVista('presentacion'); if (porId[id]) { if (!dlg.open || actual?.id !== id) abrir(id); } else if (dlg.open) dlg.close(); }
dlg.addEventListener('close', () => { const ultimo = actual?.id; vitrina?.parar(); guion.cerrar(); actual = null; if (porId[location.hash.slice(1)]) history.replaceState(null, '', location.pathname + location.search + (vista === 'catalogo' ? '#catalogo' : '')); if (vista === 'presentacion' && !dlg.dataset.sale && mundo && ultimo) { const i = mundo.parada(ultimo); if (i >= 0 && i !== enParada) scrollTo({ top: mundo.yDe(i), behavior: 'instant' }); } delete dlg.dataset.sale; visibles(); });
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
  const ir = { catalogo: irCatalogo, tira: irVinos, inicio: irInicio }[id]; if (ir) { e.preventDefault(); ir(); return; }
  if (porId[id]) { e.preventDefault(); if (ocupado) return; if (quieto || sin3d) { location.hash = id; return; } if (a.closest('#rotulos')) { descorchar(id); return; } ocupado = true; const c = capitulos.vinos[id].copa; ola.llenar(c).then(() => pasar(id, c)).finally(() => { ocupado = false; }); }
});
// el vino ya tapa todo: se abre la presentación debajo, sin fundido, y la segunda ola (dentro de ella) sigue desde el mismo punto
const ola = crearOla($('#ola')), olaFicha = crearOla($('#ola-ficha')); let ocupado = false;
function pasar(id, c) { dlg.classList.add('de-golpe'); location.hash = id; ruta(); const baja = olaFicha.vaciar(c); ola.quitar(); setTimeout(() => dlg.classList.remove('de-golpe'), 700); return baja; }

crearCasa($('#casa'), quieto); for (const i of $$('#casa img')) { i.srcset = i.dataset.srcset; i.src = i.dataset.src; }      // recién ahora: con la página ya de su largo, loading=lazy sabe que están lejos

// ---------- formulario
const form = $('#form'), aviso = $('#form-aviso');
form.addEventListener('submit', async (e) => {
  e.preventDefault(); form.classList.add('probado'); if (!form.reportValidity()) return;
  if (!CONFIG.FORM_ENDPOINT) { aviso.textContent = t('form.prototipo'); return; }
  aviso.textContent = t('form.enviando');
  try { const r = await fetch(CONFIG.FORM_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(form))) }); if (!r.ok) throw 0; aviso.textContent = t('form.ok'); form.reset(); form.classList.remove('probado'); } catch { aviso.textContent = t('form.error'); }
});

// ---------- navegación
const menu = $('#menu'), abrirMenu = (x) => { menu.setAttribute('aria-expanded', x); menu.setAttribute('aria-label', t(x ? 'nav.cerrar_menu' : 'nav.menu')); };
menu.addEventListener('click', () => abrirMenu(menu.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('click', (e) => { if (!e.target.closest('#menu') && (e.target.closest('#enlaces a, #enlaces button') || !e.target.closest('.cabecera'))) abrirMenu(false); }); addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') { abrirMenu(false); menu.focus(); } }); addEventListener('scroll', () => { if (menu.getAttribute('aria-expanded') === 'true') abrirMenu(false); }, { passive: true });
document.addEventListener('click', (e) => {
  const c = e.target.closest('[data-consulta]'); if (c) { const m = $('#f-mensaje'), x = t('form.me_interesa', { vino: nombreCompleto(porId[c.dataset.consulta]) }); if (!m.value.includes(x)) m.value = (m.value ? m.value.trim() + '\n' : '') + x; dlg.dataset.sale = 1; dlg.close(); }
  const chip = e.target.closest('.chip'); if (chip) filtrar(chip.dataset.k, chip.dataset.v);
});
$('#limpiar').addEventListener('click', () => { filtro.linea = filtro.tipo = ''; pintarFiltros(); aplicar(); });
$('#idioma').addEventListener('click', () => { idioma = idioma === 'es' ? 'en' : 'es'; try { localStorage.setItem('idioma', idioma); } catch {} pintarTextos(); mundo?.traducir(); });
// El 3D descansa cuando una sección opaca tapa toda la pantalla.
const solidos = $$('.solido');
function visibles() {
  // la portada se va al empezar a bajar (por código y no con animation-timeline, que falta en los iPhone anteriores a iOS 26)
  const ida = Math.min(1, scrollY / (innerHeight * .42)), cubre = $('#portada').style; cubre.opacity = ida < .4 ? 1 : (1 - ida) / .6; cubre.transform = `translateY(${ida * -40}px)`; cubre.visibility = ida >= 1 ? 'hidden' : 'visible';
  const R = solidos.map((s) => s.getBoundingClientRect()), tapa = R.some((r) => r.top <= 0 && r.bottom >= innerHeight), pre = vista === 'presentacion'; mundo?.activar(pre && !tapa && !dlg.open);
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
  const saltar = (e) => { if (!intro.isConnected || intro.classList.contains('abrir')) return; const directo = e.target.closest?.('.intro .directo') && (e.type === 'pointerdown' || e.key === 'Enter'); if (e.cancelable && (e.type !== 'keydown' || directo)) e.preventDefault(); saltado = true; ok(); if (directo) irVinos(); };   // el botón actúa al apoyar: la presentación se cierra antes de que llegue el clic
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
  const L = (m, tinta, esc) => ({ src: new URL(m.logo, document.baseURI).href, proporcion: m.proporcion, tinta, esc });
  mundo = await crearMundo({ canvas: $('#mundo'), lienzoPelicula: $('#pelicula'), portada, tira, paradas, metas, dorso, vino: (id) => capitulos.vinos[id].copa, logos: { mesa: L(marcas[1], '#4a1c24', 4.7), rojo: L(marcas[2], '#ffe9e2', 7.4) }, quieto, conVina: raiz.classList.contains('con-vina'), nivelFijo: params.has('nivel') ? +params.get('nivel') : undefined, alElegir: descorchar, alCambiar,
    medidasPantalla: () => { const v = innerWidth / innerHeight < .9; return { tope: $('#cabecera').offsetHeight + (v ? 6 : 8), pie: $('#rotulos').offsetHeight + (v ? 34 : 38) }; } });
  mundo.jugable($('#gira')); raiz.classList.add('con-mundo'); window.__mundo = mundo; window.__guion = guion; window.__vitrina = () => vitrina; window.__paradas = paradas;
} catch (e) { console.warn('Sin 3D, se muestran las fotos:', e); raiz.classList.add('sin-mundo'); sin3d = true; }
await pre.dibujo; pre.abrir(); if (sin3d && !location.hash) ponerVista('catalogo'); visibles(); ruta(); abierta();
