import { CONFIG } from './config.js';
import { crearMundo } from './mundo/escena.js';
import { crearVitrina } from './mundo/vitrina.js';
import { crearOla } from './ola.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const params = new URLSearchParams(location.search), BORRADOR = params.has('borrador');
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const raiz = document.documentElement;
const json = (u, n = 3) => fetch(u).then((r) => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); }).catch((e) => { if (n <= 1) throw e; return new Promise((r) => setTimeout(r, 700)).then(() => json(u, n - 1)); });
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

let guardado = null; try { guardado = localStorage.getItem('idioma'); } catch {}
let idioma = params.get('lang') || guardado || 'es'; if (!['es', 'en'].includes(idioma)) idioma = 'es';
const [es, en, { vinos }, { marcas, acentos }, metas, { frases }] = await Promise.all([json('i18n-76464380/es.json'), json('i18n-76464380/en.json'), json('data-76464380/vinos.json'), json('data-76464380/marcas.json'), json('data-76464380/botellas.json'), json('data-76464380/frases.json')]);
const textos = { es, en };
const t = (k, v = {}) => { const s = k.split('.').reduce((o, p) => o?.[p], textos[idioma]) ?? k; return s.replace(/\{(\w+)\}/g, (_, n) => v[n] ?? ''); };
const l = (v, k) => (idioma === 'en' && v[k + '_en']) || v[k] || '';
const porId = Object.fromEntries(vinos.map((v) => [v.id, v]));
const color = (v) => acentos[v.acento] || '#7b1e3a';
const marcaDe = (v) => marcas.find((m) => m.nombre === v.marca);
const lineaDe = (v) => marcaDe(v)?.lineas.find((x) => x.id === v.linea);
const deLinea = (x) => vinos.filter((v) => v.linea === x).map((v) => v.id);
const corto_ = (params.get('recorrido') || CONFIG.RECORRIDO) !== 'completo'; raiz.classList.toggle('recorrido-corto', corto_); $('#altura').hidden = corto_;
const destacados = CONFIG.DESTACADOS.filter((i) => porId[i]), lineas = { quara: corto_ && destacados.length > 1 ? destacados : deLinea('Quara'), altura: corto_ ? [] : deLinea('Quara Altura'), single: deLinea('Quara Single Vineyard'), fresco: ['quara-fresco-durazno', 'quara-fresco-frutos-rojos', 'quara-fresco-naranja'].filter((i) => porId[i]) };
const corto = (v) => v.nombre.replace(/^Fresco /, '');
const nombreCompleto = (v) => (v.nombre.startsWith(v.marca) ? v.nombre : `${v.marca} ${v.nombre}`);
const formato = (v) => (v.presentacion ? v.presentacion.toLowerCase().replace(/\s*ml/, '').replace('x', '×').replace('1125', idioma === 'es' ? '1.125' : '1,125') + ' ml' : '');
const num = (s) => (idioma === 'en' && s ? String(s).replace(/[.,]/g, (c) => (c === ',' ? '.' : ',')) : s);
const kg = (s) => num(s)?.replace(/\s*KG/i, ' kg');
const frase = (v) => frases[v.id]?.[idioma] ?? { gancho: l(v, 'varietal'), bajada: l(v, 'notas_cata') };
const analisis = (v) => { const a = v.analisis || {}; return [['alcohol', a.alcohol_pct, ' %'], ['acidez', a.acidez_total_gl, ' g/l'], ['azucar', a.azucar_residual_gl, ' g/l'], ['ph', a.ph, '']].filter((x) => x[1]).map(([k, x, u]) => [t('ficha.' + k), num(x) + u]); };
const dorso = (id) => { const v = porId[id]; return { nombre: v.nombre, varietal: l(v, 'varietal'), color: color(v), datos: analisis(v), gancho: frase(v).gancho, cata: frase(v).bajada, caja: formato(v) ? t('ficha.caja_de', { p: formato(v) }) : 'Viñas de Altura' }; };
const logo = (m, cls = '') => `<span class="logo ${cls}" role="img" aria-label="${esc(m.nombre)}" style="--logo:url('${new URL(m.logo, document.baseURI).href}');--prop:${m.proporcion}"></span>`;
const btnFicha = (v, cls = 'boton') => `<a class="${cls}" href="#${v.id}" aria-label="${esc(t('ficha.ver'))}: ${esc(nombreCompleto(v))}">${esc(t('ficha.ver'))}</a>`;

