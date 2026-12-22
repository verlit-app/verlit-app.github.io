// Llega acá quien apunta la cámara al QR de Verlit para Windows (#pc=…&ip=…&p=…, y &r=… si el código del relevo es
// otro) o al de la pantalla de la TV (#CODIGO). Los datos van después del #: no llegan a ningún servidor, y esta página
// no los guarda ni los manda a ningún lado. Solo arma con ellos el enlace que abre la app.
(function () {
  'use strict';
  var LETRAS = /^[CDFHJKMNPQRTVWXY34679]{6}$/; // las del relevo y de verlit-win/lib/enlace/protocolo.dart
  var PUERTO = 47615;

  function id(x) { return document.getElementById(x); }

  // Como leerCodigo() de protocolo.dart: sin espacios, guiones ni puntos, y en mayúsculas.
  function codigo(v) {
    v = String(v || '').trim().toUpperCase().replace(/[\s\-·.]/g, '');
    return LETRAS.test(v) ? v : null;
  }

  // Como ipPrivada() de protocolo.dart, solo IPv4: red local (10/8, 172.16/12, 192.168/16), enlace local y la propia.
  function ipPrivada(v) {
    var m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(String(v || '').trim());
    if (!m) return null;
    var b = [+m[1], +m[2], +m[3], +m[4]];
    if (b[0] > 255 || b[1] > 255 || b[2] > 255 || b[3] > 255) return null;
    var local = b[0] === 10 || (b[0] === 172 && b[1] >= 16 && b[1] < 32) || (b[0] === 192 && b[1] === 168) ||
      (b[0] === 169 && b[1] === 254) || b[0] === 127;
    return local ? b.join('.') : null;
  }

  // Como EnlaceUnir.leer() de protocolo.dart.
  function leer(hash) {
    var h = String(hash || '').replace(/^#/, '');
    if (h.indexOf('pc=') < 0) {
      var tv = codigo(h);
      return tv ? { tipo: 'tv', codigo: tv } : null;
    }
    var datos = {};
    h.split('&').forEach(function (par) {
      var i = par.indexOf('=');
      if (i > 0) { try { datos[par.slice(0, i)] = decodeURIComponent(par.slice(i + 1)); } catch (e) { /* se ignora */ } }
    });
    var pc = codigo(datos.pc);
    if (!pc) return null;
    var ips = [];
    String(datos.ip || '').split(',').forEach(function (x) {
      var a = ipPrivada(x);
      if (a && ips.length < 4 && ips.indexOf(a) < 0) ips.push(a);
    });
    var p = /^\d{1,5}$/.test(datos.p || '') ? +datos.p : 0;
    var r = codigo(datos.r);
    return { tipo: 'pc', codigo: pc, ips: ips, puerto: p > 0 && p < 65536 ? p : PUERTO, relevo: r && r !== pc ? r : null };
  }

  // Los mismos datos, ya revisados, para la app.
  function enlace(d) {
    if (d.tipo === 'tv') return 'verlit://tv/' + d.codigo;
    var partes = ['pc=' + d.codigo];
    if (d.ips.length) partes.push('ip=' + d.ips.join(','));
    partes.push('p=' + d.puerto);
    if (d.relevo) partes.push('r=' + d.relevo);
    return 'verlit://unir?' + partes.join('&');
  }

  function poner(rotulo, titulo, nota, ayuda) {
    id('unir-rotulo-texto').textContent = rotulo;
    id('unir-titulo').textContent = titulo;
    id('unir-nota').textContent = nota;
    id('unir-ayuda').textContent = ayuda || '';
    id('unir-ayuda').hidden = !ayuda;
  }

  function mostrar() {
    var d = leer(location.hash);
    var movil = document.documentElement.classList.contains('es-movil');
    var abrir = id('unir-abrir'), caja = id('unir-codigo');
    abrir.hidden = true;
    abrir.removeAttribute('href');
    caja.hidden = true;
    if (!d) {
      poner('Verlit', 'Este enlace no trae un código',
        'Vuelve a apuntar la cámara del celular al código QR de la pantalla o de Verlit para Windows.');
      return;
    }
    id('unir-codigo-tipo').textContent = d.tipo === 'pc' ? 'Código de la PC' : 'Código de la pantalla';
    id('unir-codigo-valor').textContent = d.codigo.slice(0, 3) + ' ' + d.codigo.slice(3);
    caja.hidden = false;
    if (!movil) {
      poner(d.tipo === 'pc' ? 'Verlit para Windows' : 'Pantalla de la iglesia', 'Escanea el código con el celular',
        d.tipo === 'pc'
          ? 'Esta página es para el celular: apunta su cámara al código QR que muestra Verlit para Windows.'
          : 'Esta página es para el celular: apunta su cámara al código QR que muestra la pantalla.');
      return;
    }
    abrir.href = enlace(d);
    abrir.hidden = false;
    if (d.tipo === 'pc') {
      poner('Verlit para Windows', 'Conecta tu celular con la PC',
        'Toca el botón para abrir Verlit y unirte a la PC de la iglesia. Tu celular hará de micrófono.',
        'Si no se abre sola, revisa que tengas Verlit instalada y actualizada.');
    } else {
      poner('Pantalla de la iglesia', 'Conecta tu celular a la pantalla',
        'Toca el botón para abrir Verlit y conectarte a esta pantalla.',
        'Si no se abre sola, entra en la app Verlit, toca el ícono de la TV y escribe este código.');
    }
  }

  window.addEventListener('hashchange', mostrar);
  mostrar();
})();
