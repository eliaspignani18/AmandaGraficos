/**
 * build.js — Pre-render SEO para Amanda Gráficos
 *
 * Lee productos.json y trabajos.json, y escribe el HTML de todas las cards
 * directamente en catalogo.html y trabajos.html, entre los marcadores
 * <!-- SEO:START --> y <!-- SEO:END -->.
 *
 * Google rastrea el HTML inicial antes de ejecutar JS. Con este script,
 * el contenido (nombres, categorías, tags, descripciones) queda visible
 * desde el primer byte — sin depender de que el bot corra app.js.
 *
 * El JS sigue siendo el responsable de toda la interactividad: filtros,
 * búsqueda, modal y carrito. Al cargar, app.js reemplaza el grid con el
 * mismo contenido renderizado dinámicamente, sin conflicto.
 *
 * Primera vez: reemplaza el placeholder "Cargando..." con los marcadores
 *              y el contenido pre-renderizado.
 * Siguientes:  reemplaza solo lo que hay entre los marcadores existentes.
 * Es seguro correrlo N veces — nunca duplica ni appendea.
 *
 * Uso: node build.js  (o: npm run build)
 * Flujo normal: editá el JSON → node build.js → git push
 */

'use strict';

const fs   = require('fs');
const path = require('path');
const Catalogo = require('./busqueda.js');

const ROOT      = __dirname;
const SEO_START = '<!-- SEO:START -->';
const SEO_END   = '<!-- SEO:END -->';