// ---------- textos y secciones armadas desde los datos
function pintarTextos() {
  raiz.lang = idioma; document.title = t('meta.titulo'); $('meta[name=description]').content = t('meta.desc');
  $$('[data-t]').forEach((e) => { e.textContent = t(e.dataset.t); });
  $('#idioma').lang = idioma === 'es' ? 'en' : 'es';
  $('.baja').textContent = t(raiz.classList.contains('con-vina') ? 'hero.baja_vina' : 'hero.baja');
  if (CONFIG.FRASE_HERO[idioma]) $('#hero-sub').textContent = CONFIG.FRASE_HERO[idioma];
  const Q = marcas[0];
  const tarjeta = (v, i, extra = '') => `<article class="tarjeta" data-i="${i}" style="--acento:${color(v)}">${logo(Q)}${extra}<h3 style="font-family:${esc(Q.tipografia).replace(/"/g, "'")}">${esc(corto(v))}</h3><p class="gancho">${esc(frase(v).gancho)}</p><p class="cata">${esc(frase(v).bajada)}</p>${btnFicha(v)}</article>`;
  $('#tarjetas-quara').innerHTML = lineas.quara.map((id, i) => tarjeta(porId[id], i)).join('');
  $('#tarjetas-fresco').innerHTML = lineas.fresco.map((id, i) => tarjeta(porId[id], i, '<p class="sublinea">Fresco</p>')).join('');
  $('#tarjeta-altura').innerHTML = `${logo(Q)}<h2 id="t-altura" style="font-family:'Cormorant Garamond',serif">Altura</h2><p class="gancho">${t('altura.gancho')}</p><p class="cata">${t('altura.texto')}</p><ul class="lista-vinos">${lineas.altura.map((id) => { const v = porId[id]; return `<li><a href="#${id}"><b>${esc(v.nombre)}</b><span>${analisis(v)[0]?.[1] ?? ''}</span></a></li>`; }).join('')}</ul>`;
  $('#tarjeta-altura').style.setProperty('--acento', acentos.plata);
  $('#single-texto').innerHTML = lineas.single.map((id) => `${logo(Q)}<h2 id="t-single">${t('single.titulo')}</h2><p class="single-sub">${t('single.sub')}</p><p>${t('single.texto')}</p>${btnFicha(porId[id], 'boton claro')}`).join('');
  const f = porId[lineas.fresco[1]], P = f.paletizado, d = { peso: kg(f.peso_bruto_caja), n: P.cajas_x_pallet, piso: P.cajas_x_piso, alto: num(P.altura_cm) };
  $('#tarjetas-caja').innerHTML = [1, 2, 3].map((n) => `<article class="tarjeta simple" data-i="${n - 1}"><h3>${t(`caja.p${n}t`, d)}</h3><p>${t(`caja.p${n}`, { ...d, peso: num(P.peso_pallet_kg) })}</p>${n === 3 ? `<a class="boton" href="#catalogo">${t('caja.cta')}</a>` : ''}</article>`).join('');
  pintarFiltros(); pintarGrilla(); pintarContacto(); pintarHistoria(); activarTarjetas(true);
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

// ---------- ficha
const dlg = $('#ficha'); let actual = null, vitrina = null, sin3d = false;
function barras(c) {      // EAN-13 real, dibujado desde el número
  if (!/^\d{13}$/.test(c) || [...c].reduce((s, d, i) => s + d * (i % 2 ? 3 : 1), 0) % 10) return '';
  const A = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'], P = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'][c[0]], inv = (s) => [...s].map((b) => 1 - b).join('');
  let b = '101'; for (let i = 0; i < 6; i++) { const a = A[c[i + 1]]; b += P[i] === 'L' ? a : [...inv(a)].reverse().join(''); } b += '01010'; for (let i = 7; i < 13; i++) b += inv(A[c[i]]); b += '101';
  return `<svg class="ean" viewBox="0 0 95 26" preserveAspectRatio="none" aria-hidden="true"><path d="${[...b].map((x, i) => (x === '1' ? `M${i} 0h1v26h-1z` : '')).join('')}"/></svg>`;
}
function pintarFicha() {
  const v = actual; if (!v) return; const m = marcaDe(v), x = lineaDe(v), P = v.paletizado || {}, A = analisis(v);
  dlg.style.setProperty('--acento', color(v)); dlg.style.setProperty('--letra', m.tipografia); dlg.dataset.fondo = x?.fondo || 'arte';
  const plegado = [['vinedos'], ['vendimia'], ['vinificacion']].filter(([k]) => l(v, k)).map(([k]) => `<details name="proceso"><summary>${t('ficha.' + k)}</summary><p>${esc(l(v, k))}</p></details>`).join('');
  const ean = (k, c) => (c ? `<div class="con-ean"><dt>${t(k)}</dt><dd>${barras(c)}<span>${c}</span></dd></div>` : '');
  const dato = (k, val, u = '') => (val ? `<div><dt>${t('ficha.' + k)}</dt><dd>${val}${u}</dd></div>` : '');
  const tienePdf = !v.premium, cita = x?.titulo && !v.nombre.includes(x.titulo) ? `<p class="sublinea">${esc(x.titulo)}</p>` : '';
  // presentación: solo la botella, el nombre y la frase que vende
  $('#ficha-pres').innerHTML = `${logo(m)}${cita}<h1 id="ficha-t">${esc(corto(v))}${v.anada ? ` ${v.anada}` : ''}</h1><p class="gancho">${esc(frase(v).gancho)}</p><p class="cata">${esc(frase(v).bajada)}</p>
    <p class="acciones"><a class="boton" href="#contacto" data-consulta="${v.id}">${t('ficha.consultar')}</a></p><button type="button" class="toca" id="ver-tecnica">${t('ficha.pista')}</button>`;
  $('#ficha-paisaje').style.backgroundImage = !x?.fondo && metas[v.id]?.capsula ? `url(img/fondos/${v.id}.webp)` : 'none';
  $('#ficha-txt').innerHTML = `<button type="button" class="volver" id="volver-vino">← ${t('ficha.volver')}</button><p class="gancho">${t('ficha.tecnica')}</p><h2 class="t-vino">${esc(nombreCompleto(v))}</h2>
    <p class="varietal">${esc([l(v, 'varietal') !== v.nombre && l(v, 'varietal'), l(v, 'origen')].filter(Boolean).join(' · '))}</p>
    ${v.pendiente ? `<dl class="datos"><div><dt>${t('ficha.varietal')}</dt><dd>${esc(l(v, 'varietal'))}</dd></div><div><dt>${t('ficha.cosecha')}</dt><dd>${v.anada}</dd></div><div><dt>${t('ficha.vina')}</dt><dd>Viña Cabra Corral</dd></div></dl><p class="nota">${t('ficha.pronto')}</p>` : ''}
    ${l(v, 'notas_cata') ? `<h2>${t('ficha.cata')}</h2><p class="nota">${esc(l(v, 'notas_cata'))}</p>` : ''}
    ${A.length ? `<h2>${t('ficha.analisis')}</h2><dl class="analisis">${A.map(([k, n]) => `<div><dd>${n}</dd><dt>${k}</dt></div>`).join('')}</dl>` : ''}
    ${plegado ? `<div class="plegado">${plegado}</div>` : ''}
    ${v.maridaje ? `<h2>${t('ficha.maridaje')}</h2><p>${esc(l(v, 'maridaje'))}</p>` : BORRADOR ? `<p class="falta">${t('borrador.maridaje')}</p>` : ''}
    ${v.presentacion ? `<h2>${t('ficha.caja')}</h2><dl class="datos">${dato('presentacion', formato(v))}${dato('peso', kg(v.peso_bruto_caja))}${dato('pallet', P.cajas_x_pallet)}${dato('piso', P.cajas_x_piso)}${dato('altura', num(P.altura_cm), ' cm')}${dato('peso_pallet', num(P.peso_pallet_kg), ' kg')}${v.ean_caja ? ean('ficha.ean_caja', v.ean_caja) + ean('ficha.ean_botella', v.ean_botella) : `<div class="con-ean"><dt>EAN</dt><dd>${t('ficha.ean_pronto')}</dd></div>`}</dl>` : ''}
    ${tienePdf ? `<p class="acciones"><a class="boton hueco" href="pdf/${idioma === 'en' ? 'en/' : ''}${v.id}.pdf" download>${t('ficha.pdf')}</a></p>` : ''}`;
  $('#vitrina').setAttribute('aria-label', t('ficha.botella3d', { vino: nombreCompleto(v) }));
  $('#ficha-img').src = v.foto; $('#ficha-img').alt = nombreCompleto(v);
  $('#ficha-ant').setAttribute('aria-label', t('ficha.ant')); $('#ficha-sig').setAttribute('aria-label', t('ficha.sig')); $('#ficha-x').setAttribute('aria-label', t('ficha.cerrar'));
}
// De la presentación a la ficha técnica y vuelta: la etiqueta de atrás se despega de la botella y crece hasta ser la ficha.
// En el Single Vineyard la llama cruza la pantalla y la va descubriendo.
let enTecnica = false, pase = null;
function tecnica(si) {
  if (si === enTecnica || !actual) return; enTecnica = si; const hoja = $('#ficha-txt'), pres = $('#ficha-pres'), con3d = dlg.classList.contains('con-3d'); pase?.cancel(); cancelAnimationFrame(tecnica.r);
  hoja.style.clipPath = ''; hoja.inert = !si; pres.inert = si; if (si) hoja.scrollTop = 0; const ms = 1500, telon = con3d && vitrina.tecnica(si, ms, null);
  dlg.classList.toggle('tecnica', si); if (si) hoja.style.visibility = 'visible'; const listo = () => { if (!enTecnica) hoja.style.visibility = ''; }, foco = () => (si ? $('#volver-vino') : $('#ver-tecnica'))?.focus({ preventScroll: true });
  if (quieto || !con3d) { pase = hoja.animate([{ opacity: si ? 0 : 1 }, { opacity: si ? 1 : 0 }], { duration: 200, fill: 'both' }); pase.finished.then(listo, () => {}); foco(); return; }
  const r = hoja.getBoundingClientRect();
  if (telon) { const t0 = performance.now(), paso = () => { const x = vitrina.llamaX(), u = (performance.now() - t0) / ms; hoja.style.clipPath = x <= r.left + 1 ? 'inset(0 101% 0 0)' : `inset(0 ${Math.max(0, r.right - x).toFixed(0)}px 0 0)`; if (u < 1.04) tecnica.r = requestAnimationFrame(paso); else { hoja.style.clipPath = ''; listo(); } }; hoja.style.clipPath = si ? 'inset(0 101% 0 0)' : ''; paso(); foco(); return; }
  const desde = () => { const e = vitrina.etiqueta() ?? { x: r.left, y: r.top, w: r.width / 4, h: r.height / 4 }; return { transform: `translate(${e.x - r.left}px, ${e.y - r.top}px) scale(${e.w / r.width}, ${e.h / r.height})`, opacity: 0 }; };
  const e = desde(), chica = { ...e, opacity: 1, offset: si ? .12 : .88 }, grande = { transform: 'none', opacity: 1 };
  pase = hoja.animate(si ? [e, chica, grande] : [grande, chica, e], { duration: si ? 950 : 700, delay: si ? 330 : 0, easing: si ? 'cubic-bezier(.3, .9, .25, 1)' : 'cubic-bezier(.6, 0, .4, 1)', fill: 'both' }); pase.finished.then(() => { pase.cancel(); listo(); }, () => {}); foco();
}
function abrir(id) {
  enTecnica = false; pase?.cancel(); cancelAnimationFrame(tecnica.r); dlg.classList.remove('tecnica'); { const h = $('#ficha-txt'); h.inert = true; h.style.visibility = h.style.clipPath = ''; $('#ficha-pres').inert = false; }
  actual = porId[id]; pintarFicha(); if (!dlg.open) dlg.showModal(); $('#ficha-txt').scrollTop = 0; dlg.scrollTop = 0; mundo?.activar(false);
  if (sin3d) return; try { vitrina ??= crearVitrina($('#vitrina'), metas, dorso, quieto, { alTocar: () => tecnica(!enTecnica) }); dlg.classList.add('con-3d'); vitrina.mostrar(id).catch(() => dlg.classList.remove('con-3d')); } catch { sin3d = true; dlg.classList.remove('con-3d'); }
}
const vecino = (d) => { const i = vinos.indexOf(actual); history.replaceState(null, '', '#' + vinos[(i + d + vinos.length) % vinos.length].id); ruta(); };
function ruta() { const id = decodeURIComponent(location.hash.slice(1)); if (id === 'catalogo' && vista !== 'catalogo') ponerVista('catalogo'); else if (!id && vista === 'catalogo') ponerVista('presentacion'); if (porId[id]) { if (!dlg.open || actual?.id !== id) abrir(id); } else if (dlg.open) dlg.close(); }
dlg.addEventListener('close', () => { vitrina?.parar(); actual = null; visibles(); if (porId[location.hash.slice(1)]) history.replaceState(null, '', location.pathname + location.search + (vista === 'catalogo' ? '#catalogo' : '')); });
$('#ficha-ant').addEventListener('click', () => vecino(-1)); $('#ficha-sig').addEventListener('click', () => vecino(1));
$('#ficha').addEventListener('click', (e) => { if (e.target.closest('#ver-tecnica') || e.target.id === 'ficha-img') tecnica(true); else if (e.target.closest('#volver-vino')) tecnica(false); });
$('#vitrina').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tecnica(!enTecnica); } if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); vitrina?.giro(e.key === 'ArrowLeft' ? -.6 : .6); } });
addEventListener('hashchange', ruta);

