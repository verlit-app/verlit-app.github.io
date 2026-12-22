// Llega acá quien apunta la cámara al QR de la pantalla o de la PC. Lo que va después del # no sale del celular.
// De la dirección solo se usa un código de 6 letras ya revisado: las IP y el puerto del QR de la PC no se usan nunca
// en esta página, así nadie puede usarla para mandar a la gente a otro lado.
(function () {
  'use strict';
  var CODIGO = /^[CDFHJKMNPQRTVWXY34679]{6}$/;
  function id(x) { return document.getElementById(x); }
  function ver() {
    var hash = location.hash.slice(1), codigo = hash.toUpperCase();
    // QR de la PC: #pc=CODIGO&ip=…&p=…, con &r=CODIGO cuando el código del relevo es otro (el botón va por el relevo).
    var pc = /(?:^|&)pc=([^&]*)/i.exec(hash), r = /(?:^|&)r=([^&]*)/i.exec(hash);
    if (pc) codigo = (r && CODIGO.test(r[1].toUpperCase()) ? r[1] : pc[1]).toUpperCase();
    if (!CODIGO.test(codigo)) return;
    id('codigo').textContent = codigo.slice(0, 3) + ' ' + codigo.slice(3);
    id('abrir').href = 'verlit://tv/' + codigo;
    id('abrir').hidden = false;
    id('nota').textContent = 'Si no se abre sola, entra en la app Verlit, toca el ícono de la TV y escribe este código.';
  }
  window.onhashchange = ver;
  ver();
})();
