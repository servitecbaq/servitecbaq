#!/usr/bin/env node
/* Genera las paginas estaticas de servicio y de tips a partir de services.json,
   tips.json y scripts/tips-content.js.
   Uso:  node scripts/build-pages.js            (genera y reescribe sitemap.xml)
         node scripts/build-pages.js --check    (solo valida, no escribe)

   GitHub Pages sirve ficheros estaticos: el HTML generado va commiteado en el
   repo, igual que css/rest-*.css. Editar los JSON, no los HTML. */

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'services.json'), 'utf8'));
const NEG = data.negocio;
const SERVICIOS = data.servicios;
const checkOnly = process.argv.includes('--check');
const warnings = [];

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const hic = id => '<svg class="hic" aria-hidden="true"><use href="/img/heroicons.svg#' + id + '"/></svg>';

const byKey = {};
SERVICIOS.forEach(s => { byKey[s.key] = s; });

/* El modal de index.html tiene su propia copia de title/description/items
   (js/app-content-1.js, servicesData). Se usa para la tarjeta, no para la
   pagina, pero si divergen el visitante ve dos textos distintos. */
function validarConModal() {
  const js = fs.readFileSync(path.join(ROOT, 'js', 'app-content-1.js'), 'utf8');
  SERVICIOS.forEach(s => {
    const m = js.match(new RegExp('\\n\\s*' + s.key + ':\\s*\\{[\\s\\S]*?\\n\\s*\\}'));
    if (!m) { warnings.push(s.key + ': no existe en servicesData del modal'); return; }
    const t = m[0].match(/title:\s*'([^']*)'/);
    const esperado = s.modalTitle || s.label;
    if (t && t[1] !== esperado) {
      warnings.push(s.key + ': titulo del modal («' + t[1] + '») difiere de la pagina («' + esperado + '»)');
    }
    const it = m[0].match(/items:\s*\[([\s\S]*?)\]/);
    if (it) {
      const modalItems = (it[1].match(/'([^']*)'/g) || []).map(x => x.slice(1, -1));
      if (modalItems.length !== s.items.length) {
        warnings.push(s.key + ': el modal lista ' + modalItems.length + ' puntos y la pagina ' + s.items.length);
      }
    }
  });
}

function validarEnlaces() {
  SERVICIOS.forEach(s => {
    (s.related || []).forEach(r => {
      if (!byKey[r]) warnings.push(s.key + ': related apunta a «' + r + '», que no es un servicio');
    });
    if (s.slug !== s.slug.toLowerCase() || /[^a-z0-9-]/.test(s.slug)) {
      warnings.push(s.key + ': slug «' + s.slug + '» no es ascii minusculo con guiones');
    }
    if (s.meta.length > 165) warnings.push(s.key + ': meta description de ' + s.meta.length + ' caracteres (max 165)');
    if (s.title.length > 65) warnings.push(s.key + ': title de ' + s.title.length + ' caracteres (max 65)');
    if (!s.phrase || s.phrase.length > 60) warnings.push(s.key + ': falta «phrase» o pasa de 60 caracteres');
    if (!s.pasos || s.pasos.length !== 4) warnings.push(s.key + ': «pasos» debe tener 4 entradas');
  });
}

const urlDe = s => NEG.url + '/servicios/' + s.slug + '/';
const wa = txt => 'https://wa.me/' + NEG.whatsapp + '?text=' + encodeURIComponent(txt);

/* ogType: solo los tips son articles. Una pagina de servicio anunciada como article
   contradice al tipo Service del JSON-LD de esa misma pagina.
   ogLocale cambia solo en /us/, que es la pagina en ingles; sin hreflang entre /
   y /us/ porque no son traducciones la una de la otra, son ofertas distintas. */
function headBase({ title, meta, h1, url, ld, ogType = 'website', ogImage = NEG.ogImage, ogLocale = 'es_CO' }) {
  return `  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <!-- Mismo arranque de tema que index.html: data-theme="light" es solo el valor previo. -->
  <script>(function(){try{var s=localStorage.getItem('theme');document.documentElement.setAttribute('data-theme',s||(window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'));}catch(e){}})();</script>
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(meta)}">
  <meta name="author" content="${esc(NEG.nombre)}">
  <meta name="robots" content="index, follow">
  <meta name="theme-color" content="#0A1522" media="(prefers-color-scheme: dark)">
  <meta name="theme-color" content="#F5F7FA" media="(prefers-color-scheme: light)">
  <meta name="google-site-verification" content="UroQP0TYR1nk7Vt3Ws_MzWo_x_mi3C6uYbYdDphph58" />

  <meta property="og:title" content="${esc(h1)}">
  <meta property="og:description" content="${esc(meta)}">
  <meta property="og:type" content="${ogType}">
  <meta property="og:url" content="${url}">
  <meta property="og:locale" content="${ogLocale}">
  <meta property="og:site_name" content="${esc(NEG.nombre)}">
  <meta property="og:image" content="${ogImage}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(h1)}">
  <meta name="twitter:description" content="${esc(meta)}">
  <meta name="twitter:image" content="${ogImage}">

  <link rel="canonical" href="${url}" />
  <link rel="icon" type="image/svg+xml" href="/img/favicon.svg">
  <link rel="icon" type="image/vnd.microsoft.icon" href="/favicon.ico">
  <link rel="apple-touch-icon" href="/img/icons/apple-touch-icon.png">
  <link rel="preload" as="font" type="font/woff2" href="/fonts/outfit-latin.woff2" crossorigin>
  <link rel="preload" as="font" type="font/woff2" href="/fonts/jetbrainsmono-latin.woff2" crossorigin>
  <link rel="stylesheet" href="/css/styles.css">
  <link rel="stylesheet" href="/css/pages.css">
${ld.map(o => '  <script type="application/ld+json">\n  ' + JSON.stringify(o) + '\n  </script>').join('\n')}`;
}

function head(s) {
  const ld = [
    {
      '@context': 'https://schema.org',
      '@type': 'Service',
      name: s.label,
      serviceType: s.label,
      description: s.meta,
      url: urlDe(s),
      provider: {
        '@type': 'LocalBusiness',
        name: NEG.nombre,
        url: NEG.url + '/',
        telephone: NEG.telefono,
        email: NEG.email
      },
      areaServed: NEG.cobertura.map(c => ({ '@type': 'City', name: c })),
      availableChannel: {
        '@type': 'ServiceChannel',
        serviceUrl: wa('Hola, necesito ' + s.phrase),
        availableLanguage: ['es']
      },
      hoursOfOperation: { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], opens: '09:00', closes: '17:00' }
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Inicio', item: NEG.url + '/' },
        { '@type': 'ListItem', position: 2, name: 'Servicios', item: NEG.url + '/#servicios' },
        { '@type': 'ListItem', position: 3, name: s.label, item: urlDe(s) }
      ]
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: s.faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } }))
    }
  ];

  return headBase({ title: s.title, meta: s.meta, h1: s.h1, url: urlDe(s), ld });
}

function header() {
  const nav = [['Servicios', '/#servicios'], ['Nosotros', '/#nosotros'], ['Fundadores', '/#fundador'], ['Tips', '/tips/'], ['Apps', '/#apps'], ['App Saldo', '/apps/saldo/'], ['Soluciones', '/soluciones/'], ['FAQ', '/#faq'], ['Reseñas', '/#resenas'], ['Contacto', '/#contacto']];
  return `  <header class="header" id="siteHeader">
    <div class="header__shell">
      <div class="header__inner">
        <a href="/#inicio" class="logo" aria-label="${esc(NEG.nombre)} inicio">
          <span class="logo__mark" aria-hidden="true"><svg viewBox="0 0 208 208" width="24" height="24" aria-hidden="true" focusable="false"><g fill="currentColor"><polygon points="8,70 128,10 164,28 60,80 96,98 96,134 8,90"/><polygon points="200,138 80,198 44,180 148,128 112,110 112,74 200,118"/></g></svg></span>
          <span class="logo__text">SERVITEC<span class="logo__text-accent">BAQ</span></span>
        </a>
        <nav class="nav" id="nav" aria-label="Navegación principal">
${nav.map(([t, h]) => '          <a href="' + h + '">' + t + '</a>').join('\n')}
        </nav>
        <div class="header__actions">
          <button class="theme-toggle" id="themeToggle" aria-label="Cambiar tema">
            <span class="theme-icon-light" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg></span>
            <span class="theme-icon-dark" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M6.3 17.7l-1.4 1.4M19.1 4.9l-1.4 1.4"/></svg></span>
          </button>
          <a href="${wa('Hola, necesito servicio técnico')}" class="btn btn--accent btn--sm header__cta" target="_blank" rel="noopener">
            Cotizar ahora
          </a>
          <button class="nav-toggle" id="navToggle" aria-label="Abrir menú" aria-expanded="false" aria-controls="nav">${hic('h-bars-3')}</button>
        </div>
      </div>
    </div>
  </header>`;
}

/* El footer enlaza /us/ desde la columna de contacto: sin ese enlace la pagina en
   ingles solo se descubre por el sitemap y por el panel del inicio, tarda en
   indexarse y no recibe equity interno. La etiqueta va en español porque el footer
   es español; /us/ no se enlaza desde el menu para no romper su exclusividad. */
