/* generador-datos.js - catálogo de distribuciones para "Generar datos"
 * Módulo puro (sin DOM): metadatos, parámetros, sampler con RNG inyectable
 * y curva de vista previa. Lo consume indexx-trabajo.js.
 */
var GeneradorDatos = (function () {
  'use strict';

  function _num(v, def) {
    if (v === '' || v === null || v === undefined) return def;
    var n = +v;
    return Number.isFinite(n) ? n : def;
  }

  function _pos(v, def) {
    var n = Math.abs(_num(v, def));
    return n > 0 ? n : def;
  }

  function _prob(v, def) {
    var n = _num(v, def);
    if (n < 0) return 0;
    if (n > 1) return 1;
    return n;
  }

  // RNG abierto (0,1): evita log(0) y tan(pi/2) exactos.
  function _u(r) {
    var u = +r();
    if (!(u > 0) || u >= 1) {
      u = Math.min(1 - 1e-12, Math.max(1e-12, u || 1e-12));
    }
    return u;
  }

  function _normal(mu, sig, r) {
    var u1 = _u(r), u2 = _u(r);
    return mu + sig * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  }

  function _uniform(a, b, r) {
    return a + r() * (b - a);
  }

  function _lognormal(mu, sig, r) {
    return Math.exp(_normal(mu, sig, r));
  }

  function _exponential(lam, r) {
    return -Math.log(_u(r)) / lam;
  }

  function _chiSq(df, r) {
    var k = Math.max(1, Math.round(df));
    var s = 0;
    for (var i = 0; i < k; i++) {
      var z = _normal(0, 1, r);
      s += z * z;
    }
    return s;
  }

  function _tStudent(df, loc, r) {
    return loc + _normal(0, 1, r) / Math.sqrt(_chiSq(df, r) / df);
  }

  // Marsaglia-Tsang: Gamma(alpha, escala=1).
  function _gamma(alpha, r) {
    alpha = Math.max(1e-6, _num(alpha, 2));
    if (alpha < 1) return _gamma(alpha + 1, r) * Math.pow(_u(r), 1 / alpha);
    var d = alpha - 1 / 3;
    var c = 1 / Math.sqrt(9 * d);
    while (true) {
      var x, v;
      do { x = _normal(0, 1, r); v = 1 + c * x; } while (v <= 0);
      v = v * v * v;
      var u = _u(r);
      if (u < 1 - 0.0331 * x * x * x * x) return d * v;
      if (Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v;
    }
  }

  function _beta(a, b, r) {
    var g1 = _gamma(a, r), g2 = _gamma(b, r);
    return g1 / (g1 + g2);
  }

  function _weibull(k, scale, r) {
    return scale * Math.pow(-Math.log(_u(r)), 1 / k);
  }

  function _fisher(d1, d2, r) {
    return (_chiSq(d1, r) / d1) / (_chiSq(d2, r) / d2);
  }

  function _cauchy(loc, scale, r) {
    return loc + scale * Math.tan(Math.PI * (_u(r) - 0.5));
  }

  function _poisson(lam, r) {
    lam = Math.max(1e-6, _num(lam, 4));
    if (lam < 30) {
      var L = Math.exp(-lam), k = 0, p = 1;
      do { k++; p *= _u(r); } while (p > L);
      return k - 1;
    }
    // Aproximación normal para λ grande (evita bucles/underflow).
    return Math.max(0, Math.round(lam + Math.sqrt(lam) * _normal(0, 1, r)));
  }

  function _binomial(n, p, r) {
    n = Math.max(1, Math.round(_num(n, 10)));
    p = _prob(p, 0.5);
    if (p <= 0) return 0;
    if (p >= 1) return n;
    if (n <= 100) {
      var c = 0;
      for (var i = 0; i < n; i++) if (r() < p) c++;
      return c;
    }
    var mean = n * p, sd = Math.sqrt(n * p * (1 - p));
    return Math.max(0, Math.min(n, Math.round(mean + sd * _normal(0, 1, r))));
  }

  // Geométrica 1-based: número de ensayos hasta el primer éxito.
  function _geometric(p, r) {
    p = _prob(p, 0.3);
    if (p >= 1) return 1;
    if (p <= 0) return Number.MAX_SAFE_INTEGER;
    return Math.max(1, Math.ceil(Math.log(_u(r)) / Math.log(1 - p)));
  }

  function _bernoulli(p, r) {
    return r() < _prob(p, 0.5) ? 1 : 0;
  }

  // Lanczos para la PMF de Binomial/Poisson en la vista previa.
  var _LG = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028,
    771.32342877765313, -176.61502916214059, 12.507343278686905,
    -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7
  ];
  function _lgamma(z) {
    if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - _lgamma(1 - z);
    z -= 1;
    var x = _LG[0];
    for (var i = 1; i < _LG.length; i++) x += _LG[i] / (z + i);
    var t = z + 7.5;
    return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
  }

  function _pmfPoisson(k, lam) {
    return Math.exp(-lam + k * Math.log(lam) - _lgamma(k + 1));
  }

  function _pmfBinomial(k, n, p) {
    if (p <= 0) return k === 0 ? 1 : 0;
    if (p >= 1) return k === n ? 1 : 0;
    return Math.exp(_lgamma(n + 1) - _lgamma(k + 1) - _lgamma(n - k + 1)
      + k * Math.log(p) + (n - k) * Math.log(1 - p));
  }

  var DIST = {
    normal: {
      nombre: 'Normal', nm: 'normales', familia: 'continua',
      desc: 'Simétrica alrededor de la media. Ideal para datos con variación natural o errores de medición.',
      params: [{ id: 'mu', lbl: 'Media (μ)', v: 50, s: 0.1 }, { id: 'sig', lbl: 'Desviación (σ)', v: 10, s: 0.1, mn: 0.001 }],
      sf: function (p) { return 'μ=' + _num(p.mu, 50) + ', σ=' + _pos(p.sig, 10); },
      sample: function (p, r) { return _normal(_num(p.mu, 50), _pos(p.sig, 10), r); }
    },
    uniform: {
      nombre: 'Uniforme', nm: 'uniformes', familia: 'continua',
      desc: 'Probabilidad constante en todo el rango. Sin valores más probables que otros.',
      params: [{ id: 'umin', lbl: 'Mínimo', v: 0 }, { id: 'umax', lbl: 'Máximo', v: 100 }],
      sf: function (p) { return 'rango [' + _num(p.umin, 0) + ', ' + _num(p.umax, 100) + ']'; },
      sample: function (p, r) { return _uniform(_num(p.umin, 0), _num(p.umax, 100), r); }
    },
    lognormal: {
      nombre: 'Log-normal', nm: 'log-normales', familia: 'continua',
      desc: 'Sesgada a la derecha. Solo valores positivos. Común en ingresos, tiempos de reacción.',
      params: [{ id: 'lmu', lbl: 'Media log (μ)', v: 0, s: 0.1 }, { id: 'lsig', lbl: 'Desv. log (σ)', v: 1, s: 0.1, mn: 0.001 }],
      sf: function (p) { return 'μ_log=' + _num(p.lmu, 0) + ', σ_log=' + _pos(p.lsig, 1); },
      sample: function (p, r) { return _lognormal(_num(p.lmu, 0), _pos(p.lsig, 1), r); }
    },
    exponential: {
      nombre: 'Exponencial', nm: 'exponenciales', familia: 'continua',
      desc: 'Decrece desde el origen. Modela tiempos de espera y fallos en equipos.',
      params: [{ id: 'lam', lbl: 'Tasa (λ)', v: 0.1, s: 0.01, mn: 0.001 }],
      sf: function (p) { var lam = _pos(p.lam, 0.1); return 'λ=' + lam.toFixed(3) + ', μ≈' + (1 / lam).toFixed(1); },
      sample: function (p, r) { return _exponential(_pos(p.lam, 0.1), r); }
    },
    t: {
      nombre: 't-Student', nm: 't-Student', familia: 'continua',
      desc: 'Como la normal pero con colas más pesadas. Adecuada cuando n es pequeño.',
      params: [{ id: 'df', lbl: 'Grados libertad (df)', v: 10, s: 1, mn: 1 }, { id: 'loc', lbl: 'Localización', v: 0 }],
      sf: function (p) { return 'df=' + _num(p.df, 10) + ', loc=' + _num(p.loc, 0); },
      sample: function (p, r) {
        var df = Math.max(1, Math.round(_num(p.df, 10)));
        return _tStudent(df, _num(p.loc, 0), r);
      }
    },
    beta: {
      nombre: 'Beta', nm: 'Beta', familia: 'continua',
      desc: 'Valores entre 0 y 1. Forma flexible según α y β. Útil para proporciones.',
      params: [{ id: 'al', lbl: 'Forma α', v: 2, s: 0.1, mn: 0.001 }, { id: 'be', lbl: 'Forma β', v: 5, s: 0.1, mn: 0.001 }],
      sf: function (p) { return 'α=' + _pos(p.al, 2) + ', β=' + _pos(p.be, 5); },
      sample: function (p, r) { return _beta(_pos(p.al, 2), _pos(p.be, 5), r); }
    },
    gamma: {
      nombre: 'Gamma', nm: 'Gamma', familia: 'continua',
      desc: 'Variable positiva y asimétrica. Se usa para tiempos de espera acumulados y tasa de fallos.',
      params: [{ id: 'al', lbl: 'Forma (α)', v: 2, s: 0.1, mn: 0.001 }, { id: 'sc', lbl: 'Escala (θ)', v: 1, s: 0.1, mn: 0.001 }],
      sf: function (p) { return 'α=' + _pos(p.al, 2) + ', θ=' + _pos(p.sc, 1); },
      sample: function (p, r) { return _gamma(_pos(p.al, 2), r) * _pos(p.sc, 1); }
    },
    weibull: {
      nombre: 'Weibull', nm: 'Weibull', familia: 'continua',
      desc: 'Variable positiva para tiempos de vida y fiabilidad. k<1 fallos tempranos, k>1 desgaste.',
      params: [{ id: 'k', lbl: 'Forma (k)', v: 2, s: 0.1, mn: 0.001 }, { id: 'sc', lbl: 'Escala (λ)', v: 1, s: 0.1, mn: 0.001 }],
      sf: function (p) { return 'k=' + _pos(p.k, 2) + ', λ=' + _pos(p.sc, 1); },
      sample: function (p, r) { return _weibull(_pos(p.k, 2), _pos(p.sc, 1), r); }
    },
    chi2: {
      nombre: 'Chi-cuadrado', nm: 'Chi-cuadrado', familia: 'continua',
      desc: 'Suma de cuadrados de normales estándar. Base de pruebas de bondad y varianza.',
      params: [{ id: 'df', lbl: 'Grados libertad (df)', v: 5, s: 1, mn: 1 }],
      sf: function (p) { return 'df=' + Math.max(1, Math.round(_num(p.df, 5))); },
      sample: function (p, r) { return _chiSq(Math.max(1, Math.round(_num(p.df, 5))), r); }
    },
    f: {
      nombre: 'F de Fisher', nm: 'F de Fisher', familia: 'continua',
      desc: 'Cociente de dos chi-cuadrado divididas por sus grados de libertad. Base de ANOVA.',
      params: [{ id: 'df1', lbl: 'Grados libertad numerador (df1)', v: 5, s: 1, mn: 1 }, { id: 'df2', lbl: 'Grados libertad denominador (df2)', v: 10, s: 1, mn: 1 }],
      sf: function (p) {
        return 'df1=' + Math.max(1, Math.round(_num(p.df1, 5))) + ', df2=' + Math.max(1, Math.round(_num(p.df2, 10)));
      },
      sample: function (p, r) {
        return _fisher(Math.max(1, Math.round(_num(p.df1, 5))), Math.max(1, Math.round(_num(p.df2, 10))), r);
      }
    },
    cauchy: {
      nombre: 'Cauchy', nm: 'Cauchy', familia: 'continua',
      desc: 'Simétrica con colas muy pesadas; media y varianza no existen. Útil para valores extremos.',
      params: [{ id: 'loc', lbl: 'Localización (x₀)', v: 0, s: 0.1 }, { id: 'sc', lbl: 'Escala (γ)', v: 1, s: 0.1, mn: 0.001 }],
      sf: function (p) { return 'x₀=' + _num(p.loc, 0) + ', γ=' + _pos(p.sc, 1); },
      sample: function (p, r) { return _cauchy(_num(p.loc, 0), _pos(p.sc, 1), r); }
    },
    poisson: {
      nombre: 'Poisson', nm: 'Poisson', familia: 'discreta',
      desc: 'Conteos por unidad de tiempo o área. Media y varianza iguales a λ.',
      params: [{ id: 'lam', lbl: 'Media (λ)', v: 4, s: 0.1, mn: 0.001 }],
      sf: function (p) { return 'λ=' + _pos(p.lam, 4); },
      sample: function (p, r) { return _poisson(_pos(p.lam, 4), r); }
    },
    binomial: {
      nombre: 'Binomial', nm: 'binomiales', familia: 'discreta',
      desc: 'Número de éxitos en n ensayos independientes con probabilidad p.',
      params: [{ id: 'n', lbl: 'Ensayos (n)', v: 10, s: 1, mn: 1 }, { id: 'p', lbl: 'Probabilidad (p)', v: 0.5, s: 0.01, mn: 0, mx: 1 }],
      sf: function (p) { return 'n=' + Math.max(1, Math.round(_num(p.n, 10))) + ', p=' + _prob(p.p, 0.5); },
      sample: function (p, r) { return _binomial(_num(p.n, 10), _prob(p.p, 0.5), r); }
    },
    geometric: {
      nombre: 'Geométrica', nm: 'geométricas', familia: 'discreta',
      desc: 'Número de ensayos hasta el primer éxito (1, 2, ...). Media ≈ 1/p.',
      params: [{ id: 'p', lbl: 'Probabilidad de éxito (p)', v: 0.3, s: 0.01, mn: 0.001, mx: 1 }],
      sf: function (p) { var pr = Math.max(0.001, _prob(p.p, 0.3)); return 'p=' + pr + ', μ≈' + (1 / pr).toFixed(1); },
      sample: function (p, r) { return _geometric(_prob(p.p, 0.3), r); }
    },
    bernoulli: {
      nombre: 'Bernoulli', nm: 'Bernoulli', familia: 'discreta',
      desc: 'Un ensayo con dos resultados: 1 (éxito) con probabilidad p y 0 (fracaso).',
      params: [{ id: 'p', lbl: 'Probabilidad de éxito (p)', v: 0.5, s: 0.01, mn: 0, mx: 1 }],
      sf: function (p) { return 'p=' + _prob(p.p, 0.5); },
      sample: function (p, r) { return _bernoulli(_prob(p.p, 0.5), r); }
    }
  };

  var ORDEN = [
    'normal', 'uniform', 'lognormal', 'exponential', 't', 'beta',
    'gamma', 'weibull', 'chi2', 'f', 'cauchy',
    'poisson', 'binomial', 'geometric', 'bernoulli'
  ];

  function _curva(id, params) {
    var p = params || {}, pts = [], i, x, N = 64;
    if (id === 'normal') {
      var mu = _num(p.mu, 50), sig = _pos(p.sig, 10);
      for (i = 0; i <= N; i++) {
        x = mu - 4 * sig + (i / N) * 8 * sig;
        pts.push([x, Math.exp(-(x - mu) * (x - mu) / (2 * sig * sig))]);
      }
    } else if (id === 'uniform') {
      pts = [[0, 0], [0.02, 0], [0.02, 1], [0.98, 1], [0.98, 0], [1, 0]];
    } else if (id === 'lognormal') {
      var lmu = _num(p.lmu, 0), lsig = _pos(p.lsig, 1);
      for (i = 1; i <= N; i++) {
        x = (i / N) * 5;
        var lnx = Math.log(x);
        pts.push([x, Math.exp(-(lnx - lmu) * (lnx - lmu) / (2 * lsig * lsig)) / (x * lsig)]);
      }
    } else if (id === 'exponential') {
      var lam = _pos(p.lam, 0.1);
      for (i = 0; i <= N; i++) {
        x = (i / N) * (6 / lam);
        pts.push([x, lam * Math.exp(-lam * x)]);
      }
    } else if (id === 't') {
      var df = Math.max(1, Math.round(_num(p.df, 10)));
      for (i = 0; i <= N; i++) {
        x = (i / N) * 8 - 4;
        pts.push([x, Math.pow(1 + x * x / df, -(df + 1) / 2)]);
      }
    } else if (id === 'beta') {
      var a = _pos(p.al, 2), b = _pos(p.be, 5);
      for (i = 1; i < N; i++) {
        x = i / N;
        pts.push([x, Math.pow(x, a - 1) * Math.pow(1 - x, b - 1)]);
      }
    } else if (id === 'gamma') {
      var ga = _pos(p.al, 2), gs = _pos(p.sc, 1);
      var gmax = Math.max(gs, (ga + 4 * Math.sqrt(ga)) * gs);
      for (i = 1; i <= N; i++) {
        x = gmax * i / N;
        pts.push([x, Math.pow(x, ga - 1) * Math.exp(-x / gs)]);
      }
    } else if (id === 'weibull') {
      var wk = _pos(p.k, 2), ws = _pos(p.sc, 1);
      var wmax = ws * Math.pow(5, 1 / wk);
      for (i = 1; i <= N; i++) {
        x = wmax * i / N;
        pts.push([x, (wk / ws) * Math.pow(x / ws, wk - 1) * Math.exp(-Math.pow(x / ws, wk))]);
      }
    } else if (id === 'chi2') {
      var cdf = Math.max(1, Math.round(_num(p.df, 5)));
      var cmax = cdf + 5 * Math.sqrt(2 * cdf);
      for (i = 1; i <= N; i++) {
        x = cmax * i / N;
        pts.push([x, Math.pow(x, cdf / 2 - 1) * Math.exp(-x / 2)]);
      }
    } else if (id === 'f') {
      var d1 = Math.max(1, Math.round(_num(p.df1, 5)));
      var d2 = Math.max(1, Math.round(_num(p.df2, 10)));
      var fmax = Math.max(5, 4 * d2 / Math.max(1, d2 - 2));
      for (i = 1; i <= N; i++) {
        x = fmax * i / N;
        pts.push([x, Math.pow(x, d1 / 2 - 1) * Math.pow(1 + d1 * x / d2, -(d1 + d2) / 2)]);
      }
    } else if (id === 'cauchy') {
      var cloc = _num(p.loc, 0), csc = _pos(p.sc, 1);
      for (i = 0; i <= N; i++) {
        x = cloc - 6 * csc + (i / N) * 12 * csc;
        pts.push([x, 1 / (1 + Math.pow((x - cloc) / csc, 2))]);
      }
    } else if (id === 'poisson') {
      var plam = Math.max(1e-6, _num(p.lam, 4));
      var pkmax = Math.min(80, Math.max(8, Math.ceil(plam + 4 * Math.sqrt(plam) + 2)));
      for (var kk = 0; kk <= pkmax; kk++) pts.push([kk, _pmfPoisson(kk, plam)]);
    } else if (id === 'binomial') {
      var bn = Math.max(1, Math.round(_num(p.n, 10)));
      var bp = _prob(p.p, 0.5);
      if (bp <= 0) {
        pts = [[0, 1], [Math.min(bn, 1), 0]];
      } else if (bp >= 1) {
        pts = [[Math.max(0, bn - 1), 0], [bn, 1]];
      } else if (bn <= 50) {
        for (var bk = 0; bk <= bn; bk++) pts.push([bk, _pmfBinomial(bk, bn, bp)]);
      } else {
        var bmean = bn * bp, bsd = Math.sqrt(bn * bp * (1 - bp));
        var blo = Math.max(0, Math.floor(bmean - 4 * bsd));
        var bhi = Math.min(bn, Math.ceil(bmean + 4 * bsd));
        var bstep = Math.max(1, Math.ceil((bhi - blo) / 60));
        for (var kb = blo; kb <= bhi; kb += bstep) pts.push([kb, _pmfBinomial(kb, bn, bp)]);
      }
    } else if (id === 'geometric') {
      var gp = _prob(p.p, 0.3);
      if (gp >= 1) {
        pts = [[1, 1], [2, 0]];
      } else {
        var gpSafe = Math.max(1e-6, gp);
        var gkmax = Math.min(60, Math.max(5, Math.ceil(Math.log(0.001) / Math.log(1 - gpSafe))));
        for (var gk = 1; gk <= gkmax; gk++) pts.push([gk, gpSafe * Math.pow(1 - gpSafe, gk - 1)]);
      }
    } else if (id === 'bernoulli') {
      var bep = _prob(p.p, 0.5);
      pts = [[0, 1 - bep], [1, bep]];
    }
    return pts;
  }

  function esDiscreta(id) {
    return !!(DIST[id] && DIST[id].familia === 'discreta');
  }

  function muestrear(id, params, rand) {
    var d = DIST[id];
    if (!d) return 0;
    var r = typeof rand === 'function' ? rand : Math.random;
    return d.sample(params || {}, r);
  }

  return {
    catalogo: DIST,
    orden: ORDEN,
    muestrear: muestrear,
    curva: _curva,
    esDiscreta: esDiscreta
  };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = GeneradorDatos;