// ---------- dos vistas: la presentación y el catálogo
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
let abierta; const portadaAbierta = new Promise((r) => { abierta = r; });
async function irCatalogo() {
  if (vista === 'catalogo') { scrollTo({ top: 0, behavior: quieto ? 'auto' : 'smooth' }); return; } if (ocupado) return; ocupado = true; await portadaAbierta; const poner = () => { ponerVista('catalogo'); history.pushState(null, '', '#catalogo'); };
  if (quieto) { poner(); ocupado = false; return; } const portada = !sin3d && mundo && raiz.classList.contains('con-vina') && scrollY < ($('#inicio').offsetHeight - innerHeight) * .6;
  if (portada) {           // a toda velocidad por el viñedo, hasta adentro de la uva; de ahí se abre el catálogo
    raiz.classList.add('zambullida'); await mundo.zambullir(1350); poner(); const x = innerWidth / 2, y = innerHeight * .5, R = Math.hypot(innerWidth, innerHeight) * .62; raiz.classList.remove('zambullida'); estallido(x, y);
    await $('main').animate([{ clipPath: `circle(${Math.min(innerWidth, innerHeight) * .07}px at ${x}px ${y}px)` }, { clipPath: `circle(${R}px at ${x}px ${y}px)` }], { duration: 820, easing: 'cubic-bezier(.5, 0, .2, 1)' }).finished.catch(() => {});
  } else { await ola.llenar('#6b1128'); poner(); setTimeout(() => estallido(innerWidth / 2, innerHeight * .55), 180); await ola.vaciar('#6b1128'); }
  ocupado = false;
}
async function irPresentacion(destino) {
  if (ocupado) return; ocupado = true; const poner = () => { if (destino) yPresentacion = 0; ponerVista('presentacion'); history.pushState(null, '', location.pathname + location.search); if (destino && destino !== 'inicio') { const e = document.getElementById(destino); e && scrollTo({ top: e.offsetTop, behavior: 'instant' }); } };
  if (quieto) poner(); else { await ola.llenar('#6b1128'); poner(); await ola.vaciar('#6b1128'); } ocupado = false;
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]'), id = a?.getAttribute('href').slice(1); if (!id || e.ctrlKey || e.metaKey || e.shiftKey) return;
  if (id === 'catalogo') { e.preventDefault(); irCatalogo(); } else if (vista === 'catalogo' && $(`.esc[id="${id}"]`)) { e.preventDefault(); irPresentacion(id); }
});

