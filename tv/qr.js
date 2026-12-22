// Código QR propio y mínimo: bytes, corrección media (M), versiones 1 a 6 (hasta 106 caracteres).
// verlitQr('texto') devuelve una matriz de filas con true en los módulos oscuros.
var verlitQr = (function () {
  'use strict';
  // Por versión: bytes de datos por bloque, bytes de corrección por bloque, bloques, centro de la marca de alineación.
  var TABLA = [null, [16, 10, 1, 0], [28, 16, 1, 18], [44, 26, 1, 22], [32, 18, 2, 26], [43, 24, 2, 30], [27, 16, 4, 34]];

  var EXP = [], LOG = [], i, v = 1;
  for (i = 0; i < 255; i++) {
    EXP[i] = v;
    LOG[v] = i;
    v <<= 1;
    if (v & 256) v ^= 0x11d;
  }
  function por(a, b) { return a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0; }

  function correccion(datos, n) {
    var g = [1], r = [], i, j, f;
    for (i = 0; i < n; i++) {
      g.push(0);
      for (j = g.length - 1; j > 0; j--) g[j] = g[j] ^ por(g[j - 1], EXP[i]);
    }
    for (i = 0; i < n; i++) r.push(0);
    for (i = 0; i < datos.length; i++) {
      f = datos[i] ^ r.shift();
      r.push(0);
      for (j = 0; j < n; j++) r[j] ^= por(g[j + 1], f);
    }
    return r;
  }

  function enBytes(texto) {
    var s = unescape(encodeURIComponent(texto)), b = [], i;
    for (i = 0; i < s.length; i++) b.push(s.charCodeAt(i));
    return b;
  }

  function mascara(m, f, c) {
    switch (m) {
      case 0: return (f + c) % 2 === 0;
      case 1: return f % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (f + c) % 3 === 0;
      case 4: return (Math.floor(f / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return (f * c) % 2 + (f * c) % 3 === 0;
      case 6: return ((f * c) % 2 + (f * c) % 3) % 2 === 0;
      default: return ((f + c) % 2 + (f * c) % 3) % 2 === 0;
    }
  }

  // Cuánto cuesta leerlo: tiras y manchas de un mismo color, y desequilibrio entre claros y oscuros.
  function costo(q) {
    var n = q.length, t = 0, oscuros = 0, f, c, k, a, b;
    for (f = 0; f < n; f++) {
      a = b = 1;
      for (c = 0; c < n; c++) {
        if (q[f][c]) oscuros++;
        if (c) {
          a = q[f][c] === q[f][c - 1] ? a + 1 : 1;
          b = q[c][f] === q[c - 1][f] ? b + 1 : 1;
          t += (a === 5 ? 3 : a > 5 ? 1 : 0) + (b === 5 ? 3 : b > 5 ? 1 : 0);
        }
        k = q[f][c];
        if (f && c && q[f - 1][c] === k && q[f][c - 1] === k && q[f - 1][c - 1] === k) t += 3;
      }
    }
    return t + Math.floor(Math.abs(oscuros * 20 / (n * n) - 10)) * 10;
  }

  return function (texto) {
    var bytes = enBytes(texto), ver = 1, T, i, j, k, f, c;
    while (ver <= 6 && bytes.length + 2 > TABLA[ver][0] * TABLA[ver][2]) ver++;
    if (ver > 6) throw new Error('El texto no entra en el código');
    T = TABLA[ver];

    // Modo bytes, largo, contenido y relleno.
    var total = T[0] * T[2], datos = [0x40 | bytes.length >> 4], previo = bytes.length;
    for (i = 0; i < bytes.length; i++) {
      datos.push((previo & 15) << 4 | bytes[i] >> 4);
      previo = bytes[i];
    }
    datos.push((previo & 15) << 4);
    for (i = 0; datos.length < total; i++) datos.push(i % 2 ? 0x11 : 0xec);

    var bloques = [], cor = [], sale = [];
    for (i = 0; i < T[2]; i++) {
      bloques.push(datos.slice(i * T[0], (i + 1) * T[0]));
      cor.push(correccion(bloques[i], T[1]));
    }
    for (j = 0; j < T[0]; j++) for (i = 0; i < T[2]; i++) sale.push(bloques[i][j]);
    for (j = 0; j < T[1]; j++) for (i = 0; i < T[2]; i++) sale.push(cor[i][j]);

    // Marcas fijas. En «fijo» queda señalado dónde no van datos.
    var n = 17 + 4 * ver, base = [], fijo = [];
    for (f = 0; f < n; f++) {
      base.push([]);
      fijo.push([]);
      for (c = 0; c < n; c++) {
        base[f].push(f === 6 ? c % 2 === 0 : c === 6 ? f % 2 === 0 : false);
        fijo[f].push(f === 6 || c === 6);
      }
    }
    function marca(cf, cc, radio) {
      for (var a = -radio; a <= radio; a++) for (var b = -radio; b <= radio; b++) {
        if (cf + a < 0 || cc + b < 0 || cf + a >= n || cc + b >= n) continue;
        var d = Math.max(Math.abs(a), Math.abs(b));
        base[cf + a][cc + b] = radio === 2 ? d !== 1 : d !== 2 && d !== 4;
        fijo[cf + a][cc + b] = true;
      }
    }
    marca(3, 3, 4);
    marca(3, n - 4, 4);
    marca(n - 4, 3, 4);
    if (T[3]) marca(T[3], T[3], 2);
    for (i = 0; i < 9; i++) {
      fijo[8][i] = fijo[i][8] = true;
      if (i < 8) fijo[8][n - 1 - i] = fijo[n - 1 - i][8] = true;
    }

    // Datos en zigzag desde abajo a la derecha.
    var bit = 0, sube = true, x, y;
    for (c = n - 1; c > 0; c -= 2) {
      if (c === 6) c--;
      for (i = 0; i < n; i++) {
        y = sube ? n - 1 - i : i;
        for (k = 0; k < 2; k++) {
          x = c - k;
          if (fijo[y][x]) continue;
          base[y][x] = bit < sale.length * 8 && (sale[bit >> 3] >> (7 - bit % 8) & 1) === 1;
          bit++;
        }
      }
      sube = !sube;
    }

    // Se prueban las ocho máscaras y queda la más fácil de leer.
    var mejor = null, menos = Infinity;
    for (var m = 0; m < 8; m++) {
      var q = [];
      for (f = 0; f < n; f++) {
        q.push([]);
        for (c = 0; c < n; c++) q[f].push(fijo[f][c] ? base[f][c] : base[f][c] !== mascara(m, f, c));
      }
      // Formato: corrección M (00) y máscara, con su propia corrección.
      var r = m << 10;
      for (i = 14; i >= 10; i--) if (r >> i & 1) r ^= 0x537 << (i - 10);
      var formato = (m << 10 | r) ^ 0x5412;
      for (i = 0; i < 15; i++) {
        var b = (formato >> i & 1) === 1;
        if (i < 6) q[i][8] = b; else if (i < 8) q[i + 1][8] = b; else q[n - 15 + i][8] = b;
        if (i < 8) q[8][n - 1 - i] = b; else if (i < 9) q[8][15 - i] = b; else q[8][14 - i] = b;
      }
      q[n - 8][8] = true;
      var t = costo(q);
      if (t < menos) { menos = t; mejor = q; }
    }
    return mejor;
  };
})();