function footer() {
  return `  <footer class="footer">
    <div class="container">
      <div class="footer-grid">
        <div class="footer-col footer-col--brand">
          <a href="/#inicio" class="logo" aria-label="Servitecbaq">
            <img class="footer-mark" src="/img/isotype-reverse.svg" alt="" width="56" height="56">
            <span class="logo__text">SERVITEC<span class="logo__text-accent">BAQ</span></span>
          </a>
          <p class="footer-col__desc">Servicio técnico a domicilio en Barranquilla y área metropolitana. Reparación, redes, CCTV y soporte empresarial.</p>
        </div>
        <div class="footer-col">
          <h3>Servicios</h3>
          <ul>
${SERVICIOS.map(s => '            <li><a href="/servicios/' + s.slug + '/">' + esc(s.label) + '</a></li>').join('\n')}
          </ul>
        </div>
        <div class="footer-col">
          <h3>Empresa</h3>
          <ul>
            <li><a href="/#nosotros">Nosotros</a></li>
            <li><a href="/#fundador">Fundadores</a></li>
            <li><a href="/tips/">Tips</a></li>
            <li><a href="/#apps">Aplicativos</a></li>
            <li><a href="/apps/saldo/">App Saldo</a></li>
            <li><a href="/soluciones/">Soluciones</a></li>
            <li><a href="/marca/">Kit de marca</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <h3>Contacto</h3>
          <ul>
            <li><a href="https://wa.me/${NEG.whatsapp}" target="_blank" rel="noopener">${esc(NEG.telefono)}</a></li>
            <li><a href="mailto:${NEG.email}">${esc(NEG.email)}</a></li>
            <li>Barranquilla, Colombia</li>
            <li>Lun–Sáb · 9:00–17:00</li>
            <li><a href="/us/">Clientes en EE. UU. (en inglés)</a></li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom">
        <p>© 2026 servitecbaq · Todos los derechos reservados</p>
      </div>
    </div>
  </footer>`;
}

function main(s) {
  const p = [];
  p.push(`  <main id="main" class="svc-page">
    <div class="container">
      <nav class="crumbs" aria-label="Ruta de navegación">
        <ol>
          <li><a href="/#inicio">Inicio</a></li>
          <li aria-hidden="true">/</li>
          <li><a href="/#servicios">Servicios</a></li>
          <li aria-hidden="true">/</li>
          <li aria-current="page">${esc(s.label)}</li>
        </ol>
      </nav>

      <header class="svc-hero">
        <span class="section-kicker">${hic(s.icon)} ${esc(s.label)}</span>
        <h1 class="section-title section-title--left">${esc(s.h1)}</h1>
${s.intro.map(par => '        <p class="svc-hero__lead">' + esc(par) + '</p>').join('\n')}
        <div class="svc-hero__actions">
          <a class="btn btn--accent btn--lg" href="${wa('Hola, necesito ' + s.phrase + ' en Barranquilla')}" target="_blank" rel="noopener">${hic('h-chat-bubble-left-right')} Pedir por WhatsApp</a>
          <a class="btn btn--ghost btn--lg" href="mailto:${NEG.email}?subject=${encodeURIComponent(s.label)}">Correo a ${esc(NEG.email)}</a>
        </div>
        <ul class="svc-facts">
          <li><span class="svc-facts__k">Dónde</span>${esc(NEG.cobertura.join(' · '))}</li>
          <li><span class="svc-facts__k">Horario</span>${esc(NEG.horario)}</li>
          <li><span class="svc-facts__k">Teléfono</span>${esc(NEG.telefono)}</li>
        </ul>
      </header>

      <section class="svc-block">
        <h2 class="section-title section-title--left">Qué incluye ${esc(s.phrase)}</h2>
        <ul class="svc-includes">
${s.items.map(i => '          <li>' + esc(i) + '</li>').join('\n')}
        </ul>
      </section>`);

  if (s.sintomas) {
    p.push(`
      <section class="svc-block">
        <h2 class="section-title section-title--left">¿Te suena alguna de estas situaciones?</h2>
        <div class="svc-symptoms">
${s.sintomas.map(x => '          <article class="svc-symptom"><h3>' + esc(x.q) + '</h3><p>' + esc(x.a) + '</p></article>').join('\n')}
        </div>
      </section>`);
  }

  if (s.pasos) {
    p.push(`
      <section class="svc-block">
        <h2 class="section-title section-title--left">Cómo lo hacemos</h2>
        <ol class="svc-steps">
${s.pasos.map((x, i) => '          <li><span class="svc-steps__n" aria-hidden="true">' + String(i + 1).padStart(2, '0') + '</span><div><h3>' + esc(x.t) + '</h3><p>' + esc(x.d) + '</p></div></li>').join('\n')}
        </ol>
      </section>`);
  }

  p.push(`
      <section class="svc-block">
        <div class="faq-split">
          <div class="faq-split__head">
            <span class="section-kicker">${hic('h-question-mark-circle')} Preguntas frecuentes</span>
            <h2 class="section-title section-title--left">Dudas sobre ${esc(s.phrase)}</h2>
            <a class="btn btn--accent" href="${wa('Hola, tengo una duda sobre ' + s.phrase)}" target="_blank" rel="noopener">${hic('h-chat-bubble-left-right')} Pregúntanos directamente</a>
          </div>
          <div class="faq-list">
${s.faq.map(f => '            <details class="faq-item"><summary><span>' + esc(f.q) + '</span><span class="faq-icon" aria-hidden="true">+</span></summary><div class="faq-answer">' + esc(f.a) + '</div></details>').join('\n')}
          </div>
        </div>
      </section>

      <section class="svc-block">
        <h2 class="section-title section-title--left">Otros servicios en Barranquilla</h2>
        <div class="svc-related">
${s.related.map(r => { const o = byKey[r]; return '          <a class="svc-related__card" href="/servicios/' + o.slug + '/"><span class="svc-related__icon" aria-hidden="true">' + hic(o.icon) + '</span><span class="svc-related__label">' + esc(o.label) + '</span></a>'; }).join('\n')}
        </div>
      </section>

      <section class="svc-cta">
        <div class="svc-cta__panel">
        <h2 class="section-title">Hablemos de ${esc(s.phrase)}</h2>
        <p class="svc-cta__text">Escríbenos con qué está pasando y te decimos qué puede ser antes de que te desplaces. Sin compromiso.</p>
        <a class="btn btn--accent btn--lg" href="${wa('Hola, necesito ' + s.phrase + ' en Barranquilla')}" target="_blank" rel="noopener">${hic('h-chat-bubble-left-right')} Escribir por WhatsApp</a>
        </div>
      </section>
    </div>
  </main>`);
  return p.join('\n');
}

function page(s) {
  return `<!DOCTYPE html>
<!-- Generado por scripts/build-pages.js a partir de services.json. No editar a mano. -->
<html lang="es" data-theme="light">
<head>
${head(s)}
</head>
<body class="svc-page-body">
${header()}

${main(s)}

${footer()}
  <script src="/js/app-core.js" defer></script>
</body>
</html>
`;
}

/* ============================================
   TIPS — paginas /tips/<slug>/ y el hub /tips/
   El contenido largo vive en scripts/tips-content.js, indexado por la posicion
   del tip en tips.json. tips.json manda para el home; el resto para las paginas.
   ============================================ */
const TIPS = JSON.parse(fs.readFileSync(path.join(ROOT, 'tips.json'), 'utf8'));
const TIPS_C = require('./tips-content.js');
const tipIdx = Object.keys(TIPS_C).map(Number).sort((a, b) => a - b);
const tip = i => Object.assign({}, TIPS[i], TIPS_C[i], { idx: i });
const urlTip = i => NEG.url + '/tips/' + TIPS_C[i].slug + '/';

function validarTips() {
  const slugs = {};
  tipIdx.forEach(i => {
    const c = TIPS_C[i];
    if (!TIPS[i]) { warnings.push('tips-content[' + i + ']: no hay tip en esa posicion de tips.json'); return; }
    if (c.slug !== c.slug.toLowerCase() || /[^a-z0-9-]/.test(c.slug)) warnings.push(c.slug + ': slug no es ascii minusculo con guiones');
    if (slugs[c.slug]) warnings.push(c.slug + ': slug repetido');
    slugs[c.slug] = true;
    if (!byKey[c.service]) warnings.push(c.slug + ': service «' + c.service + '» no existe en services.json');
    if (c.h1.length > 65) warnings.push(c.slug + ': h1 de ' + c.h1.length + ' caracteres (max 65)');
    if (c.seoTitle && c.seoTitle.length > 60) warnings.push(c.slug + ': seoTitle de ' + c.seoTitle.length + ' caracteres (max 60)');
    if (c.meta.length > 165) warnings.push(c.slug + ': meta de ' + c.meta.length + ' caracteres (max 165)');
    if (!c.pasos || c.pasos.length < 3 || c.pasos.length > 5) warnings.push(c.slug + ': «pasos» debe tener entre 3 y 5');
    if (!c.intro || c.intro.length !== 2) warnings.push(c.slug + ': «intro» debe tener 2 parrafos');
    (c.relacionados || []).forEach(r => {
      if (!TIPS_C[r]) warnings.push(c.slug + ': relacionado [' + r + '] no tiene contenido todavia');
    });
  });
  TIPS.forEach((t, i) => {
    if (!TIPS_C[i]) warnings.push('tip ' + i + ' («' + t.title + '»): sin pagina, falta en scripts/tips-content.js');
  });
}

