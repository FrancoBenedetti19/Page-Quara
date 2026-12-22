import { CONFIG } from './config.js';
import { crearMundo } from './mundo/escena.js';
import { crearVitrina } from './mundo/vitrina.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const params = new URLSearchParams(location.search), BORRADOR = params.has('borrador');
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const raiz = document.documentElement;
const json = (u, n = 3) => fetch(u).then((r) => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); }).catch((e) => { if (n <= 1) throw e; return new Promise((r) => setTimeout(r, 700)).then(() => json(u, n - 1)); });
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

let guardado = null; try { guardado = localStorage.getItem('idioma'); } catch {}
let idioma = params.get('lang') || guardado || 'es'; if (!['es', 'en'].includes(idioma)) idioma = 'es';
const [es, en, { vinos }, { marcas, acentos }, metas] = await Promise.all([json('i18n-f1757fa5/es.json'), json('i18n-f1757fa5/en.json'), json('data-f1757fa5/vinos.json'), json('data-f1757fa5/marcas.json'), json('data-f1757fa5/botellas.json')]);
const textos = { es, en };
const t = (k, v = {}) => { const s = k.split('.').reduce((o, p) => o?.[p], textos[idioma]) ?? k; return s.replace(/\{(\w+)\}/g, (_, n) => v[n] ?? ''); };
const l = (v, k) => (idioma === 'en' && v[k + '_en']) || v[k] || '';
const porId = Object.fromEntries(vinos.map((v) => [v.id, v]));
const color = (v) => acentos[v.acento] || '#7b1e3a';
const marcaDe = (v) => marcas.find((m) => m.nombre === v.marca);
const lineaDe = (v) => marcaDe(v)?.lineas.find((x) => x.id === v.linea);
const deLinea = (x) => vinos.filter((v) => v.linea === x).map((v) => v.id);
const lineas = { quara: deLinea('Quara'), altura: deLinea('Quara Altura'), single: deLinea('Quara Single Vineyard'), fresco: ['quara-fresco-durazno', 'quara-fresco-frutos-rojos', 'quara-fresco-naranja'].filter((i) => porId[i]) };
const corto = (v) => v.nombre.replace(/^Fresco /, '');
const nombreCompleto = (v) => (v.nombre.startsWith(v.marca) ? v.nombre : `${v.marca} ${v.nombre}`);
const formato = (v) => (v.presentacion ? v.presentacion.toLowerCase().replace(/\s*ml/, '').replace('x', '×').replace('1125', idioma === 'es' ? '1.125' : '1,125') + ' ml' : '');
const num = (s) => (idioma === 'en' && s ? String(s).replace(/[.,]/g, (c) => (c === ',' ? '.' : ',')) : s);
const kg = (s) => num(s)?.replace(/\s*KG/i, ' kg');
const analisis = (v) => { const a = v.analisis || {}; return [['alcohol', a.alcohol_pct, ' %'], ['acidez', a.acidez_total_gl, ' g/l'], ['azucar', a.azucar_residual_gl, ' g/l'], ['ph', a.ph, '']].filter((x) => x[1]).map(([k, x, u]) => [t('ficha.' + k), num(x) + u]); };
const dorso = (id) => { const v = porId[id]; return { nombre: v.nombre, varietal: l(v, 'varietal'), color: color(v), datos: analisis(v), cata: l(v, 'notas_cata') || t('ficha.pronto'), caja: formato(v) ? t('ficha.caja_de', { p: formato(v) }) : 'Viñas de Altura' }; };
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
  const tarjeta = (v, i, extra = '') => `<article class="tarjeta" data-i="${i}" style="--acento:${color(v)}">${logo(Q)}${extra}<h3 style="font-family:${esc(Q.tipografia).replace(/"/g, "'")}">${esc(corto(v))}</h3>${v.varietal && v.varietal !== v.nombre ? `<p class="varietal">${esc(l(v, 'varietal'))}</p>` : ''}<p class="cata">${esc(l(v, 'notas_cata').split('. ').slice(0, 2).join('. ').replace(/\.?$/, '.'))}</p>${analisis(v).length ? `<dl>${analisis(v).map(([k, x]) => `<div><dt>${k}</dt><dd>${x}</dd></div>`).join('')}</dl>` : ''}${btnFicha(v)}</article>`;
  $('#tarjetas-quara').innerHTML = lineas.quara.map((id, i) => tarjeta(porId[id], i)).join('');
  $('#tarjetas-fresco').innerHTML = lineas.fresco.map((id, i) => tarjeta(porId[id], i, '<p class="sublinea">Fresco</p>')).join('');
  $('#tarjeta-altura').innerHTML = `${logo(Q)}<h2 id="t-altura" style="font-family:'Cormorant Garamond',serif">Altura</h2><p class="cata">${t('altura.texto')}</p><ul class="lista-vinos">${lineas.altura.map((id) => { const v = porId[id]; return `<li><a href="#${id}"><b>${esc(v.nombre)}</b><span>${analisis(v)[0]?.[1] ?? ''}</span></a></li>`; }).join('')}</ul>`;
  $('#tarjeta-altura').style.setProperty('--acento', acentos.plata);
  $('#single-texto').innerHTML = lineas.single.map((id) => `${logo(Q)}<h2 id="t-single">${t('single.titulo')}</h2><p class="single-sub">${t('single.sub')}</p><p>${t('single.texto')}</p>${btnFicha(porId[id], 'boton claro')}`).join('');
  const f = porId[lineas.fresco[1]], P = f.paletizado, d = { peso: kg(f.peso_bruto_caja), n: P.cajas_x_pallet, piso: P.cajas_x_piso, alto: num(P.altura_cm) };
  $('#tarjetas-caja').innerHTML = [1, 2, 3].map((n) => `<article class="tarjeta simple" data-i="${n - 1}"><h3>${t(`caja.p${n}t`, d)}</h3><p>${t(`caja.p${n}`, { ...d, peso: num(P.peso_pallet_kg) })}</p></article>`).join('');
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
    return `<section class="grupo ${x.destacada ? 'destacada' : ''} g-${m.id}" data-linea="${esc(x.id)}" data-n="${vs.length}" style="--marca:${m.color};--letra:${esc(m.tipografia).replace(/&quot;/g, "'")}">
      <header>${logo(m)}${x.titulo ? `<h3>${esc(x.titulo)}</h3>` : `<h3 class="vh">${esc(m.nombre)}</h3>`}<p>${esc(x.texto[idioma])}</p></header>
      <div class="fila">${vs.map((v) => `<a class="ficha-vino f-${x.fondo || 'arte'}" href="#${v.id}" data-id="${v.id}" style="--acento:${color(v)};view-transition-name:v-${v.id}">
        <span class="papel">${x.fondo === 'fruta' ? `<img class="arte" src="img/cajas/${{ 'quara-fresco-durazno': 'durazno', 'quara-fresco-frutos-rojos': 'frutos', 'quara-fresco-naranja': 'naranja' }[v.id] || 'frutos'}-frente.webp" alt="" loading="lazy">` : !x.fondo && metas[v.id]?.capsula ? `<img class="arte" src="img/fondos/${v.id}.webp" alt="" loading="lazy">` : ''}
        <img class="bot" src="${v.foto}" alt="${esc(nombreCompleto(v))}" width="${Math.round(1200 * (metas[v.id]?.proporcion ?? .25))}" height="1200" loading="lazy"></span>
        <span class="rotulo"><b>${esc(corto(v))}</b><small>${esc([l(v, 'varietal') !== v.nombre && l(v, 'varietal'), formato(v)].filter(Boolean).join(' · '))}</small></span></a>`).join('')}</div></section>`;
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
  const tienePdf = !v.premium;
  $('#ficha-txt').innerHTML = `${logo(m)}${x?.titulo && !v.nombre.startsWith(x.titulo) && !v.nombre.includes(x.titulo) ? `<p class="sublinea">${esc(x.titulo)}</p>` : ''}<h1 id="ficha-t">${esc(corto(v))}${v.anada ? ` ${v.anada}` : ''}</h1>
    <p class="varietal">${esc([l(v, 'varietal') !== v.nombre && l(v, 'varietal'), l(v, 'origen')].filter(Boolean).join(' · '))}</p>
    ${l(v, 'notas_cata') ? `<p class="cata">${esc(l(v, 'notas_cata'))}</p>` : ''}${v.pendiente ? `<p class="cata">${t('single.texto')}</p><p>${t('ficha.pronto')}</p>` : ''}
    ${A.length ? `<h2>${t('ficha.analisis')}</h2><dl class="analisis">${A.map(([k, n]) => `<div><dd>${n}</dd><dt>${k}</dt></div>`).join('')}</dl>` : ''}
    ${plegado ? `<div class="plegado">${plegado}</div>` : ''}
    ${v.maridaje ? `<h2>${t('ficha.maridaje')}</h2><p>${esc(l(v, 'maridaje'))}</p>` : BORRADOR ? `<p class="falta">${t('borrador.maridaje')}</p>` : ''}
    ${v.presentacion ? `<h2>${t('ficha.caja')}</h2><dl class="datos">${dato('presentacion', formato(v))}${dato('peso', kg(v.peso_bruto_caja))}${dato('pallet', P.cajas_x_pallet)}${dato('piso', P.cajas_x_piso)}${dato('altura', num(P.altura_cm), ' cm')}${dato('peso_pallet', num(P.peso_pallet_kg), ' kg')}${v.ean_caja ? ean('ficha.ean_caja', v.ean_caja) + ean('ficha.ean_botella', v.ean_botella) : `<div class="con-ean"><dt>EAN</dt><dd>${t('ficha.ean_pronto')}</dd></div>`}</dl>` : ''}
    <p class="acciones"><a class="boton" href="#contacto" data-consulta="${v.id}">${t('ficha.consultar')}</a>${tienePdf ? `<a class="boton hueco" href="pdf/${idioma === 'en' ? 'en/' : ''}${v.id}.pdf" download>${t('ficha.pdf')}</a>` : ''}</p>`;
  $('#vitrina').setAttribute('aria-label', t('ficha.botella3d', { vino: nombreCompleto(v) }));
  $('#ficha-img').src = v.foto; $('#ficha-img').alt = nombreCompleto(v);
  $('#ficha-ant').setAttribute('aria-label', t('ficha.ant')); $('#ficha-sig').setAttribute('aria-label', t('ficha.sig')); $('#ficha-x').setAttribute('aria-label', t('ficha.cerrar'));
}
function abrir(id) {
  actual = porId[id]; pintarFicha(); if (!dlg.open) dlg.showModal(); $('#ficha-txt').scrollTop = 0; dlg.scrollTop = 0; mundo?.activar(false);
  if (sin3d) return; try { vitrina ??= crearVitrina($('#vitrina'), metas, dorso, quieto); dlg.classList.add('con-3d'); vitrina.mostrar(id).catch(() => dlg.classList.remove('con-3d')); } catch { sin3d = true; dlg.classList.remove('con-3d'); }
}
const vecino = (d) => { const i = vinos.indexOf(actual); history.replaceState(null, '', '#' + vinos[(i + d + vinos.length) % vinos.length].id); ruta(); };
function ruta() { const id = decodeURIComponent(location.hash.slice(1)); if (porId[id]) abrir(id); else if (dlg.open) dlg.close(); }
dlg.addEventListener('close', () => { vitrina?.parar(); actual = null; visibles(); if (porId[location.hash.slice(1)]) history.replaceState(null, '', location.pathname + location.search); });
$('#ficha-ant').addEventListener('click', () => vecino(-1)); $('#ficha-sig').addEventListener('click', () => vecino(1));
$('#vitrina').addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); vitrina?.giro(e.key === 'ArrowLeft' ? -.6 : .6); } });
addEventListener('hashchange', ruta);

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
function visibles() { const tapa = solidos.some((s) => { const r = s.getBoundingClientRect(); return r.top <= 0 && r.bottom >= innerHeight; }); mundo?.activar(!tapa && !dlg.open); $('#cabecera').classList.toggle('sobre-papel', solidos.some((s) => { const r = s.getBoundingClientRect(); return r.top < 40 && r.bottom > 40; })); $('#cabecera').classList.toggle('sobre-vina', raiz.classList.contains('con-vina') && scrollY > innerHeight * .8 && scrollY < innerHeight * 3.2); $('#cabecera').classList.toggle('sobre-noche', (() => { const r = $('#single').getBoundingClientRect(); return r.top < innerHeight * .45 && r.bottom > innerHeight * .62; })()); $('#cabecera').classList.toggle('arriba', scrollY < innerHeight * .8); }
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
  const saltar = (e) => { if (!intro.isConnected || intro.classList.contains('abrir')) return; if (e.cancelable && e.type !== 'keydown') e.preventDefault(); saltado = true; ok(); };
  // solo mientras dura: una escucha así deja la rueda esperando al dibujo en equipos lentos
  const gestos = ['wheel', 'touchmove', 'pointerdown', 'keydown'], soltar = () => gestos.forEach((ev) => removeEventListener(ev, saltar, { passive: false }));
  for (const ev of gestos) addEventListener(ev, saltar, { passive: false });
  const espera = (ms) => Promise.race([new Promise((r) => setTimeout(r, ms)), salto]);
  const dibujo = espera(2100).then(() => { intro.classList.add('firma'); return espera(1700); });
  return { dibujo, abrir() { soltar(); raiz.classList.remove('cargando'); intro.classList.add('abrir'); setTimeout(fin, saltado ? 900 : 1700); } };
}