// Escapa caracteres especiales de HTML para uso seguro en atributos y texto
function esc(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Inyecta newContent en html.
 * - Si ya existen marcadores SEO:START / SEO:END, reemplaza entre ellos.
 * - Si no existen, reemplaza el string placeholder (primera ejecución).
 */
function inject(html, placeholder, newContent) {
  const si = html.indexOf(SEO_START);
  const ei = html.indexOf(SEO_END);

  if (si !== -1 && ei !== -1) {
    return (
      html.slice(0, si) +
      SEO_START + '\n' + newContent + '\n' + SEO_END +
      html.slice(ei + SEO_END.length)
    );
  }

  if (html.includes(placeholder)) {
    return html.replace(placeholder, SEO_START + '\n' + newContent + '\n' + SEO_END);
  }

  console.warn('⚠️  No se encontró marcador ni placeholder. El archivo no fue modificado.');
  return html;
}

// ─── CATÁLOGO ────────────────────────────────────────────────────────────────

const CAT_BG = {
  futbol:        'linear-gradient(145deg,#d8ecff,#f2f8ff)',
  simpsons:      'linear-gradient(145deg,#fff0b6,#fff8de)',
  'cine-series': 'linear-gradient(145deg,#e7dcff,#f6f1ff)',
  autos:         'linear-gradient(145deg,#ffdbe5,#fff0f5)',
  argentina:     'linear-gradient(145deg,#dcead8,#f4fbf2)',
};

// Texto alternativo de las fotos del catálogo (lo lee Google Imágenes)
function altSticker(item) {
  return `Sticker ${item.title} – ${item.badge} – Amanda Gráficos Rosario`;
}

// Páginas cuyo HTML cambió en este build: se les actualiza la fecha en sitemap.xml
const cambiadas = new Set();
function escribirPagina(archivo, html) {
  const ruta = path.join(ROOT, archivo);
  if (fs.readFileSync(ruta, 'utf8') !== html) {
    fs.writeFileSync(ruta, html, 'utf8');
    cambiadas.add(archivo);
  }
}

function catBg(cat) {
  return CAT_BG[cat] || '#f5f5f5';
}

function buildCatalog() {
  const productos = JSON.parse(fs.readFileSync(path.join(ROOT, 'productos.json'), 'utf8'));

  // Mismo orden y mismo corte que app.js, para que la página no salte al cargar
  const cardsHtml = Catalogo.ordenar(productos).map((item, n) => {
    const idx = productos.indexOf(item);
    const tags   = item.tags.map(t => `<span>${esc(t)}</span>`).join('');
    const imgSrc = encodeURI('images/' + item.file);
    return `<article class="shop-card"${n >= Catalogo.POR_PAGINA ? ' hidden' : ''} data-cat="${esc(item.category)}" data-idx="${idx}" tabindex="0" role="button" aria-label="Ver ${esc(item.title)}">
  <div class="shop-visual" style="background:${catBg(item.category)}">
    <span class="shop-badge">${esc(item.badge)}</span>
    <img class="shop-photo" src="${imgSrc}" alt="${esc(altSticker(item))}" loading="lazy">
  </div>
  <div class="shop-body">
    <div class="shop-meta">
      <strong>${esc(item.title)}</strong>
      <span>${esc(item.meta)}</span>
    </div>
    <p>${esc(item.desc)}</p>
    <div class="shop-tags">${tags}</div>
  </div>
  <button class="shop-add-btn" data-idx="${idx}" type="button">+ Agregar<span class="shop-add-largo"> al pedido</span></button>
</article>`;
  }).join('\n');

  const placeholder = '<div class="shop-empty">Cargando catálogo...</div>';
  let html = fs.readFileSync(path.join(ROOT, 'catalogo.html'), 'utf8');
  html = inject(html, placeholder, cardsHtml);
  escribirPagina('catalogo.html', html);
  console.log(`✓ catalogo.html — ${productos.length} productos pre-renderizados`);
}

// ─── TRABAJOS ────────────────────────────────────────────────────────────────

// Replica la lógica de buildDisplayList de trabajos.html:
// agrupa los items que comparten el mismo campo `group`.
function buildDisplayList(items) {
  const groupMap   = {};
  const result     = [];
  items.forEach(item => {
    if (item.group) {
      if (!groupMap[item.group]) {
        groupMap[item.group] = {
          isGroup: true,
          title:   item.groupTitle || item.badge,
          badge:   item.badge,
          items:   [],
        };
        result.push(groupMap[item.group]);
      }
      groupMap[item.group].items.push(item);
    } else {
      result.push(item);
    }
  });
  return result;
}

function buildWorks() {
  const trabajos    = JSON.parse(fs.readFileSync(path.join(ROOT, 'trabajos.json'), 'utf8'));
  const displayItems = buildDisplayList(trabajos);

  const cardsHtml = displayItems.map((d, idx) => {
    if (d.isGroup) {
      return `<article class="work-card work-card-group" style="cursor:pointer" data-idx="${idx}" tabindex="0" role="button" aria-label="Ver ${esc(d.title)}">
  <div class="work-visual">
    <img src="images/trabajos/${esc(d.items[0].file)}" alt="${esc(d.title)}" loading="lazy">
    <span class="work-group-count">${d.items.length} fotos</span>
  </div>
  <div class="work-body">
    <span class="work-badge">${esc(d.badge)}</span>
    <h3 class="work-title">${esc(d.title)}</h3>
  </div>
</article>`;
    }
    return `<article class="work-card" style="cursor:pointer" data-idx="${idx}" tabindex="0" role="button" aria-label="Ver ${esc(d.title)}">
  <div class="work-visual"><img src="images/trabajos/${esc(d.file)}" alt="${esc(d.title)}" loading="lazy"></div>
  <div class="work-body">
    <span class="work-badge">${esc(d.badge)}</span>
    <h3 class="work-title">${esc(d.title)}</h3>
    <p class="work-desc">${esc(d.desc || '')}</p>
  </div>
</article>`;
  }).join('\n');

  const placeholder = '<div class="works-empty"><span class="icon">⏳</span><p>Cargando trabajos...</p></div>';
  let html = fs.readFileSync(path.join(ROOT, 'trabajos.html'), 'utf8');
  html = inject(html, placeholder, cardsHtml);
  escribirPagina('trabajos.html', html);
  console.log(`✓ trabajos.html  — ${displayItems.length} trabajos pre-renderizados`);
}


// ─── CARRUSEL DE STICKERS (index.html) ───────────────────────────────────────

// Toma stickers de todas las categorías por turnos, así el carrusel queda variado.
function buildStickerStrip() {
  const productos = JSON.parse(fs.readFileSync(path.join(ROOT, 'productos.json'), 'utf8'));
  const porCat = {};
  productos.forEach(p => { (porCat[p.category] = porCat[p.category] || []).push(p); });
  const cats = Object.keys(porCat);
  const elegidos = [];
  for (let i = 0; elegidos.length < 22; i++) {
    let alguno = false;
    cats.forEach(c => {
      const lista = porCat[c];
      const k = Math.floor(i * lista.length / 4) % lista.length; // salteados dentro de la categoría
      if (i < Math.min(4, lista.length) && elegidos.length < 22) { elegidos.push(lista[k]); alguno = true; }
    });
    if (!alguno) break;
  }
  const item = (p) => `<a class="sticker-strip__item" href="catalogo.html" style="background:${catBg(p.category)}"><img src="${encodeURI('images/' + p.file)}" alt="${esc(p.title)}" loading="lazy" width="160" height="160"></a>`;
  const html = elegidos.map(p => item(p)).join('\n');

  const A = '<!-- STICKERS:START -->', Z = '<!-- STICKERS:END -->';
  let idx = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const si = idx.indexOf(A), ei = idx.indexOf(Z);
  if (si === -1 || ei === -1) { console.warn('⚠️  index.html sin marcadores STICKERS'); return; }
  idx = idx.slice(0, si) + A + '\n' + html + '\n' + Z + idx.slice(ei + Z.length);
  escribirPagina('index.html', idx);
  console.log(`✓ index.html     — ${elegidos.length} stickers en el carrusel`);
}

// ─── TRABAJOS RECIENTES (index.html) ─────────────────────────────────────────

// Muestra los últimos trabajos cargados. La fecha de cada foto es la del commit
// que la agregó a images/trabajos; las que todavía no están commiteadas cuentan
// como las más nuevas. Máximo 2 fotos por cliente para que quede variado.
const RECIENTES_CANT = 12;
const RECIENTES_POR_CLIENTE = 2;

function fechasDeAlta() {
  const fecha = {};
  try {
    const out = require('child_process').execSync(
      'git log --diff-filter=A --format=@%ct --name-only -- images/trabajos',
      { cwd: ROOT, encoding: 'utf8' }
    );
    let ts = 0;
    out.split('\n').forEach(l => {
      if (l.startsWith('@')) ts = +l.slice(1);
      else if (l.trim()) {
        const f = l.trim().split('/').pop();
        if (!(f in fecha)) fecha[f] = ts; // git log va de más nuevo a más viejo
      }
    });
  } catch (e) {
    console.warn('⚠️  No se pudo leer git; Trabajos recientes sigue el orden de trabajos.json');
  }
  return fecha;
}

function buildRecentWorks() {
  const trabajos = JSON.parse(fs.readFileSync(path.join(ROOT, 'trabajos.json'), 'utf8'));
  const fecha = fechasDeAlta();

  // Cliente = lo que va después de " · " en los títulos (sin paréntesis).
  // Se busca ese nombre en cada título, así "Pack para Aurelia" y
  // "Stickers con QR y logo · Aurelia" cuentan como el mismo cliente.
  const limpio = s => s.replace(/\(.*?\)/g, '').trim().toLowerCase();
  const clientes = [...new Set(
    trabajos.filter(t => t.title.includes(' · ')).map(t => limpio(t.title.split(' · ').pop()))
  )].filter(c => c.length > 3).sort((a, b) => b.length - a.length);
  const clienteDe = t => clientes.find(c => t.title.toLowerCase().includes(c)) || limpio(t.title);

  const ordenados = trabajos
    .map((t, k) => ({ t, k, ts: t.file in fecha ? fecha[t.file] : Infinity }))
    .sort((a, b) => b.ts - a.ts || a.k - b.k);

  const cuenta = {}, elegidos = [];
  for (const { t } of ordenados) {
    const c = clienteDe(t);
    if ((cuenta[c] || 0) >= RECIENTES_POR_CLIENTE) continue;
    cuenta[c] = (cuenta[c] || 0) + 1;
    elegidos.push(t);
    if (elegidos.length >= RECIENTES_CANT) break;
  }

  const html = elegidos.map(t =>
    `          <a href="trabajos.html" class="photo-grid-item"><img loading="lazy" src="images/trabajos/${esc(t.file)}" alt="${esc(t.title)}"></a>`
  ).join('\n');

  const A = '<!-- RECIENTES:START -->', Z = '<!-- RECIENTES:END -->';
  let idx = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const si = idx.indexOf(A), ei = idx.indexOf(Z);
  if (si === -1 || ei === -1) { console.warn('⚠️  index.html sin marcadores RECIENTES'); return; }
  idx = idx.slice(0, si) + A + '\n' + html + '\n          ' + Z + idx.slice(ei + Z.length);
  escribirPagina('index.html', idx);
  console.log(`✓ index.html     — ${elegidos.length} trabajos recientes`);
}

// ─── SITEMAP ─────────────────────────────────────────────────────────────────

// Pone la fecha de hoy en <lastmod> de cada página que cambió en este build,
// así Google sabe que tiene que volver a leerla.
function actualizarSitemap() {
  if (!cambiadas.size) { console.log('✓ sitemap.xml — sin cambios'); return; }
  const ruta = path.join(ROOT, 'sitemap.xml');
  let xml = fs.readFileSync(ruta, 'utf8');
  const hoy = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Argentina/Buenos_Aires' });
  for (const archivo of cambiadas) {
    const loc = archivo === 'index.html'
      ? 'https://www.amandagraficos.store/'
      : 'https://www.amandagraficos.store/' + archivo;
    // Busca el <url> de esa página y cambia su <lastmod>
    const iLoc = xml.indexOf('<loc>' + loc + '</loc>');
    if (iLoc === -1) continue;
    const iIni = xml.indexOf('<lastmod>', iLoc) + '<lastmod>'.length;
    const iFin = xml.indexOf('</lastmod>', iIni);
    xml = xml.slice(0, iIni) + hoy + xml.slice(iFin);
  }
  fs.writeFileSync(ruta, xml, 'utf8');
  console.log(`✓ sitemap.xml — fecha ${hoy} en: ${[...cambiadas].join(', ')}`);
}

// ─── MAIN ────────────────────────────────────────────────────────────────────

try {
  buildCatalog();
  buildWorks();
  buildStickerStrip();
  buildRecentWorks();
  actualizarSitemap();
  console.log('\n✅ Build completo. Podés hacer git push.');
} catch (err) {
  console.error('\n❌ Error durante el build:', err.message);
  process.exit(1);
}
