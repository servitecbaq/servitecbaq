/* Puerta por país de /us/. Se carga en el inicio (index.html) y en /us/
   (js/us-gate.js lo añade el generador). No es control de acceso: la detección
   vive en el navegador, así que una VPN o JavaScript apagado la evaden. Decidir
   en el borde requeriría tocar la zona de Cloudflare; aquí se eligió no tocarla.
   Lo que hace:
     - en el inicio, si el visitante conecta desde EE. UU., le abre la oferta de
       /us/ (MODO 'panel' muestra el panel de entrada; 'redirect' salta directo);
     - en /us/, si el país no es EE. UU., activa el muro con regreso al español.
   Si la geolocalización falla, la página se muestra tal cual: preferimos dejar
   entrar a un cliente antes que cerrarle la puerta por un proveedor caído. */
(function () {
  var MODO = 'panel';           /* 'panel' | 'redirect' */
  var DESTINO = '/us/';
  var KEY = 'sbq-us-country';   /* 'US' | 'other' | 'unknown', por pestaña */
  var ESC = 'sbq-us-espanol';   /* pidió quedarse en español */
  var VISTO = 'sbq-us-panel';   /* ya lo invitamos en esta sesión */
  var TIMEOUT = 1400;

  var path = location.pathname;
  var enUs = /^\/us(\/index\.html)?\/?$/i.test(path);
  /* La invitación solo en el inicio: quien llega a un tip por Google desde EE. UU.
     se queda leyendo el tip. */
  var esInicio = !enUs && (path === '/' || /^\/index\.html$/i.test(path));

  function get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }

  /* ipwho.is, freeipapi y geojs abren CORS y no piden clave. Se intenta cada una
     con un tope corto: el visitante no debe esperar a un proveedor caído. */
  var fuentes = [
    ['https://ipwho.is/', function (d) { return d && d.country_code; }],
    ['https://freeipapi.com/api/json', function (d) { return d && d.countryCode; }],
    ['https://get.geojs.io/v1/ip/geo.json', function (d) { return d && d.country_code; }]
  ];

  function consultar(url, leer, listo) {
    if (typeof AbortController !== 'function') { listo(null); return; }
    var ctl = new AbortController();
    var t = setTimeout(function () { ctl.abort(); }, TIMEOUT);
    fetch(url, { signal: ctl.signal }).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      return r.json();
    }).then(function (j) { clearTimeout(t); listo(leer(j) || null); })
      .catch(function () { clearTimeout(t); listo(null); });
  }

  function pais(done, i) {
    if (i >= fuentes.length) { done(null); return; }
    consultar(fuentes[i][0], fuentes[i][1], function (codigo) {
      if (codigo) done(codigo.toUpperCase()); else pais(done, i + 1);
    });
  }

  /* El panel se inyecta, no vive en el HTML: así no aparece ni un frame antes de
     saber el país, y sin JavaScript el inicio queda intacto. */
  function mostrarPanel() {
    var p = document.createElement('div');
    p.className = 'sbq-us';
    p.setAttribute('role', 'dialog');
    p.setAttribute('aria-modal', 'true');
    p.setAttribute('aria-labelledby', 'sbq-us-t');
    p.innerHTML =
      '<div class="sbq-us__panel">' +
      '<span class="sbq-us__k">Servitecbaq · United States</span>' +
      '<h2 id="sbq-us-t">We administer Microsoft 365, backups and endpoints for U.S. teams — remotely, in writing.</h2>' +
      '<p class="sbq-us__d">You are visiting from the United States, so this is the page for you: the services, the hours that overlap your time zone and how to start. Everything else on this site is in Spanish, written for our local market in Barranquilla.</p>' +
      '<div class="sbq-us__actions">' +
      '<a class="btn btn--accent btn--lg" href="' + DESTINO + '">Open the U.S. services page</a>' +
      '<button type="button" class="btn btn--ghost btn--lg sbq-us__no">Continue in Spanish</button>' +
      '</div></div>';
    document.body.appendChild(p);
    document.documentElement.classList.add('sbq-us-on');
    var cerrar = function () {
      put(ESC, '1');
      p.remove();
      document.documentElement.classList.remove('sbq-us-on');
    };
    p.querySelector('.sbq-us__no').addEventListener('click', cerrar);
    p.addEventListener('click', function (ev) { if (ev.target === p) cerrar(); });
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') cerrar(); });
    p.querySelector('.sbq-us__no').focus();
  }

  function aplicar(codigo) {
    var resuelto = codigo === null ? 'unknown' : (codigo === 'US' ? 'US' : 'other');
    put(KEY, resuelto);

    if (enUs) {
      if (resuelto === 'other') mostrarMuro();
      return;
    }
    if (resuelto !== 'US' || !esInicio || get(ESC) === '1' || get(VISTO) === '1') return;
    put(VISTO, '1');
    if (MODO === 'redirect') location.replace(DESTINO); else mostrarPanel();
  }

  /* Muro de /us/: el generador deja el bloque en el DOM con hidden; la clase en
     <html> es lo que cambia qué se ve (ver css/pages.css). */
  function mostrarMuro() {
    var muro = document.querySelector('.us-muro');
    var contenido = document.querySelector('.us-content');
    document.documentElement.classList.add('us-blocked');
    if (contenido) contenido.setAttribute('aria-hidden', 'true');
    if (muro) {
      muro.removeAttribute('hidden');
      muro.setAttribute('tabindex', '-1');
      muro.focus();
    }
  }

  /* Enlaces al sitio en español dentro de /us/: apagan la invitación del inicio
     para que el visitante de EE. UU. pueda recorrerlo sin que lo devolvamos. */
  document.addEventListener('click', function (ev) {
    var a = ev.target && ev.target.closest ? ev.target.closest('[data-us-escape]') : null;
    if (a) put(ESC, '1');
  });

  var cached = get(KEY);
  if (cached && cached !== 'unknown') aplicar(cached); else pais(aplicar, 0);
})();