function crumbs(nav) {
  return `      <nav class="crumbs" aria-label="Ruta de navegación">
        <ol>
${nav.map(([t, h]) => '          <li>' + (h ? '<a href="' + h + '">' + esc(t) + '</a>' : '<span aria-current="page">' + esc(t) + '</span>') + '</li>').join('\n')}
        </ol>
      </nav>`;
}

function tipLd(c) {
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: c.h1,
      description: c.meta,
      inLanguage: 'es',
      url: urlTip(c.idx),
      author: { '@type': 'Organization', name: NEG.nombre },
      publisher: { '@type': 'Organization', name: NEG.nombre, url: NEG.url + '/' },
      mainEntityOfPage: { '@type': 'WebPage', '@id': urlTip(c.idx) }
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Inicio', item: NEG.url + '/' },
        { '@type': 'ListItem', position: 2, name: 'Tips', item: NEG.url + '/tips/' },
        { '@type': 'ListItem', position: 3, name: c.h1, item: urlTip(c.idx) }
      ]
    }
  ];
}

function tipMain(c) {
  const s = byKey[c.service] || {};
  const rel = (c.relacionados || []).filter(r => TIPS_C[r]).map(tip);
  return `  <main id="contenido" class="svc-page">
    <div class="container">
${crumbs([['Inicio', '/'], ['Tips', '/tips/'], [c.h1, null]])}

      <header class="svc-hero">
        <span class="section-kicker">${hic(c.icon)} ${esc(c.category)}</span>
        <h1 class="section-title section-title--left">${esc(c.h1)}</h1>
${c.intro.map(t => '        <p class="svc-hero__lead">' + esc(t) + '</p>').join('\n')}
        <div class="svc-hero__actions">
          <a class="btn btn--accent btn--lg" href="${wa('Hola, vi el tip de ' + c.h1.toLowerCase() + ' y necesito ayuda con eso')}" target="_blank" rel="noopener">${hic('h-chat-bubble-left-right')} Pedir que lo configuren</a>
          <a class="btn btn--ghost btn--lg" href="/tips/">Ver todos los tips</a>
        </div>
      </header>

      <section class="svc-block">
        <h2 class="section-title section-title--left">Cómo lo implementamos</h2>
        <ol class="svc-steps">
${c.pasos.map((t, k) => '          <li><span class="svc-steps__n" aria-hidden="true">' + String(k + 1).padStart(2, '0') + '</span><div><p>' + esc(t) + '</p></div></li>').join('\n')}
        </ol>
      </section>

      <section class="svc-block">
        <h2 class="section-title section-title--left">Cuándo te conviene</h2>
        <p class="tip-prose">${esc(c.cuando)}</p>
      </section>

      <section class="svc-block">
        <h2 class="section-title section-title--left">El error que vemos siempre</h2>
        <p class="tip-prose tip-prose--warn">${esc(c.error)}</p>
      </section>

      <section class="svc-block">
        <h2 class="section-title section-title--left">Servicio relacionado</h2>
        <div class="svc-related svc-related--one">
          <a class="svc-related__card" href="/servicios/${s.slug}/"><span class="svc-related__icon" aria-hidden="true">${hic(s.icon)}</span><span class="svc-related__label">${esc(s.label)} en Barranquilla</span></a>
        </div>
      </section>

      <section class="svc-block">
        <h2 class="section-title section-title--left">Otros tips de ${esc(c.category.toLowerCase())}</h2>
        <div class="svc-related">
${rel.map(r => '          <a class="svc-related__card" href="/tips/' + r.slug + '/"><span class="svc-related__icon" aria-hidden="true">' + hic(r.icon) + '</span><span class="svc-related__label">' + esc(r.title) + '</span></a>').join('\n')}
        </div>
      </section>

      <section class="svc-cta">
        <div class="svc-cta__panel">
        <h2 class="section-title">¿Lo dejamos configurado?</h2>
        <p class="svc-cta__text">${esc(c.benefit)}. Cuéntanos cómo tienes los equipos hoy y te decimos qué aplica en tu caso, sin que desmontes nada.</p>
        <a class="btn btn--accent btn--lg" href="${wa('Hola, necesito ayuda con: ' + c.h1)}" target="_blank" rel="noopener">${hic('h-chat-bubble-left-right')} Escribir por WhatsApp</a>
        </div>
      </section>
    </div>
  </main>`;
}

function tipPage(c) {
  return `<!DOCTYPE html>
<!-- Generado por scripts/build-pages.js a partir de tips.json + scripts/tips-content.js. No editar a mano. -->
<html lang="es" data-theme="light">
<head>
${headBase({ title: c.seoTitle || (c.h1 + ' | Servitecbaq'), meta: c.meta, h1: c.h1, url: urlTip(c.idx), ld: tipLd(c), ogType: 'article' })}
</head>
<body class="svc-page-body">
${header()}

${tipMain(c)}

${footer()}
  <script src="/js/app-core.js" defer></script>
</body>
</html>
`;
}

function tipsHub() {
  const porCat = {};
  tipIdx.forEach(i => { const t = tip(i); (porCat[t.category] = porCat[t.category] || []).push(t); });
  const cats = Object.keys(porCat);
  const ld = [{
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Tips de Windows para casas y oficinas',
    description: 'Guías cortas de seguridad, redes, respaldo y productividad en Windows, escritas por Servitecbaq desde el soporte diario en Barranquilla.',
    url: NEG.url + '/tips/',
    inLanguage: 'es'
  }];
  const url = NEG.url + '/tips/';
  return `<!DOCTYPE html>
<!-- Generado por scripts/build-pages.js. No editar a mano. -->
<html lang="es" data-theme="light">
<head>
${headBase({
    title: 'Tips de Windows para casa y oficina | Servitecbaq',
    meta: 'Guías cortas de seguridad, redes, respaldo y productividad en Windows, probadas en equipos reales de casas y oficinas de Barranquilla.',
    h1: 'Tips de Windows para casa y oficina',
    url: url, ld: ld
  })}
</head>
<body class="svc-page-body">
${header()}

  <main id="contenido" class="svc-page">
    <div class="container">
${crumbs([['Inicio', '/'], ['Tips', null]])}
      <header class="svc-hero">
        <span class="section-kicker">${hic('h-light-bulb')} Tips</span>
        <h1 class="section-title section-title--left">Tips de Windows para casa y oficina</h1>
        <p class="svc-hero__lead">Lo que aprendemos cada día atendiendo equipos en Barranquilla: qué configuración funciona en la práctica, cómo la implementamos y qué omiten los manuales genéricos.</p>
        <p class="svc-hero__lead">Cada guía es breve y concluye cuándo conviene resolverlo internamente y cuándo resulta más económico contar con soporte profesional.</p>
      </header>
      <section class="svc-block">
${cats.map(cat => `      <div class="tip-cat">
        <h2 class="section-title section-title--left">${esc(cat)}</h2>
        <div class="tip-index">
${porCat[cat].map(t => '          <a class="tip-index__card" href="/tips/' + t.slug + '/"><span class="tip-index__icon" aria-hidden="true">' + hic(t.icon) + '</span><h3>' + esc(t.title) + '</h3><p>' + esc(t.desc) + '</p><span class="tip-index__k">' + hic('h-sparkles') + ' ' + esc(t.benefit) + '</span></a>').join('\n')}
        </div>
      </div>`).join('\n')}
      </section>
      <section class="svc-cta">
        <div class="svc-cta__panel">
        <h2 class="section-title">¿Prefieres que lo hagamos nosotros?</h2>
        <p class="svc-cta__text">Trabajamos en Barranquilla y el área metropolitana, en casa, oficina o remoto.</p>
        <a class="btn btn--accent btn--lg" href="${wa('Hola, vi los tips y necesito ayuda')}" target="_blank" rel="noopener">${hic('h-chat-bubble-left-right')} Escribir por WhatsApp</a>
        </div>
      </section>
    </div>
  </main>

${footer()}
  <script src="/js/app-core.js" defer></script>
</body>
</html>
`;
}

/* ============================================
   APP SALDO — pagina /apps/saldo/
   Las características y precios los publica el desarrollador del app
   (scripts/app-saldo-content.js cita la fuente). Servitecbaq solo aporta el
   soporte local, así que la pagina no suplanta la ficha oficial.
   ============================================ */
const APP = require('./app-saldo-content.js');
const urlApp = NEG.url + '/apps/' + APP.slug + '/';

