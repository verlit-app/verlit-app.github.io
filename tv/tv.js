// La pantalla de Verlit. JavaScript de 2011 a propósito: tiene que andar en televisores viejos.
// Todo lo que llega se escribe como texto (textContent), nunca como HTML.
(function () {
  'use strict';

  // Si otra página la mete en un marco (iframe), no arranca ni se conecta: así nadie puede tapar los versículos
  // con otra cosa ni usar la sala desde su sitio. GitHub Pages no deja mandar la cabecera que lo prohíbe.
  var enMarco;
  try { enMarco = window.top !== window.self; } catch (e) { enMarco = true; }
  if (enMarco) {
    var marco = document.createElement('p');
    marco.className = 'sin-js';
    marco.textContent = 'Abre esta página directamente, no dentro de otra.';
    document.body.appendChild(marco);
    return;
  }

  var cuerpo = document.body;
  function id(x) { return document.getElementById(x); }

  // Sin WebSocket, JSON, classList o canvas no se puede mostrar nada: se avisa, en vez de quedar en negro
  // o en «Buscando conexión a internet» para siempre.
  if (!window.WebSocket || !window.JSON || !('classList' in cuerpo) || !document.createElement('canvas').getContext) {
    var viejo = document.createElement('p');
    viejo.className = 'sin-js';
    viejo.textContent = 'Este navegador no puede mostrar los versículos. Prueba con el navegador de una computadora.';
    cuerpo.appendChild(viejo);
    return;
  }

  // ---------- Medidas ----------

  var rem = 20;
  function medidas() {
    var a = window.innerWidth || 1920, h = window.innerHeight || 1080;
    // En horizontal manda el lado que quede más corto respecto de 16:9; en vertical, el ancho.
    rem = a >= h ? Math.min(a / 96, h / 54) : Math.min(a / 27, h / 48);
    document.documentElement.style.fontSize = rem + 'px';
  }

  // ---------- Escenas: espera, listo, pasaje, negro ----------

  var escena = '';
  function irA(nueva) {
    if (escena === nueva) return;
    escena = nueva;
    cuerpo.className = cuerpo.className.replace(/\b(cargando|en-\w+)\b/g, '').trim() + ' en-' + nueva;
    if (nueva !== 'pasaje') {
      capas[0].caja.classList.remove('visible');
      capas[1].caja.classList.remove('visible');
      clearTimeout(relojPagina);
      actual = null;
    }
  }
  function clase(nombre, si) { cuerpo.classList[si ? 'add' : 'remove'](nombre); }

  // ---------- El pasaje ----------

  var capas = [], relojPagina = null, actual = null, arriba = 0;
  (function () {
    var cajas = document.querySelectorAll('.pasaje');
    for (var i = 0; i < 2; i++) {
      capas.push({
        caja: cajas[i],
        texto: cajas[i].querySelector('.texto'),
        referencia: cajas[i].querySelector('.referencia'),
        version: cajas[i].querySelector('.version'),
        paginas: cajas[i].querySelector('.paginas')
      });
    }
  })();

  function limites() {
    var a = window.innerWidth, h = window.innerHeight, vertical = a < h;
    var margen = (vertical ? 1.6 : 6) * rem;
    var alto = Math.min(.44 * h, h - .44 * h - 11.8 * rem) * 2; // el bloque se centra al 44 % del alto
    return { ancho: a - 2 * margen, alto: alto, min: (vertical ? 1.5 : 3) * rem, max: (vertical ? 4.4 : 11.5) * rem };
  }

  function probar(el, tam) {
    el.style.fontSize = tam + 'px';
    el.style.lineHeight = tam > 5 * rem ? '1.08' : '1.17';
    return { ancho: el.scrollWidth, alto: el.offsetHeight };
  }

  /** Busca la letra más grande que entra; devuelve false si ni la más chica alcanza. */
  function ajustar(capa) {
    var el = capa.texto, L = limites(), bajo = L.min, alto = L.max, i, m, medio;
    capa.caja.classList.remove('largo');
    el.style.width = L.ancho + 'px';
    m = probar(el, bajo);
    if (m.alto > L.alto) return false;
    m = probar(el, alto);
    if (m.alto > L.alto || m.ancho > L.ancho + 1) {
      for (i = 0; i < 9; i++) {
        medio = (bajo + alto) / 2;
        m = probar(el, medio);
        if (m.alto <= L.alto && m.ancho <= L.ancho + 1) bajo = medio; else alto = medio;
      }
      probar(el, bajo);
      alto = bajo;
    }
    // Más de seis renglones se leen mejor alineados a la izquierda.
    var renglones = Math.round(el.offsetHeight / parseFloat(getComputedStyle(el).lineHeight));
    if (renglones > 6) capa.caja.classList.add('largo');
    // Se angosta el bloque mientras no sume renglones: así no queda una palabra sola al final.
    var meta = el.offsetHeight, chico = L.ancho * .45, grande = L.ancho;
    for (i = 0; i < 9 && renglones > 1; i++) {
      medio = (chico + grande) / 2;
      el.style.width = medio + 'px';
      if (el.offsetHeight <= meta && el.scrollWidth <= medio + 1) grande = medio; else chico = medio;
    }
    el.style.width = Math.ceil(grande) + 'px';
    return true;
  }

  /** Parte un pasaje que no entra ni con la letra más chica, si se puede al final de una oración. */
  function partir(capa, texto) {
    var el = capa.texto, L = limites(), quedan = texto.split(/(\s+)/), paginas = [];
    el.style.width = L.ancho + 'px';
    while (quedan.length) {
      var bajo = 1, alto = quedan.length, medio;
      el.textContent = texto = quedan.join('');
      if (probar(el, L.min * 1.12).alto > L.alto) {
        while (bajo < alto) {
          medio = Math.ceil((bajo + alto) / 2);
          el.textContent = quedan.slice(0, medio).join('');
          if (el.offsetHeight <= L.alto) bajo = medio; else alto = medio - 1;
        }
        for (var i = bajo; i > bajo * .6; i--) {
          if (/[.;:?!][»”")]*$/.test(quedan[i - 1])) { bajo = i; break; }
        }
      } else {
        bajo = quedan.length;
      }
      var p = quedan.splice(0, bajo).join('').trim();
      if (p) paginas.push(p);
    }
    return paginas;
  }

  function pintar(capa, p) {
    capa.referencia.textContent = p.referencia;
    capa.version.textContent = p.version;
    capa.texto.textContent = p.paginas[p.pagina];
    capa.paginas.textContent = '';
    if (!ajustar(capa) && p.paginas.length === 1) {
      p.paginas = partir(capa, p.texto);
      p.pagina = 0;
      capa.texto.textContent = p.paginas[0];
      ajustar(capa);
    }
    if (p.paginas.length > 1) capa.paginas.textContent = (p.pagina + 1) + ' de ' + p.paginas.length;
  }

  /** Dibuja en la capa de atrás y cruza las dos con un fundido. */
  function cruzar(p) {
    actual = p;
    arriba = 1 - arriba;
    pintar(capas[arriba], p);
    capas[arriba].caja.classList.add('visible');
    capas[1 - arriba].caja.classList.remove('visible');
    clearTimeout(relojPagina);
    if (!p.fija && p.pagina < p.paginas.length - 1) {
      // Al ritmo de una lectura en voz alta: unas 14 letras por segundo.
      relojPagina = setTimeout(function () { pagina(1, false); }, Math.max(8000, p.paginas[p.pagina].length / 14 * 1000));
    }
  }

  function pagina(paso, aMano) {
    if (!actual) return;
    var n = actual.pagina + paso;
    if (n < 0 || n >= actual.paginas.length) return;
    actual.pagina = n;
    if (aMano) actual.fija = true; // desde que alguien pasa a mano, no avanza sola
    cruzar(actual);
  }

  function pasaje(m) {
    // Solo textos: lo que falta o no es texto queda vacío (nunca «undefined»); sin cita ni texto no se muestra nada.
    function texto(v) { return typeof v === 'string' ? v : ''; }
    var p = { referencia: texto(m.referencia), version: texto(m.version), texto: texto(m.texto), pagina: 0, fija: false };
    if (!p.texto && !p.referencia) return;
    // Al volver de un corte el celular repite el último: si ya está, no se mueve nada.
    if (escena === 'pasaje' && actual && actual.referencia === p.referencia && actual.texto === p.texto && actual.version === p.version) return;
    p.paginas = [p.texto];
    irA('pasaje');
    cruzar(p);
  }

  function reajustar() {
    medidas();
    if (escena === 'pasaje' && actual) {
      actual.paginas = [actual.texto];
      actual.pagina = 0;
      pintar(capas[arriba], actual);
    }
  }

  // ---------- Código y QR ----------

  function verCodigo(codigo) {
    var partes = id('codigo').children;
    partes[0].textContent = codigo.slice(0, 3);
    partes[1].textContent = codigo.slice(3);
    // El código va después del # para que no quede en el registro de ningún servidor.
    var direccion = location.href.replace(/[?#].*$/, '').replace(/[^\/]*$/, '') + 'unir/#' + codigo;
    var lienzo = id('qr').querySelector('canvas'), q = verlitQr(direccion), n = q.length, u = 12, f, c;
    lienzo.width = lienzo.height = n * u;
    var t = lienzo.getContext('2d');
    t.clearRect(0, 0, n * u, n * u);
    t.fillStyle = '#14100a';
    for (f = 0; f < n; f++) for (c = 0; c < n; c++) if (q[f][c]) t.fillRect(c * u, f * u, u, u);
    aviso('');
  }

  function aviso(texto) {
    id('aviso').textContent = texto;
    clase('sin-codigo', !!texto);
  }

  // ---------- Conexión ----------

  var relevo = typeof VERLIT_RELEVO === 'string' ? VERLIT_RELEVO : '';
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
    var deprueba = /[?&]relevo=([^&]+)/.exec(location.search);
    try { if (deprueba) relevo = decodeURIComponent(deprueba[1]); } catch (e) { /* mal escrito: queda el de config.js */ }
  }
  if (!/^wss?:\/\/./.test(relevo)) relevo = ''; // solo ws:// o wss://; si no, «La TV todavía no está disponible»

  var ws = null, sala = leerSala(), intentos = 0, relojVolver = null, relojLatido = null, relojRespuesta = null, corteDesde = 0;

  // La sala se recuerda solo en esta pestaña, para volver a ella si el televisor recarga la página.
  // Solo con la forma que da el relevo: una llave que no sirve como subprotocolo, o un código con otros caracteres,
  // dejarían la pantalla en «Buscando conexión a internet» para siempre, aun al recargar.
  function salaValida(codigo, llave) {
    return typeof codigo === 'string' && /^[CDFHJKMNPQRTVWXY34679]{6}$/.test(codigo) &&
      typeof llave === 'string' && /^[A-Za-z0-9_-]{32,64}$/.test(llave);
  }
  function leerSala() {
    try {
      var s = JSON.parse(sessionStorage.getItem('verlit'));
      return s && salaValida(s.codigo, s.llave) ? { codigo: s.codigo, llave: s.llave } : null;
    } catch (e) { return null; }
  }
  function guardarSala(s) {
    sala = s;
    try {
      if (s) sessionStorage.setItem('verlit', JSON.stringify(s)); else sessionStorage.removeItem('verlit');
    } catch (e) { /* sin memoria, al recargar da otro código */ }
  }

  function decir(m) { if (ws && ws.readyState === 1) ws.send(typeof m === 'string' ? m : JSON.stringify(m)); }

  function conectar() {
    clearTimeout(relojVolver);
    soltar();
    var yo;
    try {
      yo = new WebSocket(relevo + '/tv' + (sala ? '/' + sala.codigo : ''), sala ? ['verlit', sala.llave] : ['verlit']);
    } catch (e) { return volver(); }
    ws = yo;
    relojRespuesta = setTimeout(function () { if (ws === yo) { soltar(); volver(); } }, 12000);
    yo.onmessage = function (e) {
      if (ws !== yo) return;
      clearTimeout(relojRespuesta);
      if (e.data === 'pong') return;
      var m;
      try { m = JSON.parse(e.data); } catch (x) { return; }
      recibir(m);
    };
    yo.onclose = function (e) {
      if (ws !== yo) return;
      soltar();
      if (e.code === 4404 || e.code === 4410 || e.code === 4000) {
        // La sala terminó: se empieza de nuevo con otro código.
        guardarSala(null);
        aviso('Preparando la pantalla');
        irA('espera');
        intentos = 0;
        corte(false);
        relojVolver = setTimeout(conectar, 600);
      } else {
        volver(e.code === 4429 ? 60000 : 0);
      }
    };
  }

  function soltar() {
    clearInterval(relojLatido);
    clearTimeout(relojRespuesta);
    if (!ws) return;
    var viejo = ws;
    ws = null;
    viejo.onclose = viejo.onmessage = null;
    try { viejo.close(); } catch (e) { /* ya estaba cerrada */ }
  }

  function volver(espera) {
    corte(true);
    if (escena === 'espera') aviso('Buscando conexión a internet');
    var t = espera || Math.min(8000, 1000 * Math.pow(2, intentos)) * (.8 + Math.random() * .4);
    intentos++;
    clearTimeout(relojVolver);
    relojVolver = setTimeout(conectar, t);
  }

  function latido() {
    decir('ping');
    clearTimeout(relojRespuesta);
    var yo = ws;
    relojRespuesta = setTimeout(function () { if (ws === yo) { soltar(); volver(); } }, 10000);
  }

  function recibir(m) {
    if (!m) return;
    if (m.t === 'sala') {
      // Un código con otra forma no es de nuestro relevo: no se muestra ni va al QR; se suelta y se vuelve a probar.
      if (typeof m.codigo !== 'string' || !/^[CDFHJKMNPQRTVWXY34679]{6}$/.test(m.codigo)) { soltar(); volver(); return; }
      intentos = 0;
      corte(false);
      clearInterval(relojLatido);
      relojLatido = setInterval(latido, 25000);
      if (salaValida(m.codigo, m.llave)) guardarSala({ codigo: m.codigo, llave: m.llave });
      if (m.celular) {
        if (escena === 'espera' || !escena) irA('listo');
      } else {
        verCodigo(m.codigo);
        irA('espera');
      }
    } else if (m.t === 'celular') {
      id('listo-nota').textContent = m.presente ? 'El próximo versículo aparecerá aquí' : 'Esperando que vuelva el celular';
      if (m.presente && escena === 'espera') irA('listo');
    } else if (m.t === 'versiculo') {
      pasaje(m);
      decir({ t: 'visto', n: m.n });
    } else if (m.t === 'negro') {
      irA('negro');
      decir({ t: 'visto', n: m.n });
    }
  }

  // ---------- Reloj de reconexión ----------

  var relojCorte = null;
  function corte(si) {
    if (!si) {
      clearInterval(relojCorte);
      relojCorte = null;
      clase('con-corte', false);
      return;
    }
    if (relojCorte) return;
    corteDesde = Date.now();
    relojCorte = setInterval(function () {
      var s = Math.floor((Date.now() - corteDesde) / 1000);
      if (s < 3) return; // un corte breve no se nota
      id('corte').querySelector('span').textContent = 'Reconectando ' + Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2);
      var t = id('corte').querySelector('canvas').getContext('2d');
      t.clearRect(0, 0, 44, 44);
      t.lineWidth = 3;
      t.strokeStyle = '#4a4640';
      t.beginPath();
      t.arc(22, 22, 17, 0, 2 * Math.PI);
      t.stroke();
      t.strokeStyle = '#ffc978';
      t.lineCap = 'round';
      t.beginPath();
      t.moveTo(22, 22);
      t.lineTo(22 + 11 * Math.sin(s * Math.PI / 30), 22 - 11 * Math.cos(s * Math.PI / 30));
      t.stroke();
      clase('con-corte', true);
    }, 1000);
  }

  // ---------- Botones, control remoto y pantalla completa ----------

  var raiz = document.documentElement, relojMandos = null, relojSeguro = null;
  var pedir = raiz.requestFullscreen || raiz.webkitRequestFullscreen || raiz.webkitRequestFullScreen;
  var salir = document.exitFullscreen || document.webkitExitFullscreen || document.webkitCancelFullScreen;
  function enCompleta() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }

  function completa() {
    if (!pedir) return;
    var r = enCompleta() ? salir.call(document) : pedir.call(raiz);
    if (r && r['catch']) r['catch'](function () {});
    noDormir();
  }
  function mandos() {
    clase('con-mandos', true);
    clase('quieto', false);
    clearTimeout(relojMandos);
    relojMandos = setTimeout(function () {
      clase('con-mandos', false);
      clase('quieto', true);
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      dudar(false);
    }, 5000);
  }
  // Conectar otro celular corta al actual: se pide confirmar con un segundo toque.
  function dudar(si) {
    clearTimeout(relojSeguro);
    id('nuevo').textContent = si ? 'Toca otra vez para confirmar' : 'Conectar otro celular';
    id('nuevo').setAttribute('data-seguro', si ? '1' : '');
  }

  id('completa').hidden = !pedir;
  id('completa').onclick = completa;
  id('nuevo').onclick = function () {
    if (escena !== 'espera' && !this.getAttribute('data-seguro')) return dudar(true);
    dudar(false);
    if (ws && ws.readyState === 1) decir({ t: 'adios' }); // el relevo cierra la sala y la página pide otra
    else { guardarSala(null); conectar(); }
  };
  document.onmousemove = document.ontouchstart = mandos;
  document.onkeydown = function (e) {
    var k = e.keyCode, dentro = document.activeElement && document.activeElement.tagName === 'BUTTON';
    var varias = escena === 'pasaje' && actual && actual.paginas.length > 1;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (k === 70) { completa(); return; } // F
    if (varias && !dentro && (k === 37 || k === 39)) { pagina(k === 39 ? 1 : -1, true); e.preventDefault(); return; }
    if (k !== 13 && k !== 37 && k !== 38 && k !== 39 && k !== 40) return;
    mandos();
    if (k === 13 && dentro) return; // el navegador hace el clic
    var a = id('completa').hidden ? id('nuevo') : id('completa');
    (document.activeElement === a && k !== 13 ? id('nuevo') : a).focus();
    e.preventDefault();
  };
  document.onfullscreenchange = document.onwebkitfullscreenchange = function () {
    id('completa').textContent = enCompleta() ? 'Salir de pantalla completa' : 'Pantalla completa';
  };

  // En computadoras modernas evita que la pantalla se apague. En televisores depende de su protector de pantalla.
  function noDormir() {
    try { if (navigator.wakeLock) navigator.wakeLock.request('screen')['catch'](function () {}); } catch (e) { /* no se puede */ }
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) return;
    noDormir();
    if (relevo && !ws) { intentos = 0; conectar(); }
  });

  // ---------- Arranque ----------

  window.onresize = reajustar;
  window.addEventListener('online', function () { if (relevo && !ws) { intentos = 0; conectar(); } });
  medidas();
  aviso('Preparando la pantalla');
  irA('espera');
  mandos();
  noDormir();
  if (document.fonts && document.fonts.ready) {
    // Se piden ya: si el primer versículo se midiera con otra letra, quedaría mal de tamaño.
    document.fonts.load('40px "Instrument Serif"').then(reajustar, function () {});
  }
  if (relevo) conectar(); else aviso('La TV todavía no está disponible');
})();