// Distancia desde arriba hasta donde empieza el texto de cada escena, para encuadrar la botella en el lugar libre.
const topeTexto = (id) => { const xs = $$({ quara: '#tarjetas-quara .tarjeta', altura: '#tarjeta-altura', single: '#single-texto', fresco: '#tarjetas-fresco .tarjeta', caja: '#tarjetas-caja .tarjeta' }[id]).map((e) => e.offsetTop); return Math.min(...xs); };

// ---------- arranque
const entrada = ['3d', 'etiqueta'].includes(params.get('entrada')) ? params.get('entrada') : CONFIG.ENTRADA; raiz.classList.toggle('con-vina', entrada === '3d');
pintarTextos(); if (BORRADOR) document.body.insertAdjacentHTML('beforeend', `<p class="borrador">${t('borrador.aviso')}</p>`);
const pres = await presentar().catch(() => ({ dibujo: Promise.resolve(), abrir() { raiz.classList.remove('cargando'); $('#intro')?.remove(); } }));
await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2500))]);
await Promise.all(['600 100px "Cormorant Garamond"', '700 40px "Alegreya SC"', '400 30px "Alegreya Sans"', '500 30px "Alegreya Sans"', '700 30px "Alegreya Sans"', 'italic 400 30px Alegreya'].map((f) => document.fonts.load(f))).catch(() => {});
try {
  const pal = porId[lineas.fresco[1]].paletizado;
  mundo = await crearMundo({ canvas: $('#mundo'), lienzoPelicula: $('#pelicula'), nivelFijo: params.has('nivel') ? +params.get('nivel') : undefined, secciones: $$('[data-escena]'), metas, lineas, dorso, quieto, alPaso, topeTexto, entrada, nombre3d: (id) => porId[id].nombre.toUpperCase(), pallet: { porPiso: +pal.cajas_x_piso, pisos: +pal.cajas_x_pallet / +pal.cajas_x_piso } });
  $$('.gira').forEach((el) => mundo.girable(el, (e) => { const id = estado[0] === 'fresco' ? lineas.fresco[estado[1]] : ['quara', 'altura', 'single'].includes(estado[0]) ? mundo.cual(e.clientX, e.clientY) : null; if (id) location.hash = id; }));
  raiz.classList.add('con-mundo'); window.__mundo = mundo;
} catch (e) { console.warn('Sin 3D, se muestran las fotos:', e); raiz.classList.add('sin-mundo'); sin3d = true; activarTarjetas(true); }
await pres.dibujo; pres.abrir(); mundo?.asomar(); visibles(); ruta();