function validarApp() {
  if (APP.slug !== APP.slug.toLowerCase() || /[^a-z0-9-]/.test(APP.slug)) warnings.push(APP.slug + ': slug no es ascii minusculo con guiones');
  if (APP.title.length > 65) warnings.push(APP.slug + ': title de ' + APP.title.length + ' caracteres (max 65)');
  if (APP.meta.length > 165) warnings.push(APP.slug + ': meta de ' + APP.meta.length + ' caracteres (max 165)');
  if (!APP.intro || APP.intro.length !== 2) warnings.push(APP.slug + ': «intro» debe tener 2 parrafos');
  if (!APP.pasos || APP.pasos.length !== 4) warnings.push(APP.slug + ': «pasos» debe tener 4 entradas');
  if (APP.planes.length !== 3) warnings.push(APP.slug + ': «planes» debe tener 3 entradas');
  APP.planes.forEach(p => { if (!/^\d+$/.test(p.amount)) warnings.push(APP.slug + ': plan «' + p.name + '» sin amount numerico'); });
  APP.related.forEach(r => {
    if (!byKey[r]) warnings.push(APP.slug + ': related apunta a «' + r + '», que no es un servicio');
  });
  [APP.icono].concat(APP.capturas).forEach(x => {
    if (!x.w || !x.h) warnings.push(APP.slug + ': «' + x.src + '» sin width/height, da CLS');
    if (!fs.existsSync(path.join(ROOT, x.src.replace(/^\//, '')))) warnings.push(APP.slug + ': falta el archivo ' + x.src);
  });
}

function appLd() {
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'MobileApplication',
      name: 'Saldo',
      description: APP.intro[0],
      url: urlApp,
      downloadUrl: APP.playUrl,
      operatingSystem: 'Android',
      applicationCategory: 'BusinessApplication',
      image: NEG.url + APP.icono.src,
      screenshot: APP.capturas.map(c => NEG.url + c.src),
      featureList: APP.funciones,
      developer: { '@type': 'Organization', name: APP.desarrollador, url: APP.devUrl },
      offers: APP.planes.map(p => ({
        '@type': 'Offer', name: p.name, price: p.amount, priceCurrency: 'COP', category: 'https://schema.org/Subscription'
      }))
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Inicio', item: NEG.url + '/' },
        { '@type': 'ListItem', position: 2, name: 'App destacada', item: NEG.url + '/#saldo' },
        { '@type': 'ListItem', position: 3, name: 'Saldo', item: urlApp }
      ]
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: APP.faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } }))
    }
  ];
}

function appMain() {
  return `  <main id="contenido" class="svc-page">
    <div class="container">
${crumbs([['Inicio', '/'], ['App destacada', '/#saldo'], ['Saldo', null]])}

      <header class="svc-hero svc-hero--app">
        <div class="svc-hero--app__inner">
          <img class="app-icon" src="${APP.icono.src}" width="${APP.icono.w}" height="${APP.icono.h}" alt="${esc(APP.icono.alt)}" decoding="async">
          <span class="section-kicker">${esc(APP.kicker)}</span>
          <h1 class="section-title section-title--left">${esc(APP.h1)}</h1>
${APP.intro.map(t => '          <p class="svc-hero__lead">' + esc(t) + '</p>').join('\n')}
          <div class="svc-hero__actions">
            <a class="btn btn--accent btn--lg" href="${APP.playUrl}" target="_blank" rel="noopener">${hic('h-play-circle')} Descargar en Google Play</a>
            <a class="btn btn--ghost btn--lg" href="${wa('Hola, necesito que instalen la app Saldo en el negocio')}" target="_blank" rel="noopener">${hic('h-chat-bubble-left-right')} Solicitar la instalación</a>
          </div>
          <ul class="svc-facts">
            <li><span class="svc-facts__k">Plataforma</span>Android (Google Play)</li>
            <li><span class="svc-facts__k">Soporte local</span>${esc(NEG.cobertura.join(' · '))}</li>
            <li><span class="svc-facts__k">Desarrollador</span>${esc(APP.desarrollador)}</li>
          </ul>
        </div>
      </header>

      <section class="svc-block">
        <h2 class="section-title section-title--left">Qué hace Saldo</h2>
        <ul class="svc-includes">
${APP.funciones.map(i => '          <li>' + esc(i) + '</li>').join('\n')}
        </ul>
      </section>

      <section class="svc-block">
        <h2 class="section-title section-title--left">Así se ve en el teléfono</h2>
        <div class="app-shots">
${APP.capturas.map(c => '          <figure class="app-shot"><img src="' + c.src + '" width="' + c.w + '" height="' + c.h + '" alt="' + esc(c.alt) + '" loading="lazy" decoding="async"><figcaption>' + esc(c.cap) + '</figcaption></figure>').join('\n')}
        </div>
        <p class="tip-prose">${esc(APP.avisoCapturas)}</p>
      </section>

      <section class="svc-block">
        <h2 class="section-title section-title--left">¿Te suena alguna de estas situaciones?</h2>
        <div class="svc-symptoms">
${APP.sintomas.map(x => '          <article class="svc-symptom"><h3>' + esc(x.q) + '</h3><p>' + esc(x.a) + '</p></article>').join('\n')}
        </div>
      </section>

      <section class="svc-block">
        <h2 class="section-title section-title--left">Planes y precios</h2>
        <div class="app-plans">
${APP.planes.map(p => `          <article class="app-plan">
            <h3 class="app-plan__name">${esc(p.name)}</h3>
            <p class="app-plan__price">${esc(p.price)}</p>
            <p class="app-plan__note">${esc(p.note)}</p>
            <ul>
${p.items.map(i => '              <li>' + esc(i) + '</li>').join('\n')}
            </ul>
          </article>`).join('\n')}
        </div>
        <p class="tip-prose">${esc(APP.avisoPrecios)}</p>
      </section>

      <section class="svc-block">
        <h2 class="section-title section-title--left">Cómo lo implementamos</h2>
        <ol class="svc-steps">
${APP.pasos.map((x, i) => '          <li><span class="svc-steps__n" aria-hidden="true">' + String(i + 1).padStart(2, '0') + '</span><div><h3>' + esc(x.t) + '</h3><p>' + esc(x.d) + '</p></div></li>').join('\n')}
        </ol>
      </section>

      <section class="svc-block">
        <h2 class="section-title section-title--left">Cuándo alcanza con el plan gratuito</h2>
        <p class="tip-prose">${esc(APP.cuando)}</p>
      </section>

      <section class="svc-block">
        <h2 class="section-title section-title--left">El error que vemos siempre</h2>
        <p class="tip-prose tip-prose--warn">${esc(APP.error)}</p>
      </section>

      <section class="svc-block">
        <div class="faq-split">
          <div class="faq-split__head">
            <span class="section-kicker">${hic('h-question-mark-circle')} Preguntas frecuentes</span>
            <h2 class="section-title section-title--left">Dudas sobre la app Saldo</h2>
            <a class="btn btn--accent" href="${wa('Hola, tengo una duda sobre la app Saldo')}" target="_blank" rel="noopener">${hic('h-chat-bubble-left-right')} Pregúntanos directamente</a>
          </div>
          <div class="faq-list">
${APP.faq.map(f => '            <details class="faq-item"><summary><span>' + esc(f.q) + '</span><span class="faq-icon" aria-hidden="true">+</span></summary><div class="faq-answer">' + esc(f.a) + '</div></details>').join('\n')}
          </div>
        </div>
      </section>

      <section class="svc-block">
        <h2 class="section-title section-title--left">Servicios relacionados</h2>
        <div class="svc-related">
${APP.related.map(r => { const o = byKey[r]; return '          <a class="svc-related__card" href="/servicios/' + o.slug + '/"><span class="svc-related__icon" aria-hidden="true">' + hic(o.icon) + '</span><span class="svc-related__label">' + esc(o.label) + '</span></a>'; }).join('\n')}
        </div>
      </section>

      <section class="svc-block">
        <h2 class="section-title section-title--left">Otros tips de Windows para el negocio</h2>
        <div class="svc-related svc-related--one">
          <a class="svc-related__card" href="/tips/"><span class="svc-related__icon" aria-hidden="true">${hic('h-light-bulb')}</span><span class="svc-related__label">Guías de respaldo, redes y seguridad</span></a>
        </div>
      </section>

      <section class="svc-block">
        <h2 class="section-title section-title--left">Ficha del producto</h2>
        <ul class="svc-facts">
          <li><span class="svc-facts__k">Desarrollador</span><a href="${APP.devUrl}" target="_blank" rel="noopener">${esc(APP.desarrollador)}</a></li>
          <li><span class="svc-facts__k">Google Play</span>${esc(APP.paquete)}</li>
          <li><span class="svc-facts__k">Idiomas</span>Español, inglés y portugués</li>
          <li><span class="svc-facts__k">Sitio del app</span><a href="${APP.devUrl}" target="_blank" rel="noopener">alejandrofragozo.github.io/saldo-web</a></li>
        </ul>
        <p class="tip-prose">${esc(APP.avisoMarca)}</p>
      </section>

      <section class="svc-cta">
        <div class="svc-cta__panel">
        <h2 class="section-title">${esc(APP.ctaTitle)}</h2>
        <p class="svc-cta__text">${esc(APP.ctaText)}</p>
        <a class="btn btn--accent btn--lg" href="${wa('Hola, quiero que me monten Saldo en el negocio')}" target="_blank" rel="noopener">${hic('h-chat-bubble-left-right')} Escribir por WhatsApp</a>
        </div>
      </section>
    </div>
  </main>`;
}

