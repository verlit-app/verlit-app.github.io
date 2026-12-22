// Verlit · verlit-app.github.io. Sin cookies, sin analítica y sin pedir nada a otros sitios.
(function () {
  'use strict';
  var html = document.documentElement;
  html.classList.remove('sin-js');
  html.classList.add('con-js');

  // Qué tienda mostrar primero: la del teléfono que abre la página.
  var ua = navigator.userAgent || '';
  var ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  var android = /Android/i.test(ua);
  if (ios) html.classList.add('es-ios', 'es-movil');
  else if (android) html.classList.add('es-android', 'es-movil');
  else if (/Windows NT/.test(ua)) html.classList.add('es-windows');

  var quieto = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (quieto) html.classList.add('quieto');

  // Aparecer al bajar. Si algo falla, se muestra todo.
  var sube = document.querySelectorAll('.sube');
  function mostrarTodo() { for (var i = 0; i < sube.length; i++) sube[i].classList.add('visto'); }
  try {
    if (quieto || !('IntersectionObserver' in window)) mostrarTodo();
    else {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('visto'); io.unobserve(e.target); } });
      }, { rootMargin: '0px 0px -6% 0px' });
      for (var i = 0; i < sube.length; i++) io.observe(sube[i]);
    }
  } catch (e) { mostrarTodo(); }

  // Menú del celular.
  var boton = document.getElementById('menu-boton'), menu = document.getElementById('menu');
  if (boton && menu) {
    var cerrar = function () { menu.classList.remove('abierto'); boton.setAttribute('aria-expanded', 'false'); };
    boton.addEventListener('click', function () {
      var abierto = menu.classList.toggle('abierto');
      boton.setAttribute('aria-expanded', abierto ? 'true' : 'false');
    });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) cerrar(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') cerrar(); });
    document.addEventListener('click', function (e) { if (!e.target.closest('.barra')) cerrar(); });
  }

  // El brillo del vidrio sigue al puntero (solo con mouse).
  if (!quieto && window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.addEventListener('pointermove', function (e) {
      var v = e.target && e.target.closest ? e.target.closest('.vidrio') : null;
      if (!v) return;
      var r = v.getBoundingClientRect();
      v.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
      v.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
    }, { passive: true });
  }

  // La lectura que avanza: se encienden las palabras como si alguien leyera, y al terminar pasa al versículo
  // siguiente, como hace la app en modo culto.
  var lectura = document.querySelector('[data-lectura]');
  if (lectura && !quieto && 'IntersectionObserver' in window) {
    var versos = [
      ['Juan 3:16', 'Porque de tal manera amó Dios al mundo, que ha dado a su Hijo unigénito, para que todo aquel que en él cree, no se pierda, mas tenga vida eterna.'],
      ['Juan 3:17', 'Porque no envió Dios a su Hijo al mundo para condenar al mundo, sino para que el mundo sea salvo por él.']
    ];
    var texto = lectura.querySelector('.leyendo-texto'), cita = lectura.querySelector('cite');
    var cual = 0, palabra = 0, reloj = null, viendo = false, spans = [];
    var armar = function () {
      texto.textContent = '';
      spans = versos[cual][1].split(' ').map(function (p, i, todas) {
        var s = document.createElement('span');
        s.textContent = p;
        texto.appendChild(s);
        if (i < todas.length - 1) texto.appendChild(document.createTextNode(' '));
        return s;
      });
      cita.textContent = versos[cual][0];
      palabra = 0;
    };
    var paso = function () {
      reloj = null;
      if (!viendo) return;
      if (palabra > 0) spans[palabra - 1].className = 'leida';
      if (palabra < spans.length) {
        spans[palabra].className = 'ahora';
        palabra++;
        reloj = setTimeout(paso, /[,.;:]$/.test(spans[palabra - 1].textContent) ? 520 : 250);
        return;
      }
      reloj = setTimeout(function () {
        texto.classList.add('cambia');
        reloj = setTimeout(function () {
          cual = (cual + 1) % versos.length;
          armar();
          texto.classList.remove('cambia');
          reloj = setTimeout(paso, 700);
        }, 480);
      }, 1700);
    };
    armar();
    new IntersectionObserver(function (es) {
      viendo = es[0].isIntersecting;
      if (viendo && !reloj) reloj = setTimeout(paso, 500);
    }, { threshold: .45 }).observe(lectura);
  }
})();