// ---------- descorche: de la botella del recorrido (o de la grilla) a la presentación del vino
const ola = crearOla($('#ola')), olaFicha = crearOla($('#ola-ficha')); let ocupado = false;
const colorVino = (v) => (v.tipo === 'rosado' ? '#e8877f' : v.tipo === 'blanco' || (v.tipo === 'dulce' && !/tintas/i.test(v.varietal ?? '')) ? '#e6c766' : '#6b1128');
// el vino ya tapa todo: se abre la ficha debajo, sin fundido, y la segunda ola (dentro de la ficha) sigue desde el mismo punto
function pasar(id, c) { dlg.classList.add('de-golpe'); location.hash = id; ruta(); const baja = olaFicha.vaciar(c); ola.quitar(); setTimeout(() => dlg.classList.remove('de-golpe'), 700); return baja; }
async function descorchar(id) {
  if (ocupado) return; const v = porId[id], c = colorVino(v), entrar = () => { location.hash = id; }; if (quieto || sin3d) { entrar(); return; } ocupado = true; raiz.classList.add('descorchando');
  const lleno = new Promise((r) => { const salto = () => setTimeout(() => ola.llenar(c).then(r), 340); if (!mundo?.descorchar(id, c, salto)) ola.llenar(c).then(r); });
  await Promise.race([lleno, new Promise((r) => setTimeout(r, 4000))]); const baja = pasar(id, c); mundo?.tapar(); raiz.classList.remove('descorchando'); await baja; ocupado = false;
}
document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'), id = a && decodeURIComponent(a.getAttribute('href').slice(1)); if (!id || !porId[id] || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); if (a.closest('.ficha-vino')) { if (!ocupado && !quieto && !sin3d) { ocupado = true; const c = colorVino(porId[id]); ola.llenar(c).then(() => pasar(id, c)).finally(() => { ocupado = false; }); } else if (!ocupado) location.hash = id; } else descorchar(id); });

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
  const c = e.target.closest('[data-consulta]'); if (c) { const m = $('#f-mensaje'), x = t('form.me_interesa', { vino: nombreCompleto(porId[c.dataset.consulta]) }); if (!m.value.includes(x)) m.value = (m.value ? m.value.trim() + '\n' : '') + x; dlg.close(); }
  const chip = e.target.closest('.chip'); if (chip) filtrar(chip.dataset.k, chip.dataset.v);
});
$('#limpiar').addEventListener('click', () => { filtro.linea = filtro.tipo = ''; pintarFiltros(); aplicar(); });
$('#idioma').addEventListener('click', () => { idioma = idioma === 'es' ? 'en' : 'es'; try { localStorage.setItem('idioma', idioma); } catch {} pintarTextos(); mundo?.traducir(); });