function appPage() {
  return `<!DOCTYPE html>
<!-- Generado por scripts/build-pages.js a partir de scripts/app-saldo-content.js. No editar a mano. -->
<html lang="es" data-theme="light">
<head>
${headBase({ title: APP.title, meta: APP.meta, h1: APP.h1, url: urlApp, ld: appLd(), ogImage: NEG.url + '/img/apps/saldo-og.jpg' })}
</head>
<body class="svc-page-body">
${header()}

${appMain()}

${footer()}
  <script src="/js/app-core.js" defer></script>
</body>
</html>
`;
}

/* ============================================
   SOLUCIONES — pagina /soluciones/kioskcast/ y el hub /soluciones/
   A diferencia de /apps/saldo/, que describe un producto ajeno, aquí el
   desarrollador somos nosotros: el contenido sale de scripts/kioskcast-content.js
   y cada afirmación tiene que poder señalarse en el repositorio del producto.
   ============================================ */
const SOLUCIONES = [require('./kioskcast-content.js')];
const urlSol = s => NEG.url + '/soluciones/' + s.slug + '/';

function validarSoluciones() {
  SOLUCIONES.forEach(s => {
    if (s.slug !== s.slug.toLowerCase() || /[^a-z0-9-]/.test(s.slug)) warnings.push(s.slug + ': slug no es ascii minusculo con guiones');
    if (s.title.length > 65) warnings.push(s.slug + ': title de ' + s.title.length + ' caracteres (max 65)');
    if (s.h1.length > 65) warnings.push(s.slug + ': h1 de ' + s.h1.length + ' caracteres (max 65)');
    if (s.meta.length > 165) warnings.push(s.slug + ': meta de ' + s.meta.length + ' caracteres (max 165)');
    if (!s.intro || s.intro.length !== 2) warnings.push(s.slug + ': «intro» debe tener 2 parrafos');
    if (!s.pasos || s.pasos.length !== 4) warnings.push(s.slug + ': «pasos» debe tener 4 entradas');
    if (!s.noHace || s.noHace.length < 3) warnings.push(s.slug + ': «noHace» debe listar al menos 3 limitaciones reales');
    s.related.forEach(r => { if (!byKey[r]) warnings.push(s.slug + ': related apunta a «' + r + '», que no es un servicio'); });
    if (s.servicioUrl && !/\/servicios\/[a-z0-9-]+\//.test(s.servicioUrl)) warnings.push(s.slug + ': servicioUrl «' + s.servicioUrl + '» no es una pagina de servicio');
    if (s.servicioUrl && !fs.existsSync(path.join(ROOT, s.servicioUrl.replace(/^\//, ''), 'index.html'))) warnings.push(s.slug + ': no existe la pagina ' + s.servicioUrl);
    s.capturas.forEach(x => {
      if (!x.w || !x.h) warnings.push(s.slug + ': «' + x.src + '» sin width/height, da CLS');
      if (!fs.existsSync(path.join(ROOT, x.src.replace(/^\//, '')))) warnings.push(s.slug + ': falta el archivo ' + x.src);
    });
    if (s.video) {
      if (!s.video.w || !s.video.h) warnings.push(s.slug + ': video sin width/height, da CLS');
      ['src', 'poster'].forEach(k => {
        if (!s.video[k]) warnings.push(s.slug + ': video sin «' + k + '»');
        else if (!fs.existsSync(path.join(ROOT, s.video[k].replace(/^\//, '')))) warnings.push(s.slug + ': falta el archivo ' + s.video[k]);
      });
      if (!s.video.guion || s.video.guion.length < 5) warnings.push(s.slug + ': el video necesita transcripción (minimo 5 lineas de guion)');
    }
  });
}

function solLd(s) {
  const ld = [
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: 'KioskCast',
      applicationCategory: 'MultimediaApplication',
      operatingSystem: 'Android 8.0 o superior, y Windows o Linux para el hub',
      description: s.meta,
      url: urlSol(s),
      image: NEG.url + s.capturas[0].src,
      screenshot: s.capturas.map(c => NEG.url + c.src),
      featureList: s.capacidades,
      softwareVersion: s.hubVersion,
      developer: { '@type': 'Organization', name: NEG.nombre, url: NEG.url + '/' },
      publisher: { '@type': 'Organization', name: NEG.nombre, url: NEG.url + '/' }
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Service',
      name: 'Implementación de ' + s.h1.split(',')[0],
      serviceType: 'Señalización digital para televisores',
      description: s.meta,
      url: urlSol(s),
      provider: { '@type': 'Organization', name: NEG.nombre, url: NEG.url + '/' },
      areaServed: NEG.cobertura.map(c => ({ '@type': 'City', name: c }))
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Inicio', item: NEG.url + '/' },
        { '@type': 'ListItem', position: 2, name: 'Soluciones', item: NEG.url + '/soluciones/' },
        { '@type': 'ListItem', position: 3, name: s.h1.split(',')[0], item: urlSol(s) }
      ]
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: s.faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } }))
    }
  ];
  if (s.video) {
    ld.push({
      '@context': 'https://schema.org',
      '@type': 'VideoObject',
      name: s.video.title,
      description: s.video.desc,
      thumbnailUrl: NEG.url + s.video.poster,
      uploadDate: '2026-11-12',
      duration: 'PT1M',
      contentUrl: NEG.url + s.video.src,
      inLanguage: 'es',
      publisher: { '@type': 'Organization', name: NEG.nombre, url: NEG.url + '/' }
    });
  }
  return ld;
}

function solVideo(s) {
  if (!s.video) return '';
  const v = s.video;
  return `      <section class="svc-block">
        <h2 class="section-title section-title--left">${esc(v.title)}</h2>
        <figure class="sol-video">
          <video controls playsinline preload="none" width="${v.w}" height="${v.h}" poster="${v.poster}" aria-label="${esc(v.title)}">
            <source src="${v.src}" type="video/mp4">
            <p>Tu navegador no reproduce el video. <a href="${v.src}">Descárgalo en MP4</a>.</p>
          </video>
          <figcaption>${esc(v.desc)}</figcaption>
        </figure>
        <details class="sol-transcript">
          <summary>Transcripción del video</summary>
          <p class="tip-prose">${esc(v.nota)}</p>
          <ol>
${v.guion.map(g => '            <li>' + esc(g) + '</li>').join('\n')}
          </ol>
        </details>
      </section>

`;
}

function solMain(s) {
  return `  <main id="contenido" class="svc-page">
    <div class="container">
${crumbs([['Inicio', '/'], ['Soluciones', '/soluciones/'], [s.h1, null]])}

      <header class="svc-hero">
        <span class="section-kicker">${hic('h-circle-stack')} ${esc(s.kicker)}</span>
        <h1 class="section-title section-title--left">${esc(s.h1)}</h1>
${s.intro.map(t => '        <p class="svc-hero__lead">' + esc(t) + '</p>').join('\n')}
        <div class="svc-hero__actions">
          <a class="btn btn--accent btn--lg" href="${wa('Hola, me interesa KioskCast para las pantallas de mi negocio')}" target="_blank" rel="noopener">${hic('h-chat-bubble-left-right')} Pedir por WhatsApp</a>
          <a class="btn btn--ghost btn--lg" href="${esc(s.descargas.url)}" target="_blank" rel="noopener">${hic('h-folder')} Descargar KioskCast</a>
          <a class="btn btn--ghost btn--lg" href="${s.servicioUrl}">Ver el servicio de implementación</a>
        </div>
        <ul class="svc-facts">
          <li><span class="svc-facts__k">Dónde</span>${esc(NEG.cobertura.join(' · '))}</li>
          <li><span class="svc-facts__k">Pantallas</span>TVs y monitores con Android 8.0 o superior</li>
          <li><span class="svc-facts__k">Desarrollador</span>${esc(NEG.nombre)}</li>
        </ul>
      </header>

${solVideo(s)}      <section class="svc-block">
        <h2 class="section-title section-title--left">Qué hace</h2>
        <ul class="svc-includes">
${s.capacidades.map(i => '          <li>' + esc(i) + '</li>').join('\n')}
        </ul>
      </section>

      <section class="svc-block">
        <h2 class="section-title section-title--left">Así se ve el panel</h2>
        <div class="sol-shots">
${s.capturas.map(c => '          <figure class="sol-shot"><img src="' + c.src + '" width="' + c.w + '" height="' + c.h + '" alt="' + esc(c.alt) + '" loading="lazy" decoding="async"><figcaption>' + esc(c.cap) + '</figcaption></figure>').join('\n')}
        </div>
        <p class="tip-prose">${esc(s.avisoCapturas)}</p>
      </section>

      <section class="svc-block">
        <h2 class="section-title section-title--left">¿Te suena alguna de estas situaciones?</h2>
        <div class="svc-symptoms">
${s.sintomas.map(x => '          <article class="svc-symptom"><h3>' + esc(x.q) + '</h3><p>' + esc(x.a) + '</p></article>').join('\n')}
        </div>
      </section>

      <section class="svc-block">
        <h2 class="section-title section-title--left">De qué se compone</h2>
        <div class="sol-parts">
${s.partes.map(p => '          <article class="sol-part"><span class="sol-part__icon" aria-hidden="true">' + hic(p.icon) + '</span><h3>' + esc(p.t) + '</h3><p>' + esc(p.d) + '</p></article>').join('\n')}
        </div>
      </section>

      <section class="svc-block">
        <h2 class="section-title section-title--left">Descargas</h2>
        <p class="tip-prose">${esc(s.descargas.intro)}</p>
        <ul class="sol-downloads">
${s.descargas.archivos.map(a => '          <li><span class="sol-downloads__icon" aria-hidden="true">' + hic(a.icon) + '</span><div class="sol-downloads__body"><h3>' + esc(a.t) + '</h3><p class="sol-downloads__meta">' + esc(a.meta) + '</p><p class="sol-downloads__d">' + esc(a.d) + '</p></div></li>').join('\n')}
        </ul>
        <div class="sol-downloads__cta">
          <a class="btn btn--accent btn--lg" href="${esc(s.descargas.url)}" target="_blank" rel="noopener">${hic('h-folder')} ${esc(s.descargas.cta)}</a>
        </div>
        <p class="tip-prose sol-downloads__nota">${esc(s.descargas.nota)}</p>
      </section>

      <section class="svc-block">
        <h2 class="section-title section-title--left">Cómo lo implementamos</h2>
        <ol class="svc-steps">
${s.pasos.map((x, i) => '          <li><span class="svc-steps__n" aria-hidden="true">' + String(i + 1).padStart(2, '0') + '</span><div><h3>' + esc(x.t) + '</h3><p>' + esc(x.d) + '</p></div></li>').join('\n')}
        </ol>
      </section>

      <section class="svc-block">
        <h2 class="section-title section-title--left">Ficha técnica</h2>
        <ul class="svc-facts svc-facts--sol">
${s.ficha.map(([k, v]) => '          <li><span class="svc-facts__k">' + esc(k) + '</span>' + esc(v) + '</li>').join('\n')}
        </ul>
      </section>

      <section class="svc-block">
        <h2 class="section-title section-title--left">Qué no hace hoy</h2>
        <p class="tip-prose">Lo publicamos para que nadie contrate esto esperando algo que no está. Son limitaciones del producto tal como corre hoy, no promesas de hoja de ruta.</p>
        <ul class="svc-includes sol-notyet">
${s.noHace.map(i => '          <li>' + esc(i) + '</li>').join('\n')}
        </ul>
      </section>

      <section class="svc-block">
        <div class="faq-split">
          <div class="faq-split__head">
            <span class="section-kicker">${hic('h-question-mark-circle')} Preguntas frecuentes</span>
            <h2 class="section-title section-title--left">Dudas sobre KioskCast</h2>
            <a class="btn btn--accent" href="${wa('Hola, tengo una duda sobre KioskCast')}" target="_blank" rel="noopener">${hic('h-chat-bubble-left-right')} Pregúntanos directamente</a>
          </div>
          <div class="faq-list">
${s.faq.map(f => '            <details class="faq-item"><summary><span>' + esc(f.q) + '</span><span class="faq-icon" aria-hidden="true">+</span></summary><div class="faq-answer">' + esc(f.a) + '</div></details>').join('\n')}
          </div>
        </div>
      </section>

      <section class="svc-block">
        <h2 class="section-title section-title--left">Servicios relacionados</h2>
        <div class="svc-related">
${s.related.map(r => { const o = byKey[r]; return '          <a class="svc-related__card" href="/servicios/' + o.slug + '/"><span class="svc-related__icon" aria-hidden="true">' + hic(o.icon) + '</span><span class="svc-related__label">' + esc(o.label) + '</span></a>'; }).join('\n')}
        </div>
      </section>

      <section class="svc-cta">
        <div class="svc-cta__panel">
        <h2 class="section-title">${esc(s.ctaTitle)}</h2>
        <p class="svc-cta__text">${esc(s.ctaText)}</p>
        <a class="btn btn--accent btn--lg" href="${wa('Hola, quiero cotizar KioskCast para mi negocio')}" target="_blank" rel="noopener">${hic('h-chat-bubble-left-right')} Escribir por WhatsApp</a>
        </div>
      </section>
    </div>
  </main>`;
}

function solPage(s) {
  return `<!DOCTYPE html>
<!-- Generado por scripts/build-pages.js a partir de scripts/kioskcast-content.js. No editar a mano. -->
<html lang="es" data-theme="light">
<head>
${headBase({ title: s.title, meta: s.meta, h1: s.h1, url: urlSol(s), ld: solLd(s) })}
</head>
<body class="svc-page-body">
${header()}

${solMain(s)}

${footer()}
  <script src="/js/app-core.js" defer></script>
</body>
</html>
`;
}

function solHub() {
  const ld = [{
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Soluciones tecnológicas de Servitecbaq',
    description: 'Productos que Servitecbaq desarrolla e instalan en Barranquilla, en su propia red y sin suscripciones de terceros.',
    url: NEG.url + '/soluciones/',
    inLanguage: 'es'
  }];
  return `<!DOCTYPE html>
<!-- Generado por scripts/build-pages.js. No editar a mano. -->
<html lang="es" data-theme="light">
<head>
${headBase({
    title: 'Soluciones tecnológicas desarrolladas por Servitecbaq',
    meta: 'Los productos que Servitecbaq desarrolla e instala en Barranquilla: señalización digital para TVs, en tu propia red y sin suscripción de terceros.',
    h1: 'Soluciones desarrolladas por Servitecbaq',
    url: NEG.url + '/soluciones/', ld: ld
  })}
</head>
<body class="svc-page-body">
${header()}

  <main id="contenido" class="svc-page">
    <div class="container">
${crumbs([['Inicio', '/'], ['Soluciones', null]])}
      <header class="svc-hero">
        <span class="section-kicker">${hic('h-circle-stack')} Soluciones</span>
        <h1 class="section-title section-title--left">Soluciones desarrolladas por Servitecbaq</h1>
        <p class="svc-hero__lead">Además del servicio técnico, construimos software propio cuando el problema del cliente pide algo que no se compra hecho. Aquí están esos productos: los escribimos nosotros, los instalamos nosotros y respondemos nosotros.</p>
        <p class="svc-hero__lead">No son servicios aislados ni aplicaciones de terceros que recomendamos. Cada producto opera en la red del cliente y se entrega implementado y en operación, con soporte en Barranquilla, Soledad y Puerto Colombia.</p>
      </header>
      <section class="svc-block">
${SOLUCIONES.map(s => `      <div class="tip-cat">
        <div class="tip-index tip-index--one">
          <a class="tip-index__card" href="/soluciones/${s.slug}/"><span class="tip-index__icon" aria-hidden="true">${hic('h-circle-stack')}</span><h3>${esc(s.h1)}</h3><p>${esc(s.meta)}</p><span class="tip-index__k">${hic('h-sparkles')} Señalización digital en TVs Android</span></a>
        </div>
      </div>`).join('\n')}
      </section>
      <section class="svc-cta">
        <div class="svc-cta__panel">
        <h2 class="section-title">¿Necesitas algo que no está en la lista?</h2>
        <p class="svc-cta__text">Buena parte de lo que desarrollamos empezó como el problema de un cliente. Cuéntanos el tuyo.</p>
        <a class="btn btn--accent btn--lg" href="${wa('Hola, quiero hablar de una solución a la medida')}" target="_blank" rel="noopener">${hic('h-chat-bubble-left-right')} Escribir por WhatsApp</a>
        </div>
      </section>
    </div>
  </main>

${footer()}
  <script src="/js/app-core.js" defer></script>
</body>
</html>
`;
}

/* ============================================
   US — /us/, la oferta remota para clientes en Estados Unidos
   Pagina en ingles generada desde scripts/us-content.js. La puerta por pais no
   vive aqui: js/us-gate.js la decide en el navegador y el HTML se publica
   completo (contenido + muro), asi un buscador lee la pagina y quien entra desde
   otro pais ve el muro con regreso al espanol.
   ============================================ */
const US = require('./us-content.js');
const urlUs = NEG.url + '/' + US.slug + '/';
const waUs = txt => 'https://wa.me/' + NEG.whatsapp + '?text=' + encodeURIComponent(txt);

/* Ruta interna del bloque «explore»: tiene que existir el index o el ancla. */
function existeRutaInterna(href) {
  const [p, ancla] = href.split('#');
  if (ancla) {
    const home = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    return new RegExp('id="' + ancla + '"').test(home);
  }
  if (p === '/' || p === '') return fs.existsSync(path.join(ROOT, 'index.html'));
  return fs.existsSync(path.join(ROOT, p.replace(/\/+$/, ''), 'index.html'));
}

function validarUs() {
  if (US.title.length > 65) warnings.push('us: title de ' + US.title.length + ' caracteres (max 65)');
  if (US.meta.length > 165) warnings.push('us: meta description de ' + US.meta.length + ' caracteres (max 165)');
  if (US.h1.length > 65) warnings.push('us: h1 de ' + US.h1.length + ' caracteres (max 65)');
  if (!US.intro || US.intro.length !== 2) warnings.push('us: «intro» debe tener 2 parrafos');
  if (!US.servicios || US.servicios.length !== 4) warnings.push('us: «servicios» debe tener 4 lanes');
  if (!US.pasos || US.pasos.length !== 4) warnings.push('us: «pasos» debe tener 4 entradas');
  if (!US.faq || US.faq.length < 5) warnings.push('us: «faq» debe tener al menos 5 preguntas');
  if (!US.fuera || US.fuera.filas.length < 3) warnings.push('us: «fuera» debe declarar al menos 3 limitaciones');
  if (!US.zona || US.zona.filas.length !== 4) warnings.push('us: «zona» debe listar las 4 zonas de EE. UU.');
  if (!fs.existsSync(path.join(ROOT, US.ogImage))) warnings.push('us: la imagen OG «' + US.ogImage + '» no existe en el repo');

  const sprite = fs.readFileSync(path.join(ROOT, 'img', 'heroicons.svg'), 'utf8');
  const ids = new Set((sprite.match(/id="([^"]+)"/g) || []).map(m => m.slice(4, -1)));
  US.servicios.forEach(s => { if (!ids.has(s.icon)) warnings.push('us: icono «' + s.icon + '» no existe en el sprite'); });
  US.comunicacion.filas.forEach(f => { if (!ids.has(f[0])) warnings.push('us: icono «' + f[0] + '» no existe en el sprite'); });

  US.explorar.links.forEach(([t, href]) => {
    if (href.charAt(0) !== '/') { warnings.push('us: «' + t + '» no es una ruta interna'); return; }
    if (!existeRutaInterna(href)) warnings.push('us: «' + t + '» apunta a ' + href + ', que no resuelve');
  });
  US.nav.forEach(([t, href]) => {
    if (href.charAt(0) !== '#') return;
    const body = usMain(US);
    if (!new RegExp('id="' + href.slice(1) + '"').test(body)) warnings.push('us: el enlace de menu «' + t + '» no tiene seccion ' + href);
  });
}

function usLd() {
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Service',
      name: US.h1,
      serviceType: 'Remote IT administration and support',
      description: US.meta,
      url: urlUs,
      provider: {
        '@type': 'Organization',
        name: NEG.nombre,
        url: NEG.url + '/',
        email: NEG.email
        /* Sin «telephone»: el servicio se presta por escrito y publicar un telefono
           invite a llamar, que es justo lo que esta pagina descarta. */
      },
      areaServed: [{ '@type': 'Country', name: 'United States' }],
      availableLanguage: ['English', 'Spanish'],
      availableChannel: {
        '@type': 'ServiceChannel',
        serviceUrl: waUs(US.cta.waText),
        availableLanguage: ['en', 'es']
      },
      /* Sin «timeZone» en el horario: OpeningHoursSpecification solo admite
         dayOfWeek/opens/closes/validFrom/validThrough, y esa propiedad de mas la
         marca Google. La zona (UTC−5) va en los datos visibles del hero. */
      hoursOfOperation: { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], opens: '09:00', closes: '17:00' }
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: NEG.url + '/' },
        { '@type': 'ListItem', position: 2, name: 'U.S. remote services', item: urlUs }
      ]
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: US.faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } }))
    }
  ];
}

/* Header en ingles: mismo esqueleto y mismos ids que header(), para que
   app-core.js (tema y menu) funcione sin variacion. */
function usHeader() {
  return `  <header class="header" id="siteHeader">
    <div class="header__shell">
      <div class="header__inner">
        <a href="/" class="logo" aria-label="${esc(NEG.nombre)} home">
          <span class="logo__mark" aria-hidden="true"><svg viewBox="0 0 208 208" width="24" height="24" aria-hidden="true" focusable="false"><g fill="currentColor"><polygon points="8,70 128,10 164,28 60,80 96,98 96,134 8,90"/><polygon points="200,138 80,198 44,180 148,128 112,110 112,74 200,118"/></g></svg></span>
          <span class="logo__text">SERVITEC<span class="logo__text-accent">BAQ</span></span>
        </a>
        <nav class="nav" id="nav" aria-label="Main navigation">
${US.nav.map(([t, h]) => '          <a href="' + h + '"' + (h === '/' ? ' data-us-escape' : '') + '>' + esc(t) + '</a>').join('\n')}
        </nav>
        <div class="header__actions">
          <button class="theme-toggle" id="themeToggle" aria-label="Change theme">
            <span class="theme-icon-light" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg></span>
            <span class="theme-icon-dark" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M6.3 17.7l-1.4 1.4M19.1 4.9l-1.4 1.4"/></svg></span>
          </button>
          <a href="${waUs(US.cta.waText)}" class="btn btn--accent btn--sm header__cta" target="_blank" rel="noopener">
            Chat with us
          </a>
          <button class="nav-toggle" id="navToggle" aria-label="Open menu" aria-expanded="false" aria-controls="nav">${hic('h-bars-3')}</button>
        </div>
      </div>
    </div>
  </header>`;
}