// ---------- qué tarjeta está activa
let pasoActual = 0, estado = ['', 0], mundo = null;
function activarTarjetas(forzar) {
  const [id, paso] = estado; if (id === 'quara') pasoActual = paso;
  const poner = (cont, i) => $$('.tarjeta', $(cont)).forEach((c) => { const si = +c.dataset.i === i; c.toggleAttribute('data-activa', si); c.inert = !si && !raiz.classList.contains('sin-mundo'); });
  poner('#tarjetas-quara', id === 'quara' ? paso : id === 'inicio' ? 0 : pasoActual); if (id === 'fresco' || forzar) poner('#tarjetas-fresco', id === 'fresco' ? paso : 0); if (id === 'caja' || forzar) poner('#tarjetas-caja', id === 'caja' ? pasoCaja : 0);
}
let pasoCaja = 0;
function alPaso(id, paso, p) {
  if (id === 'caja') { const n = p < .34 ? 0 : p < .55 ? 1 : 2; if (n !== pasoCaja || estado[0] !== id) { pasoCaja = n; estado = [id, paso]; activarTarjetas(); } }
  if (id !== estado[0] || paso !== estado[1]) { estado = [id, paso]; raiz.dataset.escena = id; activarTarjetas(); }
}
// El 3D descansa cuando una sección opaca tapa toda la pantalla.
const solidos = $$('.solido');
function visibles() { const tapa = solidos.some((s) => { const r = s.getBoundingClientRect(); return r.top <= 0 && r.bottom >= innerHeight; }); mundo?.activar(vista === 'presentacion' && !tapa && !dlg.open); $('#cabecera').classList.toggle('sobre-papel', solidos.some((s) => { const r = s.getBoundingClientRect(); return r.top < 40 && r.bottom > 40; })); $('#cabecera').classList.toggle('sobre-vina', vista === 'presentacion' && raiz.classList.contains('con-vina') && scrollY > innerHeight * .5 && scrollY < ($('#inicio').offsetHeight - innerHeight) * .76); $('#cabecera').classList.toggle('sobre-noche', vista === 'presentacion' && (() => { const r = $('#single').getBoundingClientRect(); return r.top < innerHeight * .45 && r.bottom > innerHeight * .62; })()); $('#cabecera').classList.toggle('arriba', vista === 'presentacion' && scrollY < innerHeight * .8); }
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
  const saltar = (e) => { if (!intro.isConnected || intro.classList.contains('abrir')) return; const directo = e.target.closest?.('.intro .directo') && (e.type === 'pointerdown' || e.key === 'Enter'); if (e.cancelable && (e.type !== 'keydown' || directo)) e.preventDefault(); saltado = true; ok(); if (directo) irCatalogo(); };   // el botón actúa al apoyar: la presentación se cierra antes de que llegue el clic
  // solo mientras dura: una escucha así deja la rueda esperando al dibujo en equipos lentos
  const gestos = ['wheel', 'touchmove', 'pointerdown', 'keydown'], soltar = () => gestos.forEach((ev) => removeEventListener(ev, saltar, { passive: false }));
  for (const ev of gestos) addEventListener(ev, saltar, { passive: false });
  const espera = (ms) => Promise.race([new Promise((r) => setTimeout(r, ms)), salto]);
  const dibujo = espera(2100).then(() => { intro.classList.add('firma'); return espera(1700); });
  return { dibujo, abrir() { soltar(); raiz.classList.remove('cargando'); intro.classList.add('abrir'); setTimeout(fin, saltado ? 900 : 1700); } };
}