/* Footer en ingles. Las columnas «Company» y «Contact» llevan al sitio en
   espanol: el visitante de EE. UU. puede recorrerlo. */
function usFooter() {
  return `  <footer class="footer">
    <div class="container">
      <div class="footer-grid">
        <div class="footer-col footer-col--brand">
          <a href="/" class="logo" aria-label="Servitecbaq">
            <img class="footer-mark" src="/img/isotype-reverse.svg" alt="" width="56" height="56">
            <span class="logo__text">SERVITEC<span class="logo__text-accent">BAQ</span></span>
          </a>
          <p class="footer-col__desc">Remote Microsoft 365, backup and endpoint administration for U.S. businesses. An IT firm based in Barranquilla, Colombia, working in writing.</p>
        </div>
        <div class="footer-col">
          <h3>Services</h3>
          <ul>
${US.servicios.map(s => '            <li><a href="#servicios">' + esc(s.t) + '</a></li>').join('\n')}
          </ul>
        </div>
        <div class="footer-col">
          <h3>Spanish site</h3>
          <ul>
${US.explorar.links.map(([t, h]) => '            <li><a href="' + h + '"' + (h === '/' ? ' data-us-escape' : '') + '>' + esc(t.split('·')[0].trim()) + '</a></li>').join('\n')}
          </ul>
        </div>
        <div class="footer-col">
          <h3>Contact</h3>
          <ul>
            <li><a href="${waUs(US.cta.waText)}" target="_blank" rel="noopener">WhatsApp chat</a></li>
            <li><a href="mailto:${NEG.email}">${esc(NEG.email)}</a></li>
            <li>Barranquilla, Colombia</li>
            <li>Mon–Sat · 9:00–17:00 UTC−5</li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom">
        <p>© 2026 servitecbaq · All rights reserved</p>
      </div>
    </div>
  </footer>`;
}

function usMain(u) {
  return `  <main id="main" class="svc-page">
    <div class="container">
      <nav class="crumbs" aria-label="Breadcrumb">
        <ol>
          <li><a href="/" data-us-escape>Home</a></li>
          <li aria-hidden="true">/</li>
          <li><a href="/">Spanish site</a></li>
          <li aria-hidden="true">/</li>
          <li aria-current="page">U.S. remote services</li>
        </ol>
      </nav>

      <div class="us-content">
      <header class="svc-hero">
        <span class="section-kicker">${hic('h-globe-alt')} ${esc(u.kicker)}</span>
        <h1 class="section-title section-title--left">${esc(u.h1)}</h1>
${u.intro.map(t => '        <p class="svc-hero__lead">' + esc(t) + '</p>').join('\n')}
        <div class="svc-hero__actions">
          <a class="btn btn--accent btn--lg" href="${waUs(u.cta.waText)}" target="_blank" rel="noopener">${hic('h-chat-bubble-left-right')} ${esc(u.cta.waLabel)}</a>
          <a class="btn btn--ghost btn--lg" href="mailto:${NEG.email}?subject=${encodeURIComponent(u.cta.mailSubject)}">${hic('h-envelope')} ${esc(u.cta.mailLabel)}</a>
        </div>
        <ul class="svc-facts">
${u.facts.map(([k, v]) => '          <li><span class="svc-facts__k">' + esc(k) + '</span>' + esc(v) + '</li>').join('\n')}
        </ul>
      </header>

      <section class="svc-block" id="servicios">
        <h2 class="section-title section-title--left">What we administer remotely</h2>
        <p class="svc-block__lead">${esc(u.serviciosIntro)}</p>
        <div class="us-svc">
${u.servicios.map(s => `          <article class="us-svc__card"><span class="us-svc__icon" aria-hidden="true">${hic(s.icon)}</span><h3>${esc(s.t)}</h3><p class="us-svc__d">${esc(s.d)}</p><ul>
${s.items.map(i => '            <li>' + esc(i) + '</li>').join('\n')}
          </ul></article>`).join('\n')}
        </div>
      </section>

      <section class="svc-block" id="comunicacion">
        <h2 class="section-title section-title--left">${esc(u.comunicacion.title)}</h2>
        <p class="svc-block__lead">${esc(u.comunicacion.intro)}</p>
        <div class="sol-parts">
${u.comunicacion.filas.map(([ic, t, d]) => '          <article class="sol-part"><span class="sol-part__icon" aria-hidden="true">' + hic(ic) + '</span><h3>' + esc(t) + '</h3><p>' + esc(d) + '</p></article>').join('\n')}
        </div>
      </section>

      <section class="svc-block" id="zona">
        <h2 class="section-title section-title--left">${esc(u.zona.title)}</h2>
        <p class="svc-block__lead">${esc(u.zona.intro)}</p>
        <ul class="us-zonas">
${u.zona.filas.map(([z, h, n]) => '          <li class="us-zonas__fila"><span class="us-zonas__z">' + esc(z) + '</span><span class="us-zonas__hora">' + esc(h) + '</span><span class="us-zonas__n">' + esc(n) + '</span></li>').join('\n')}
        </ul>
        <p class="tip-prose">${esc(u.zona.nota)}</p>
      </section>

      <section class="svc-block" id="pasos">
        <h2 class="section-title section-title--left">From first message to steady state</h2>
        <ol class="svc-steps">
${u.pasos.map((x, i) => '          <li><span class="svc-steps__n" aria-hidden="true">' + String(i + 1).padStart(2, '0') + '</span><div><h3>' + esc(x.t) + '</h3><p>' + esc(x.d) + '</p></div></li>').join('\n')}
        </ol>
      </section>

      <section class="svc-block">
        <h2 class="section-title section-title--left">Company profile</h2>
        <ul class="svc-facts svc-facts--sol">
${u.ficha.map(([k, v]) => '          <li><span class="svc-facts__k">' + esc(k) + '</span>' + esc(v) + '</li>').join('\n')}
        </ul>
      </section>

      <section class="svc-block" id="fuera">
        <h2 class="section-title section-title--left">${esc(u.fuera.title)}</h2>
        <p class="tip-prose">Published on purpose: these are the limits of the service as it runs today, so nobody signs up expecting something else.</p>
        <ul class="svc-includes sol-notyet">
${u.fuera.filas.map(i => '          <li>' + esc(i) + '</li>').join('\n')}
        </ul>
      </section>

      <section class="svc-block" id="faq">
        <div class="faq-split">
          <div class="faq-split__head">
            <span class="section-kicker">${hic('h-question-mark-circle')} Frequently asked</span>
            <h2 class="section-title section-title--left">Questions about the remote service</h2>
            <a class="btn btn--accent" href="${waUs('Hi Servitecbaq, I have a question about your remote IT services in the United States.')}" target="_blank" rel="noopener">${hic('h-chat-bubble-left-right')} Ask us directly</a>
          </div>
          <div class="faq-list">
${u.faq.map(f => '            <details class="faq-item"><summary><span>' + esc(f.q) + '</span><span class="faq-icon" aria-hidden="true">+</span></summary><div class="faq-answer">' + esc(f.a) + '</div></details>').join('\n')}
          </div>
        </div>
      </section>

      <section class="svc-block">
        <h2 class="section-title section-title--left">${esc(u.explorar.title)}</h2>
        <p class="svc-block__lead">${esc(u.explorar.intro)}</p>
        <div class="svc-related">
${u.explorar.links.map(([t, h]) => '          <a class="svc-related__card" href="' + h + '"' + (h === '/' ? ' data-us-escape' : '') + '><span class="svc-related__icon" aria-hidden="true">' + hic('h-globe-alt') + '</span><span class="svc-related__label">' + esc(t) + '</span></a>').join('\n')}
        </div>
      </section>

      <section class="svc-cta">
        <div class="svc-cta__panel">
        <h2 class="section-title">${esc(u.ctaFinal.title)}</h2>
        <p class="svc-cta__text">${esc(u.ctaFinal.text)}</p>
        <a class="btn btn--accent btn--lg" href="${waUs(u.ctaFinal.waText)}" target="_blank" rel="noopener">${hic('h-chat-bubble-left-right')} ${esc(u.cta.waLabel)}</a>
        <a class="btn btn--ghost btn--lg" href="mailto:${NEG.email}?subject=${encodeURIComponent(u.cta.mailSubject)}">${hic('h-envelope')} ${esc(NEG.email)}</a>
        </div>
      </section>
      </div>

      <div class="us-muro" role="region" aria-label="${esc(u.muro.t)}" hidden>
        <div class="us-muro__panel">
          <span class="us-muro__badge">${hic('h-map-pin')} ${esc(u.muro.badge)}</span>
          <h2>${esc(u.muro.t)}</h2>
          <p>${esc(u.muro.d)}</p>
          <div class="us-muro__actions">
            <a class="btn btn--accent btn--lg" href="${u.muro.a1Href}" data-us-escape>${hic('h-arrow-path')} ${esc(u.muro.a1)}</a>
            <a class="btn btn--ghost btn--lg" href="mailto:${NEG.email}?subject=${encodeURIComponent(u.cta.mailSubject)}">${hic('h-envelope')} ${esc(u.muro.a2)}</a>
          </div>
          <p class="us-muro__nota">${esc(u.muro.nota)}</p>
        </div>
      </div>
    </div>
  </main>`;
}

function usPage() {
  return `<!DOCTYPE html>
<!-- Generado por scripts/build-pages.js a partir de scripts/us-content.js. No editar a mano. -->
<html lang="${US.lang}" data-theme="light">
<head>
${headBase({
    title: US.title, meta: US.meta, h1: US.h1, url: urlUs, ld: usLd(),
    ogLocale: 'en_US', ogImage: NEG.url + US.ogImage
  })}
</head>
<body class="svc-page-body">
${usHeader()}

${usMain(US)}

${usFooter()}
  <script src="/js/app-core.js" defer></script>
  <script src="/js/us-gate.js" defer></script>
</body>
</html>
`;
}

/* Las URLs del sitemap, en el orden en que se publican. */
function urlsDelSitemap() {
  return [NEG.url + '/'].concat(SERVICIOS.map(urlDe), [NEG.url + '/tips/'], tipIdx.map(urlTip), [urlApp],
    [NEG.url + '/soluciones/'], SOLUCIONES.map(urlSol), [NEG.url + '/marca/'], [urlUs]);
}

function sitemap() {  // Fecha local del contenido: toISOString() trae la hora UTC, que en Colombia
  // (+0 respecto a -5) deja un <lastmod> en el futuro.
  const d = new Date(fs.statSync(path.join(ROOT, 'services.json')).mtimeMs);
  const today = [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
  const urls = urlsDelSitemap();
  return `<?xml version="1.0" encoding="UTF-8"?>
<!-- Generado por scripts/build-pages.js -->
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => '  <url>\n    <loc>' + u + '</loc>\n    <lastmod>' + today + '</lastmod>\n  </url>').join('\n')}
</urlset>
`;
}

validarConModal();
validarEnlaces();
validarTips();
validarApp();
validarSoluciones();
validarUs();

if (warnings.length) {
  console.log('Avisos:');
  warnings.forEach(w => console.log('  - ' + w));
}

if (checkOnly) {
  console.log(warnings.length ? 'Validación con avisos.' : 'Validación limpia.');
  process.exit(0);
}

let escritas = 0;
// CRLF: core.autocrlf=true deja el checkout del repo con saltos de línea CRLF.
// Si el generador escribiera LF, cada build dejaría las páginas como "modificadas".
const escribir = (file, txt) => fs.writeFileSync(file, txt.replace(/\r?\n/g, '\r\n'), 'utf8');
SERVICIOS.forEach(s => {
  const dir = path.join(ROOT, 'servicios', s.slug);
  fs.mkdirSync(dir, { recursive: true });
  escribir(path.join(dir, 'index.html'), page(s));
  escritas++;
});
escribir(path.join(ROOT, 'sitemap.xml'), sitemap());

let tipsEscritas = 0;
tipIdx.forEach(i => {
  const dir = path.join(ROOT, 'tips', TIPS_C[i].slug);
  fs.mkdirSync(dir, { recursive: true });
  escribir(path.join(dir, 'index.html'), tipPage(tip(i)));
  tipsEscritas++;
});
fs.mkdirSync(path.join(ROOT, 'tips'), { recursive: true });
escribir(path.join(ROOT, 'tips', 'index.html'), tipsHub());

const dirApp = path.join(ROOT, 'apps', APP.slug);
fs.mkdirSync(dirApp, { recursive: true });
escribir(path.join(dirApp, 'index.html'), appPage());

SOLUCIONES.forEach(s => {
  const dir = path.join(ROOT, 'soluciones', s.slug);
  fs.mkdirSync(dir, { recursive: true });
  escribir(path.join(dir, 'index.html'), solPage(s));
});
fs.mkdirSync(path.join(ROOT, 'soluciones'), { recursive: true });
escribir(path.join(ROOT, 'soluciones', 'index.html'), solHub());

const dirUs = path.join(ROOT, US.slug);
fs.mkdirSync(dirUs, { recursive: true });
escribir(path.join(dirUs, 'index.html'), usPage());

console.log(escritas + ' paginas de servicio, ' + tipsEscritas + ' de tips, 1 de app, ' + SOLUCIONES.length +
  ' de soluciones y 1 de EE. UU. generadas; sitemap.xml reescrito (' + urlsDelSitemap().length + ' URLs).');