// Distancia desde arriba hasta donde empieza el texto de cada escena, para encuadrar la botella en el lugar libre.
const topeTexto = (id) => { if (id === 'caja') return Math.min(...$$('#tarjetas-caja .tarjeta').map((e) => e.offsetTop)); if (id === 'single') return $('#single-texto').offsetTop; const p = $(`#${id} .pista`); return p.offsetTop - 6; };

// ---------- arranque
const entrada = ['3d', 'etiqueta'].includes(params.get('entrada')) ? params.get('entrada') : CONFIG.ENTRADA; raiz.classList.toggle('con-vina', entrada === '3d');
pintarTextos(); if (BORRADOR) document.body.insertAdjacentHTML('beforeend', `<p class="borrador">${t('borrador.aviso')}</p>`);
const pres = await presentar().catch(() => ({ dibujo: Promise.resolve(), abrir() { raiz.classList.remove('cargando'); $('#intro')?.remove(); } }));
await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2500))]);
await Promise.all(['600 100px "Cormorant Garamond"', '700 40px "Alegreya SC"', '400 30px "Alegreya Sans"', '500 30px "Alegreya Sans"', '700 30px "Alegreya Sans"', 'italic 400 30px Alegreya'].map((f) => document.fonts.load(f))).catch(() => {});
try {
  const pal = porId[lineas.fresco[1]].paletizado;
  mundo = await crearMundo({ canvas: $('#mundo'), lienzoPelicula: $('#pelicula'), nivelFijo: params.has('nivel') ? +params.get('nivel') : undefined, secciones: $$('[data-escena]:not([hidden])'), metas, lineas, dorso, quieto, alPaso, topeTexto, entrada, nombre3d: (id) => porId[id].nombre.toUpperCase(), pallet: { porPiso: +pal.cajas_x_piso, pisos: +pal.cajas_x_pallet / +pal.cajas_x_piso } });
  $$('.gira').forEach((el) => mundo.girable(el, (e) => { const id = estado[0] === 'fresco' ? lineas.fresco[estado[1]] : ['quara', 'altura', 'single'].includes(estado[0]) ? mundo.cual(e.clientX, e.clientY) : null; if (id) descorchar(id); }));
  $$('.gira').forEach((el) => el.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !el.classList.contains('girando')) el.style.cursor = estado[0] !== 'caja' && (estado[0] === 'fresco' || mundo.cual(e.clientX, e.clientY)) ? 'pointer' : ''; }, { passive: true }));
  raiz.classList.add('con-mundo'); window.__mundo = mundo;
} catch (e) { console.warn('Sin 3D, se muestran las fotos:', e); raiz.classList.add('sin-mundo'); sin3d = true; activarTarjetas(true); }
await pres.dibujo; pres.abrir(); mundo?.asomar(); visibles(); ruta(); abierta();
