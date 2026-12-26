/* ajuste-distribuciones.js - Ajuste por máxima verosimilitud (MLE)
 * y bondad de ajuste para las 15 distribuciones del generador.
 * Módulo puro (sin DOM): parámetros por MLE, log-verosimilitud, AIC/BIC,
 * KS y Anderson-Darling (continuas) o chi-cuadrado (discretas).
 */
var AjusteDistribuciones = (function () {
  'use strict';

  var SQRT2 = Math.sqrt(2);
  var SQRT2PI = Math.sqrt(2 * Math.PI);
  var SQRT5 = Math.sqrt(5);

  function _mean(xs) {
    var s = 0;
    for (var i = 0; i < xs.length; i++) s += xs[i];
    return s / xs.length;
  }

  function _variance(xs, mean) {
    var s = 0;
    for (var i = 0; i < xs.length; i++) s += (xs[i] - mean) * (xs[i] - mean);
    return s / xs.length;
  }

  function _clamp(x, lo, hi) {
    return Math.min(hi, Math.max(lo, x));
  }

  // Lanczos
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

  function _erf(x) {
    var sign = x < 0 ? -1 : 1;
    x = Math.abs(x);
    var t = 1 / (1 + 0.3275911 * x);
    var y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t
      - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
    return sign * y;
  }

  function _normalCDF(z) {
    return 0.5 * (1 + _erf(z / SQRT2));
  }

  // Gamma incompleta inferior regularizada P(a,x)
  function _gammaP(a, x) {
    if (!(x > 0)) return 0;
    if (x < a + 1) {
      var ap = a, sum = 1 / a, del = sum;
      for (var n = 1; n <= 200; n++) {
        ap++;
        del *= x / ap;
        sum += del;
        if (Math.abs(del) < Math.abs(sum) * 1e-12) break;
      }
      return _clamp(sum * Math.exp(-x + a * Math.log(x) - _lgamma(a)), 0, 1);
    }
    var b = x + 1 - a, c = 1e30, d = 1 / b, h = d;
    for (var i = 1; i <= 200; i++) {
      var an = -i * (i - a);
      b += 2;
      d = an * d + b; if (Math.abs(d) < 1e-30) d = 1e-30;
      c = b + an / c; if (Math.abs(c) < 1e-30) c = 1e-30;
      d = 1 / d;
      var dl = d * c;
      h *= dl;
      if (Math.abs(dl - 1) < 1e-12) break;
    }
    return _clamp(1 - Math.exp(-x + a * Math.log(x) - _lgamma(a)) * h, 0, 1);
  }

  function _betacf(a, b, x) {
    var qab = a + b, qap = a + 1, qam = a - 1;
    var c = 1, d = 1 - qab * x / qap;
    if (Math.abs(d) < 1e-30) d = 1e-30;
    d = 1 / d;
    var h = d;
    for (var m = 1; m <= 200; m++) {
      var m2 = 2 * m;
      var aa = m * (b - m) * x / ((qam + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30;
      c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30;
      d = 1 / d;
      h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
      d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30;
      c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30;
      d = 1 / d;
      var dl = d * c;
      h *= dl;
      if (Math.abs(dl - 1) < 1e-12) break;
    }
    return h;
  }

  // Beta incompleta regularizada I_x(a,b)
  function _betaP(a, b, x) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    var bt = Math.exp(_lgamma(a + b) - _lgamma(a) - _lgamma(b)
      + a * Math.log(x) + b * Math.log(1 - x));
    if (x < (a + 1) / (a + b + 2)) return _clamp(bt * _betacf(a, b, x) / a, 0, 1);
    return _clamp(1 - bt * _betacf(b, a, 1 - x) / b, 0, 1);
  }

  function _maximizar(fn, lo, hi, iter) {
    var gr = (SQRT5 - 1) / 2;
    var a = lo, b = hi;
    var c = b - gr * (b - a), d = a + gr * (b - a);
    var fc = fn(c), fd = fn(d);
    for (var i = 0; i < (iter || 90); i++) {
      if (!(fc >= fd)) {
        a = c; c = d; fc = fd;
        d = a + gr * (b - a); fd = fn(d);
      } else {
        b = d; d = c; fd = fc;
        c = b - gr * (b - a); fc = fn(c);
      }
    }
    return fc >= fd ? c : d;
  }

  // Nelder-Mead sin restricciones; los límites se aplican en fn (-Infinity).
  function _nelderMead(fn, x0, opts) {
    opts = opts || {};
    var n = x0.length;
    var maxIter = opts.maxIter || 600;
    function evalp(p) {
      var v = fn(p);
      return isFinite(v) ? v : -1e300;
    }
    var simplex = [x0.slice()];
    for (var i = 0; i < n; i++) {
      var p = x0.slice();
      var delta = Math.abs(p[i]) > 1 ? 0.15 * Math.abs(p[i]) : 0.15;
      p[i] += delta;
      simplex.push(p);
    }
    var vals = simplex.map(evalp);
    for (var it = 0; it < maxIter; it++) {
      var idx = [];
      for (var ii = 0; ii <= n; ii++) idx.push(ii);
      idx.sort(function (a, b) { return vals[b] - vals[a]; });
      simplex = idx.map(function (k) { return simplex[k]; });
      vals = idx.map(function (k) { return vals[k]; });
      if (Math.abs(vals[0] - vals[n]) < 1e-9 * (1 + Math.abs(vals[0]))) break;
      var centroid = new Array(n).fill(0);
      for (var j = 0; j < n; j++) {
        for (var k2 = 0; k2 < n; k2++) centroid[k2] += simplex[j][k2] / n;
      }
      var worst = simplex[n];
      var refl = centroid.map(function (c, k) { return c + (c - worst[k]); });
      var fr = evalp(refl);
      if (fr > vals[0]) {
        var expa = centroid.map(function (c, k) { return c + 2 * (refl[k] - c); });
        var fe = evalp(expa);
        if (fe > fr) { simplex[n] = expa; vals[n] = fe; }
        else { simplex[n] = refl; vals[n] = fr; }
        continue;
      }
      if (fr > vals[n - 1]) { simplex[n] = refl; vals[n] = fr; continue; }
      var contr = centroid.map(function (c, k) { return c + 0.5 * (worst[k] - c); });
      var fco = evalp(contr);
      if (fco > vals[n]) { simplex[n] = contr; vals[n] = fco; continue; }
      for (var m = 1; m <= n; m++) {
        simplex[m] = simplex[m].map(function (v, k) { return simplex[0][k] + 0.5 * (v - simplex[0][k]); });
        vals[m] = evalp(simplex[m]);
      }
    }
    var best = 0;
    for (var bi = 1; bi <= n; bi++) if (vals[bi] > vals[best]) best = bi;
    return { punto: simplex[best], valor: vals[best] };
  }

  function _logLikNormal(xs, p) {
    var n = xs.length, s = 0;
    for (var i = 0; i < n; i++) {
      var z = (xs[i] - p.mu) / p.sd;
      s += -0.5 * Math.log(2 * Math.PI) - Math.log(p.sd) - 0.5 * z * z;
    }
    return s;
  }
  function _logLikUniform(xs, p) {
    if (!(p.b > p.a)) return -Infinity;
    for (var i = 0; i < xs.length; i++) if (xs[i] < p.a || xs[i] > p.b) return -Infinity;
    return -xs.length * Math.log(p.b - p.a);
  }
  function _logLikLognormal(xs, p) {
    var s = 0;
    for (var i = 0; i < xs.length; i++) {
      if (!(xs[i] > 0)) return -Infinity;
      var lx = Math.log(xs[i]);
      var z = (lx - p.mu) / p.sd;
      s += -Math.log(xs[i]) - Math.log(p.sd) - 0.5 * Math.log(2 * Math.PI) - 0.5 * z * z;
    }
    return s;
  }
  function _logLikExponential(xs, p) {
    if (!(p.lam > 0)) return -Infinity;
    var s = 0;
    for (var i = 0; i < xs.length; i++) {
      if (xs[i] < 0) return -Infinity;
      s += Math.log(p.lam) - p.lam * xs[i];
    }
    return s;
  }
  function _logLikT(xs, p) {
    if (!(p.df > 0) || !(p.scale > 0)) return -Infinity;
    var half = (p.df + 1) / 2;
    var c = _lgamma(half) - _lgamma(p.df / 2) - 0.5 * Math.log(p.df * Math.PI) - Math.log(p.scale);
    var s = 0;
    for (var i = 0; i < xs.length; i++) {
      var z = (xs[i] - p.loc) / p.scale;
      s += c - half * Math.log(1 + z * z / p.df);
    }
    return s;
  }
  function _logLikBeta(xs, p) {
    if (!(p.a > 0) || !(p.b > 0)) return -Infinity;
    var c = _lgamma(p.a + p.b) - _lgamma(p.a) - _lgamma(p.b);
    var s = 0;
    for (var i = 0; i < xs.length; i++) {
      if (!(xs[i] > 0 && xs[i] < 1)) return -Infinity;
      s += c + (p.a - 1) * Math.log(xs[i]) + (p.b - 1) * Math.log(1 - xs[i]);
    }
    return s;
  }
  function _logLikGamma(xs, p) {
    if (!(p.al > 0) || !(p.sc > 0)) return -Infinity;
    var k = -p.al * Math.log(p.sc) - _lgamma(p.al);
    var s = 0;
    for (var i = 0; i < xs.length; i++) {
      if (!(xs[i] > 0)) return -Infinity;
      s += k + (p.al - 1) * Math.log(xs[i]) - xs[i] / p.sc;
    }
    return s;
  }
  function _logLikWeibull(xs, p) {
    if (!(p.k > 0) || !(p.lam > 0)) return -Infinity;
    var s = 0, lg = Math.log(p.k) - p.k * Math.log(p.lam);
    for (var i = 0; i < xs.length; i++) {
      if (!(xs[i] > 0)) return -Infinity;
      var r = xs[i] / p.lam;
      if (r > 1e150) return -Infinity;
      s += lg + (p.k - 1) * Math.log(xs[i]) - Math.pow(r, p.k);
    }
    return s;
  }
  function _logLikChi2(xs, p) {
    if (!(p.df > 0)) return -Infinity;
    var c = -(p.df / 2) * Math.log(2) - _lgamma(p.df / 2);
    var s = 0;
    for (var i = 0; i < xs.length; i++) {
      if (!(xs[i] > 0)) return -Infinity;
      s += c + (p.df / 2 - 1) * Math.log(xs[i]) - xs[i] / 2;
    }
    return s;
  }
  function _logLikF(xs, p) {
    if (!(p.d1 > 0) || !(p.d2 > 0)) return -Infinity;
    var c = _lgamma((p.d1 + p.d2) / 2) - _lgamma(p.d1 / 2) - _lgamma(p.d2 / 2)
      + (p.d1 / 2) * Math.log(p.d1 / p.d2);
    var s = 0;
    for (var i = 0; i < xs.length; i++) {
      if (!(xs[i] > 0)) return -Infinity;
      s += c + (p.d1 / 2 - 1) * Math.log(xs[i])
        - ((p.d1 + p.d2) / 2) * Math.log(1 + p.d1 * xs[i] / p.d2);
    }
    return s;
  }
  function _logLikCauchy(xs, p) {
    if (!(p.scale > 0)) return -Infinity;
    var c = -Math.log(Math.PI * p.scale);
    var s = 0;
    for (var i = 0; i < xs.length; i++) {
      var z = (xs[i] - p.loc) / p.scale;
      s += c - Math.log(1 + z * z);
    }
    return s;
  }
  function _logLikPoisson(xs, p) {
    if (!(p.lam > 0)) return -Infinity;
    var s = 0;
    for (var i = 0; i < xs.length; i++) {
      if (!(xs[i] >= 0)) return -Infinity;
      s += -p.lam + xs[i] * Math.log(p.lam) - _lgamma(xs[i] + 1);
    }
    return s;
  }
  function _logLikBinomial(xs, p) {
    if (!(p.n >= 1) || !(p.p > 0) || !(p.p < 1)) return -Infinity;
    if (!Number.isInteger(p.n)) return -Infinity;
    var s = 0;
    for (var i = 0; i < xs.length; i++) {
      if (!Number.isInteger(xs[i]) || xs[i] < 0 || xs[i] > p.n) return -Infinity;
      s += _lgamma(p.n + 1) - _lgamma(xs[i] + 1) - _lgamma(p.n - xs[i] + 1)
        + xs[i] * Math.log(p.p) + (p.n - xs[i]) * Math.log(1 - p.p);
    }
    return s;
  }
  function _logLikGeometric(xs, p) {
    if (!(p.p > 0) || !(p.p < 1)) return -Infinity;
    var s = 0;
    for (var i = 0; i < xs.length; i++) {
      if (!Number.isInteger(xs[i]) || xs[i] < 1) return -Infinity;
      s += Math.log(p.p) + (xs[i] - 1) * Math.log(1 - p.p);
    }
    return s;
  }
  function _logLikBernoulli(xs, p) {
    if (!(p.p > 0) || !(p.p < 1)) return -Infinity;
    var s = 0;
    for (var i = 0; i < xs.length; i++) {
      if (xs[i] !== 0 && xs[i] !== 1) return -Infinity;
      s += xs[i] ? Math.log(p.p) : Math.log(1 - p.p);
    }
    return s;
  }

  function _cdfNormal(x, p) { return _normalCDF((x - p.mu) / p.sd); }
  function _cdfUniform(x, p) { return _clamp((x - p.a) / (p.b - p.a), 0, 1); }
  function _cdfLognormal(x, p) { return x > 0 ? _normalCDF((Math.log(x) - p.mu) / p.sd) : 0; }
  function _cdfExponential(x, p) { return x <= 0 ? 0 : 1 - Math.exp(-p.lam * x); }
  function _cdfT(x, p) {
    var q = p.df / (p.df + ((x - p.loc) / p.scale) * ((x - p.loc) / p.scale));
    var ib = _betaP(p.df / 2, 0.5, q);
    return x < p.loc ? 0.5 * ib : 1 - 0.5 * ib;
  }
  function _cdfBeta(x, p) { return _betaP(p.a, p.b, x); }
  function _cdfGamma(x, p) { return x <= 0 ? 0 : _gammaP(p.al, x / p.sc); }
  function _cdfWeibull(x, p) { return x <= 0 ? 0 : 1 - Math.exp(-Math.pow(x / p.lam, p.k)); }
  function _cdfChi2(x, p) { return x <= 0 ? 0 : _gammaP(p.df / 2, x / 2); }
  function _cdfF(x, p) {
    if (x <= 0) return 0;
    return _betaP(p.d1 / 2, p.d2 / 2, p.d1 * x / (p.d1 * x + p.d2));
  }
  function _cdfCauchy(x, p) { return 0.5 + Math.atan((x - p.loc) / p.scale) / Math.PI; }
  function _cdfPoisson(x, p) {
    var k = Math.floor(x);
    if (k < 0) return 0;
    return _clamp(1 - _gammaP(k + 1, p.lam), 0, 1);
  }
  function _cdfBinomial(x, p) {
    var k = Math.floor(x);
    if (k < 0) return 0;
    if (k >= p.n) return 1;
    return _clamp(_betaP(p.n - k, k + 1, 1 - p.p), 0, 1);
  }
  function _cdfGeometric(x, p) {
    var k = Math.floor(x);
    if (k < 1) return 0;
    return _clamp(1 - Math.pow(1 - p.p, k), 0, 1);
  }
  function _cdfBernoulli(x, p) {
    var k = Math.floor(x);
    if (k < 0) return 0;
    return k < 1 ? 1 - p.p : 1;
  }

  function _pmfPoissonFn(k, p) {
    if (k < 0) return 0;
    return Math.exp(-p.lam + k * Math.log(p.lam) - _lgamma(k + 1));
  }
  function _pmfBinomialFn(k, p) {
    if (k < 0 || k > p.n) return 0;
    if (p.p <= 0) return k === 0 ? 1 : 0;
    if (p.p >= 1) return k === p.n ? 1 : 0;
    return Math.exp(_lgamma(p.n + 1) - _lgamma(k + 1) - _lgamma(p.n - k + 1)
      + k * Math.log(p.p) + (p.n - k) * Math.log(1 - p.p));
  }
  function _pmfGeometricFn(k, p) {
    if (k < 1) return 0;
    return p.p * Math.pow(1 - p.p, k - 1);
  }
  function _pmfBernoulliFn(k, p) {
    if (k === 0) return 1 - p.p;
    if (k === 1) return p.p;
    return 0;
  }

  function _ks(y, cdf) {
    var n = y.length, d = 0;
    for (var i = 0; i < n; i++) {
      var f = _clamp(cdf(y[i]), 0, 1);
      var d1 = (i + 1) / n - f;
      var d2 = f - i / n;
      if (d1 > d) d = d1;
      if (d2 > d) d = d2;
    }
    return d;
  }

  function _ksP(D, n) {
    var lambda = (Math.sqrt(n) + 0.12 + 0.11 / Math.sqrt(n)) * D;
    var sum = 0;
    for (var k = 1; k <= 100; k++) {
      var term = Math.exp(-2 * k * k * lambda * lambda);
      sum += (k % 2 ? 1 : -1) * term;
      if (term < 1e-12) break;
    }
    return _clamp(2 * sum, 0, 1);
  }

  function _ad(y, cdf) {
    var n = y.length, sum = 0;
    for (var i = 0; i < n; i++) {
      var fi = _clamp(cdf(y[i]), 1e-12, 1 - 1e-12);
      var fj = _clamp(cdf(y[n - 1 - i]), 1e-12, 1 - 1e-12);
      sum += (2 * (i + 1) - 1) * (Math.log(fi) + Math.log(1 - fj));
    }
    return Math.max(0, -n - sum / n);
  }

  function _adP(A2) {
    var x = A2;
    if (x < 0.2) return 1 - Math.exp(-13.436 + 101.14 * x - 223.73 * x * x);
    if (x < 0.34) return 1 - Math.exp(-8.318 + 42.796 * x - 59.938 * x * x);
    if (x < 0.6) return Math.exp(0.9177 - 4.279 * x - 1.38 * x * x);
    if (x < 1) return Math.exp(1.2937 - 5.709 * x + 0.0186 * x * x);
    return Math.exp(0.8809 - 4.901 * x);
  }

  function _chi2P(x, df) {
    if (df <= 0) return 1;
    return _clamp(1 - _gammaP(df / 2, x / 2), 0, 1);
  }

  function _estimar(nombre, xs) {
    var n = xs.length;
    var mean = _mean(xs);
    var variance = _variance(xs, mean);
    var sd = Math.sqrt(variance);
    if (nombre === 'normal') {
      if (!(sd > 0)) return { error: 'Los datos tienen varianza cero; no se puede ajustar Normal.' };
      return { params: { mu: mean, sd: sd }, k: 2 };
    }
    if (nombre === 'uniform') {
      var min = Math.min.apply(null, xs), max = Math.max.apply(null, xs);
      if (!(max > min)) return { error: 'Los datos tienen rango cero; no se puede ajustar Uniforme.' };
      return { params: { a: min, b: max }, k: 2 };
    }
    if (nombre === 'lognormal') {
      if (xs.some(function (x) { return !(x > 0); })) return { error: 'Log-normal requiere todos los valores > 0.' };
      var lxs = xs.map(Math.log);
      var lm = _mean(lxs), lv = _variance(lxs, lm);
      if (!(lv > 0)) return { error: 'Los valores logarítmicos tienen varianza cero.' };
      return { params: { mu: lm, sd: Math.sqrt(lv) }, k: 2 };
    }
    if (nombre === 'exponential') {
      if (xs.some(function (x) { return x < 0; }) || !(mean > 0)) return { error: 'Exponencial requiere valores ≥ 0 y media > 0.' };
      return { params: { lam: 1 / mean }, k: 1 };
    }
    if (nombre === 'gamma') {
      if (xs.some(function (x) { return !(x > 0); })) return { error: 'Gamma requiere todos los valores > 0.' };
      var sx = 0; for (var i = 0; i < n; i++) sx += Math.log(xs[i]);
      var meanLog = sx / n;
      var gAlpha = _maximizar(function (logA) {
        var a = Math.exp(logA);
        if (!(a > 1e-6) || a > 1e5) return -Infinity;
        var ll = (a - 1) * sx + n * a * Math.log(a / mean) - n * a - n * _lgamma(a);
        return isFinite(ll) ? ll : -Infinity;
      }, Math.log(1e-3), Math.log(1e3));
      var alpha = Math.exp(gAlpha);
      return { params: { al: alpha, sc: mean / alpha }, k: 2 };
    }
    if (nombre === 'weibull') {
      if (xs.some(function (x) { return !(x > 0); })) return { error: 'Weibull requiere todos los valores > 0.' };
      var maxX = Math.max.apply(null, xs);
      var sxw = 0; for (var j = 0; j < n; j++) sxw += Math.log(xs[j]);
      var logK = _maximizar(function (lk) {
        var k = Math.exp(lk);
        if (!(k > 1e-4) || k > 1e3) return -Infinity;
        var p = 0;
        for (var q = 0; q < n; q++) {
          var r = xs[q] / maxX;
          p += Math.pow(r, k);
        }
        if (!(p > 0) || !isFinite(p)) return -Infinity;
        var lam = maxX * Math.pow(p / n, 1 / k);
        var ll = n * Math.log(k) - n * k * Math.log(lam) + (k - 1) * sxw - n;
        return isFinite(ll) ? ll : -Infinity;
      }, Math.log(0.05), Math.log(100));
      var wk = Math.exp(logK);
      var sumPow = 0;
      for (var q2 = 0; q2 < n; q2++) sumPow += Math.pow(xs[q2] / maxX, wk);
      var wlam = maxX * Math.pow(sumPow / n, 1 / wk);
      return { params: { k: wk, lam: wlam }, k: 2 };
    }
    if (nombre === 'chi2') {
      if (xs.some(function (x) { return !(x > 0); })) return { error: 'Chi-cuadrado requiere todos los valores > 0.' };
      var sxc = 0; for (var c = 0; c < n; c++) sxc += Math.log(xs[c]);
      var nu = Math.exp(_maximizar(function (logNu) {
        var v = Math.exp(logNu);
        if (!(v > 1e-4) || v > 1e5) return -Infinity;
        var ll = (v / 2 - 1) * sxc - n * (v / 2) * Math.log(2) - n * _lgamma(v / 2);
        return isFinite(ll) ? ll : -Infinity;
      }, Math.log(0.1), Math.log(1000)));
      return { params: { df: nu }, k: 1 };
    }
    if (nombre === 'f') {
      if (xs.some(function (x) { return !(x > 0); })) return { error: 'F de Fisher requiere todos los valores > 0.' };
      var resF = _nelderMead(function (z) {
        var d1 = Math.exp(z[0]), d2 = Math.exp(z[1]);
        if (!(d1 > 0.05 && d1 < 5000 && d2 > 0.05 && d2 < 5000)) return -Infinity;
        return _logLikF(xs, { d1: d1, d2: d2 });
      }, [Math.log(5), Math.log(10)], { maxIter: 450 });
      var fd1 = Math.exp(resF.punto[0]), fd2 = Math.exp(resF.punto[1]);
      return { params: { d1: fd1, d2: fd2 }, k: 2 };
    }
    if (nombre === 't') {
      var sortedT = xs.slice().sort(function (a, b) { return a - b; });
      var medT = sortedT[Math.floor(n / 2)];
      var q1 = sortedT[Math.floor(n * 0.25)], q3 = sortedT[Math.floor(n * 0.75)];
      var scT = Math.max((q3 - q1) / 1.349, sd || 1e-3);
      var resT = _nelderMead(function (z) {
        var loc = z[0], sc = Math.exp(z[1]), df = Math.exp(z[2]);
        if (!(sc > 1e-6 && sc < 1e8) || !(df > 0.2 && df < 500)) return -Infinity;
        return _logLikT(xs, { loc: loc, scale: sc, df: df });
      }, [medT, Math.log(scT), Math.log(6)], { maxIter: 650 });
      return { params: { loc: resT.punto[0], scale: Math.exp(resT.punto[1]), df: Math.exp(resT.punto[2]) }, k: 3 };
    }
    if (nombre === 'beta') {
      if (xs.some(function (x) { return !(x > 0 && x < 1); })) return { error: 'Beta requiere valores estrictamente entre 0 y 1.' };
      var mo = Math.max(1e-3, Math.min(1 - 1e-3, mean));
      var vv = Math.max(variance, 1e-6);
      var common = mo * (1 - mo) / vv - 1;
      var a0 = common > 0 ? mo * common : 2;
      var b0 = common > 0 ? (1 - mo) * common : 2;
      var resB = _nelderMead(function (z) {
        var a = Math.exp(z[0]), b = Math.exp(z[1]);
        if (!(a > 1e-4 && a < 1e5 && b > 1e-4 && b < 1e5)) return -Infinity;
        return _logLikBeta(xs, { a: a, b: b });
      }, [Math.log(Math.max(1e-3, a0)), Math.log(Math.max(1e-3, b0))], { maxIter: 600 });
      return { params: { a: Math.exp(resB.punto[0]), b: Math.exp(resB.punto[1]) }, k: 2 };
    }
    if (nombre === 'cauchy') {
      var sortedC = xs.slice().sort(function (a, b) { return a - b; });
      var medC = sortedC[Math.floor(n / 2)];
      var mad = 0;
      for (var i2 = 0; i2 < n; i2++) mad += Math.abs(xs[i2] - medC);
      mad = Math.max(1e-3, mad / n);
      var resC = _nelderMead(function (z) {
        var loc = z[0], sc = Math.exp(z[1]);
        if (!(sc > 1e-6 && sc < 1e8)) return -Infinity;
        return _logLikCauchy(xs, { loc: loc, scale: sc });
      }, [medC, Math.log(mad)], { maxIter: 450 });
      return { params: { loc: resC.punto[0], scale: Math.exp(resC.punto[1]) }, k: 2 };
    }
    if (nombre === 'poisson') {
      if (xs.some(function (x) { return !Number.isInteger(x) || x < 0; })) return { error: 'Poisson requiere enteros ≥ 0.' };
      if (!(mean > 0)) return { error: 'Poisson requiere media > 0.' };
      return { params: { lam: mean }, k: 1 };
    }
    if (nombre === 'binomial') {
      if (xs.some(function (x) { return !Number.isInteger(x) || x < 0; })) return { error: 'Binomial requiere enteros ≥ 0.' };
      var maxObs = Math.max.apply(null, xs);
      if (maxObs === 0) return { params: { n: 1, p: 0 }, k: 2 };
      var sumX = 0; for (var ib = 0; ib < n; ib++) sumX += xs[ib];
      var best = { n: Math.max(1, maxObs), p: sumX / (n * Math.max(1, maxObs)), ll: -Infinity };
      var upper = Math.min(5000, Math.max(maxObs + 50, Math.ceil(maxObs * 3 + 10), Math.ceil(4 * mean + 10)));
      for (var nn = Math.max(1, maxObs); nn <= upper; nn++) {
        var pp = sumX / (n * nn);
        if (!(pp > 0 && pp < 1)) {
          if (pp === 1 && xs.every(function (x) { return x === nn; })) {
            var llOne = 0;
            if (llOne > best.ll) best = { n: nn, p: 1, ll: llOne };
          }
          continue;
        }
        var ll = _logLikBinomial(xs, { n: nn, p: pp });
        if (isFinite(ll) && ll > best.ll) best = { n: nn, p: pp, ll: ll };
      }
      return { params: { n: best.n, p: best.p }, k: 2 };
    }
    if (nombre === 'geometric') {
      if (xs.some(function (x) { return !Number.isInteger(x) || x < 1; })) return { error: 'Geométrica requiere enteros ≥ 1.' };
      if (!(mean > 0)) return { error: 'Geométrica requiere media > 0.' };
      return { params: { p: 1 / mean }, k: 1 };
    }
    if (nombre === 'bernoulli') {
      if (xs.some(function (x) { return x !== 0 && x !== 1; })) return { error: 'Bernoulli requiere valores 0/1.' };
      var p = mean;
      return { params: { p: p <= 0 ? 1e-9 : (p >= 1 ? 1 - 1e-9 : p) }, k: 1 };
    }
    return { error: 'Distribución no soportada: ' + nombre };
  }

  function _chi2GOF(xs, nombre, params, kparams) {
    var n = xs.length;
    var pmfFn = {
      poisson: _pmfPoissonFn, binomial: _pmfBinomialFn,
      geometric: _pmfGeometricFn, bernoulli: _pmfBernoulliFn
    }[nombre];
    var minObs = Math.min.apply(null, xs);
    var maxObs = Math.max.apply(null, xs);
    var lo, hi;
    if (nombre === 'bernoulli') { lo = 0; hi = 1; }
    else if (nombre === 'binomial') { lo = 0; hi = params.n; }
    else if (nombre === 'geometric') {
      lo = 1;
      var q = 1 - params.p;
      hi = q > 0 && q < 1 ? Math.ceil(Math.log(0.0001) / Math.log(q)) : maxObs;
      hi = Math.min(Math.max(hi, maxObs), 5000);
    } else {
      lo = 0;
      hi = Math.ceil(params.lam + 6 * Math.sqrt(params.lam) + 10);
      hi = Math.min(Math.max(hi, maxObs), 5000);
    }
    var bins = [];
    for (var x = lo; x <= hi; x++) {
      var obs = 0;
      for (var i = 0; i < n; i++) if (xs[i] === x) obs++;
      bins.push({ x: x, obs: obs, exp: n * pmfFn(x, params) });
    }
    if (nombre === 'poisson' || nombre === 'geometric' || nombre === 'binomial') {
      var tailP = 1 - (nombre === 'poisson' ? _cdfPoisson(hi, params)
        : nombre === 'binomial' ? _cdfBinomial(hi, params) : _cdfGeometric(hi, params));
      var tailObs = 0;
      for (var t = 0; t < n; t++) if (xs[t] > hi) tailObs++;
      if (tailP > 1e-6 || tailObs > 0) bins.push({ x: hi + 1, obs: tailObs, exp: n * tailP });
    }
    // Agrupar clases con esperado < 5
    var grouped = [];
    for (var b = 0; b < bins.length; b++) {
      if (grouped.length && (grouped[grouped.length - 1].exp < 5 || bins[b].exp < 5)) {
        grouped[grouped.length - 1].obs += bins[b].obs;
        grouped[grouped.length - 1].exp += bins[b].exp;
      } else {
        grouped.push({ obs: bins[b].obs, exp: bins[b].exp });
      }
    }
    if (grouped.length > 1 && grouped[0].exp < 5) {
      grouped[1].obs += grouped[0].obs;
      grouped[1].exp += grouped[0].exp;
      grouped.shift();
    }
    if (grouped.length < 2) return { error: 'Datos insuficientes para bondad chi-cuadrado (se requieren al menos 2 clases con frecuencia esperada ≥ 5).' };
    var chi2 = 0;
    for (var g = 0; g < grouped.length; g++) {
      if (grouped[g].exp > 0) chi2 += Math.pow(grouped[g].obs - grouped[g].exp, 2) / grouped[g].exp;
    }
    var gl = Math.max(1, grouped.length - 1 - kparams);
    var p = _chi2P(chi2, gl);
    return { chi2: chi2, gl: gl, p: p };
  }

  function _pdf(nombre, x, p) {
    if (nombre === 'normal') {
      var z = (x - p.mu) / p.sd;
      return Math.exp(-0.5 * z * z) / (p.sd * SQRT2PI);
    }
    if (nombre === 'uniform') return x >= p.a && x <= p.b ? 1 / (p.b - p.a) : 0;
    if (nombre === 'lognormal') {
      if (!(x > 0)) return 0;
      var zl = (Math.log(x) - p.mu) / p.sd;
      return Math.exp(-0.5 * zl * zl) / (x * p.sd * SQRT2PI);
    }
    if (nombre === 'exponential') return x >= 0 ? p.lam * Math.exp(-p.lam * x) : 0;
    if (nombre === 't') {
      var zt = (x - p.loc) / p.scale;
      var cn = Math.exp(_lgamma((p.df + 1) / 2) - _lgamma(p.df / 2)) / (Math.sqrt(p.df * Math.PI) * p.scale);
      return cn * Math.pow(1 + zt * zt / p.df, -(p.df + 1) / 2);
    }
    if (nombre === 'beta') {
      if (!(x > 0 && x < 1)) return 0;
      return Math.exp(_lgamma(p.a + p.b) - _lgamma(p.a) - _lgamma(p.b)
        + (p.a - 1) * Math.log(x) + (p.b - 1) * Math.log(1 - x));
    }
    if (nombre === 'gamma') {
      if (!(x > 0)) return 0;
      return Math.exp((p.al - 1) * Math.log(x) - x / p.sc - p.al * Math.log(p.sc) - _lgamma(p.al));
    }
    if (nombre === 'weibull') {
      if (!(x > 0)) return 0;
      var r = x / p.lam;
      if (r > 1e150) return 0;
      return (p.k / p.lam) * Math.pow(r, p.k - 1) * Math.exp(-Math.pow(r, p.k));
    }
    if (nombre === 'chi2') {
      if (!(x > 0)) return 0;
      return Math.exp((p.df / 2 - 1) * Math.log(x) - x / 2 - (p.df / 2) * Math.log(2) - _lgamma(p.df / 2));
    }
    if (nombre === 'f') {
      if (!(x > 0)) return 0;
      return Math.exp(_lgamma((p.d1 + p.d2) / 2) - _lgamma(p.d1 / 2) - _lgamma(p.d2 / 2)
        + (p.d1 / 2) * Math.log(p.d1 / p.d2) + (p.d1 / 2 - 1) * Math.log(x)
        - ((p.d1 + p.d2) / 2) * Math.log(1 + p.d1 * x / p.d2));
    }
    if (nombre === 'cauchy') {
      var zc = (x - p.loc) / p.scale;
      return 1 / (Math.PI * p.scale * (1 + zc * zc));
    }
    return 0;
  }

  function _pmf(nombre, k, p) {
    if (nombre === 'poisson') return _pmfPoissonFn(k, p);
    if (nombre === 'binomial') return _pmfBinomialFn(k, p);
    if (nombre === 'geometric') return _pmfGeometricFn(k, p);
    if (nombre === 'bernoulli') return _pmfBernoulliFn(k, p);
    return 0;
  }

  function _escHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function _fmtEje(v) {
    if (!isFinite(v)) return '';
    if (v === 0) return '0';
    var av = Math.abs(v);
    if (av >= 10000 || av < 0.001) return v.toExponential(1);
    return String(parseFloat(v.toFixed(av < 1 ? 3 : 2)));
  }

  function _svgAjuste(xs, nombre, params, info) {
    var W = 560, H = 260, L = 52, R = 16, T = 30, B = 36;
    var pw = W - L - R, ph = H - T - B;
    var discreta = info.familia === 'discreta';
    var colorBar = '#60a5fa', colorCurve = '#7c3aed', colorGrid = '#cbd5e1', colorText = '#64748b';
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" class="ar-chart-svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="Ajuste ' + _escHtml(info.etiqueta) + '" style="display:block;width:100%;max-width:560px;height:auto;font-family:system-ui,-apple-system,Segoe UI,sans-serif">';
    svg += '<title>Ajuste ' + _escHtml(info.etiqueta) + ' (MLE) — histograma y ' + (discreta ? 'PMF' : 'PDF') + ' ajustada</title>';
    svg += '<rect x="0" y="0" width="' + W + '" height="' + H + '" rx="8" fill="var(--bg-primary,#ffffff)" opacity="0.85"/>';
    function txt(x, y, s, anchor, size, fill) {
      return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" text-anchor="' + (anchor || 'middle') + '" font-size="' + (size || 10) + '" fill="' + (fill || colorText) + '">' + _escHtml(s) + '</text>';
    }
    function yAxis(ymax) {
      var out = '';
      for (var i = 0; i <= 4; i++) {
        var val = ymax * i / 4;
        var y = T + ph - (i / 4) * ph;
        out += '<line x1="' + L + '" y1="' + y.toFixed(1) + '" x2="' + (L + pw) + '" y2="' + y.toFixed(1) + '" stroke="' + colorGrid + '" stroke-width="0.6" opacity="0.65"/>';
        out += txt(L - 7, y + 3.5, _fmtEje(val), 'end', 9.5);
      }
      return out;
    }
    svg += '<line x1="' + L + '" y1="' + T + '" x2="' + L + '" y2="' + (T + ph) + '" stroke="' + colorGrid + '" stroke-width="1"/>';
    svg += '<line x1="' + L + '" y1="' + (T + ph) + '" x2="' + (L + pw) + '" y2="' + (T + ph) + '" stroke="' + colorGrid + '" stroke-width="1"/>';

    if (!discreta) {
      var min = Math.min.apply(null, xs), max = Math.max.apply(null, xs);
      if (!(max > min)) { max = min + 1; }
      var nb = Math.min(30, Math.max(8, Math.ceil(Math.log2(xs.length) + 1)));
      if (xs.length < 12) nb = Math.max(5, xs.length);
      var bw = (max - min) / nb;
      var counts = new Array(nb).fill(0);
      for (var i = 0; i < xs.length; i++) {
        var bi = Math.min(nb - 1, Math.floor((xs[i] - min) / bw));
        if (bi < 0) bi = 0;
        counts[bi]++;
      }
      var dens = counts.map(function (c) { return c / (xs.length * bw); });
      var curve = [];
      var N = 140;
      for (var c = 0; c <= N; c++) {
        var xv = min + (max - min) * c / N;
        var yv = _pdf(nombre, xv, params);
        if (!isFinite(yv) || yv < 0) yv = 0;
        curve.push([xv, yv]);
      }
      var ys = curve.map(function (pt) { return pt[1]; }).filter(isFinite).sort(function (a, b) { return a - b; });
      var p99 = ys.length ? ys[Math.min(ys.length - 1, Math.floor(ys.length * 0.99))] : 0;
      var ymax = Math.max.apply(null, dens.concat([p99]).filter(isFinite));
      if (!(ymax > 0)) ymax = 1;
      ymax *= 1.08;
      svg += yAxis(ymax);
      var X = function (v) { return L + ((v - min) / (max - min)) * pw; };
      var Y = function (v) { return T + ph - (Math.min(v, ymax) / ymax) * ph; };
      for (var b = 0; b < nb; b++) {
        if (!counts[b]) continue;
        var x0 = X(min + b * bw);
        var x1 = X(min + (b + 1) * bw);
        var yTop = Y(dens[b]);
        svg += '<rect x="' + (x0 + 0.4).toFixed(1) + '" y="' + yTop.toFixed(1) + '" width="' + Math.max(1, x1 - x0 - 0.8).toFixed(1) + '" height="' + Math.max(0, T + ph - yTop).toFixed(1) + '" fill="' + colorBar + '" opacity="0.62" rx="1"/>';
      }
      var path = '';
      for (var q = 0; q < curve.length; q++) {
        path += (q === 0 ? 'M' : ' L') + X(curve[q][0]).toFixed(1) + ',' + Y(curve[q][1]).toFixed(1);
      }
      svg += '<path d="' + path + '" fill="none" stroke="' + colorCurve + '" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>';
      for (var t = 0; t <= 4; t++) {
        var xv2 = min + (max - min) * t / 4;
        svg += txt(X(xv2), H - 13, _fmtEje(xv2), 'middle', 9.5);
      }
      svg += '<rect x="' + L + '" y="10" width="10" height="8" fill="' + colorBar + '" opacity="0.7"/>' + txt(L + 15, 17.5, 'Histograma', 'start', 10);
      svg += '<line x1="' + (L + 95) + '" y1="14" x2="' + (L + 111) + '" y2="14" stroke="' + colorCurve + '" stroke-width="2.2"/>' + txt(L + 116, 17.5, 'PDF ' + info.etiqueta + ' (MLE)', 'start', 10);
    } else {
      var minS = Math.min.apply(null, xs), maxS = Math.max.apply(null, xs);
      var support = [];
      if (maxS - minS <= 60) {
        for (var s = minS; s <= maxS; s++) support.push(s);
      } else {
        var uniq = Array.from(new Set(xs)).sort(function (a, b) { return a - b; });
        support = uniq.slice(0, 60);
      }
      if (!support.length) support = [0];
      var obs = support.map(function (v) {
        var ct = 0;
        for (var j = 0; j < xs.length; j++) if (xs[j] === v) ct++;
        return ct / xs.length;
      });
      var exp = support.map(function (v) { var pr = _pmf(nombre, v, params); return isFinite(pr) && pr > 0 ? pr : 0; });
      var ymaxD = Math.max.apply(null, obs.concat(exp));
      if (!(ymaxD > 0)) ymaxD = 1;
      ymaxD *= 1.08;
      svg += yAxis(ymaxD);
      var slot = pw / Math.max(1, support.length);
      var bwD = Math.max(3, Math.min(28, slot * 0.58));
      for (var d = 0; d < support.length; d++) {
        var cx = L + (d + 0.5) * slot;
        var yT = T + ph - (obs[d] / ymaxD) * ph;
        svg += '<rect x="' + (cx - bwD / 2).toFixed(1) + '" y="' + yT.toFixed(1) + '" width="' + bwD.toFixed(1) + '" height="' + Math.max(0, T + ph - yT).toFixed(1) + '" fill="' + colorBar + '" opacity="0.62" rx="1"/>';
      }
      var pts = [];
      for (var e = 0; e < support.length; e++) {
        var cxe = L + (e + 0.5) * slot;
        var ye = T + ph - (exp[e] / ymaxD) * ph;
        pts.push(cxe.toFixed(1) + ',' + ye.toFixed(1));
        svg += '<circle cx="' + cxe.toFixed(1) + '" cy="' + ye.toFixed(1) + '" r="2" fill="' + colorCurve + '"/>';
      }
      if (pts.length > 1) svg += '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + colorCurve + '" stroke-width="2" stroke-linejoin="round"/>';
      var step = Math.max(1, Math.ceil(support.length / 6));
      for (var kx = 0; kx < support.length; kx += step) {
        svg += txt(L + (kx + 0.5) * slot, H - 13, String(support[kx]), 'middle', 9.5);
      }
      if ((support.length - 1) % step !== 0 && support.length > 1) {
        var lastX = L + (support.length - 0.5) * slot;
        svg += txt(Math.min(lastX, L + pw), H - 13, String(support[support.length - 1]), 'middle', 9.5);
      }
      svg += '<rect x="' + L + '" y="10" width="10" height="8" fill="' + colorBar + '" opacity="0.7"/>' + txt(L + 15, 17.5, 'Frecuencia observada', 'start', 10);
      svg += '<line x1="' + (L + 130) + '" y1="14" x2="' + (L + 146) + '" y2="14" stroke="' + colorCurve + '" stroke-width="2"/>' + txt(L + 151, 17.5, 'PMF ' + info.etiqueta + ' (MLE)', 'start', 10);
    }
    svg += '</svg>';
    return svg;
  }

  function _fmtParams(nombre, p) {
    var defs = {
      normal: [['μ', p.mu], ['σ', p.sd]],
      uniform: [['a (mín)', p.a], ['b (máx)', p.b]],
      lognormal: [['μ_log', p.mu], ['σ_log', p.sd]],
      exponential: [['λ', p.lam]],
      t: [['ν (df)', p.df], ['μ (loc)', p.loc], ['σ (escala)', p.scale]],
      beta: [['α', p.a], ['β', p.b]],
      gamma: [['α (forma)', p.al], ['θ (escala)', p.sc]],
      weibull: [['k (forma)', p.k], ['λ (escala)', p.lam]],
      chi2: [['ν (df)', p.df]],
      f: [['df1', p.d1], ['df2', p.d2]],
      cauchy: [['x₀ (loc)', p.loc], ['γ (escala)', p.scale]],
      poisson: [['λ', p.lam]],
      binomial: [['n', p.n], ['p', p.p]],
      geometric: [['p', p.p]],
      bernoulli: [['p', p.p]]
    };
    return (defs[nombre] || []).map(function (d) {
      return { parametro: d[0], valor: parseFloat(Number(d[1]).toFixed(6)) };
    });
  }

  function ajustar(values, distribucion, alpha) {
    var xs = (values || []).filter(function (v) { return typeof v === 'number' && isFinite(v); });
    var n = xs.length;
    if (n < 10) return { error: 'Ajuste de distribución requiere al menos 10 observaciones numéricas.' };
    var nombre = distribucion || 'normal';
    var info = {
      normal: { familia: 'continua', etiqueta: 'Normal' },
      uniform: { familia: 'continua', etiqueta: 'Uniforme' },
      lognormal: { familia: 'continua', etiqueta: 'Log-normal' },
      exponential: { familia: 'continua', etiqueta: 'Exponencial' },
      t: { familia: 'continua', etiqueta: 't-Student' },
      beta: { familia: 'continua', etiqueta: 'Beta' },
      gamma: { familia: 'continua', etiqueta: 'Gamma' },
      weibull: { familia: 'continua', etiqueta: 'Weibull' },
      chi2: { familia: 'continua', etiqueta: 'Chi-cuadrado' },
      f: { familia: 'continua', etiqueta: 'F de Fisher' },
      cauchy: { familia: 'continua', etiqueta: 'Cauchy' },
      poisson: { familia: 'discreta', etiqueta: 'Poisson' },
      binomial: { familia: 'discreta', etiqueta: 'Binomial' },
      geometric: { familia: 'discreta', etiqueta: 'Geométrica' },
      bernoulli: { familia: 'discreta', etiqueta: 'Bernoulli' }
    }[nombre];
    if (!info) return { error: 'Distribución no soportada: ' + nombre };
    var est = _estimar(nombre, xs);
    if (est.error) return { error: est.error };
    var ll = {
      normal: _logLikNormal, uniform: _logLikUniform, lognormal: _logLikLognormal,
      exponential: _logLikExponential, t: _logLikT, beta: _logLikBeta,
      gamma: _logLikGamma, weibull: _logLikWeibull, chi2: _logLikChi2,
      f: _logLikF, cauchy: _logLikCauchy, poisson: _logLikPoisson,
      binomial: _logLikBinomial, geometric: _logLikGeometric, bernoulli: _logLikBernoulli
    }[nombre](xs, est.params);
    if (!isFinite(ll)) return { error: 'No se pudo calcular la verosimilitud para ' + info.etiqueta + '.' };
    var cdf = {
      normal: _cdfNormal, uniform: _cdfUniform, lognormal: _cdfLognormal,
      exponential: _cdfExponential, t: _cdfT, beta: _cdfBeta,
      gamma: _cdfGamma, weibull: _cdfWeibull, chi2: _cdfChi2,
      f: _cdfF, cauchy: _cdfCauchy, poisson: _cdfPoisson,
      binomial: _cdfBinomial, geometric: _cdfGeometric, bernoulli: _cdfBernoulli
    }[nombre];
    var sorted = xs.slice().sort(function (a, b) { return a - b; });
    var esDiscreta = info.familia === 'discreta';
    var ksD = null, ksP = null, adA2 = null, adP = null, chi2 = null, gl = null, chiP = null;
    if (!esDiscreta) {
      ksD = _ks(sorted, function (x) { return cdf(x, est.params); });
      ksP = _ksP(ksD, n);
      adA2 = _ad(sorted, function (x) { return cdf(x, est.params); });
      adP = _clamp(_adP(adA2), 1e-4, 0.9999);
    } else {
      var cg = _chi2GOF(xs, nombre, est.params, est.k);
      if (cg.error) return { error: cg.error };
      chi2 = cg.chi2; gl = cg.gl; chiP = cg.p;
    }
    var a = (typeof alpha === 'number' && isFinite(alpha) && alpha > 0 && alpha < 1) ? alpha : 0.05;
    var pasaKS = esDiscreta ? null : (ksP >= a);
    var pasaAD = esDiscreta ? null : (adP >= a);
    var pasaChi2 = esDiscreta ? (chiP >= a) : null;
    var ajusteAceptado = esDiscreta ? pasaChi2 : (pasaKS && pasaAD);
    var res = {
      prueba: 'Ajuste de Distribución (MLE)',
      distribucion: nombre,
      nombreDistribucion: info.etiqueta,
      familia: info.familia,
      n: n,
      parametros: _fmtParams(nombre, est.params),
      logLik: parseFloat(ll.toFixed(6)),
      aic: parseFloat((2 * est.k - 2 * ll).toFixed(6)),
      bic: parseFloat((est.k * Math.log(n) - 2 * ll).toFixed(6)),
      estadisticoKS: ksD !== null ? parseFloat(ksD.toFixed(6)) : null,
      valorPKS: ksP !== null ? parseFloat(ksP.toFixed(6)) : null,
      pasaKS: pasaKS,
      estadisticoAD: adA2 !== null ? parseFloat(adA2.toFixed(6)) : null,
      valorPAD: adP !== null ? parseFloat(adP.toFixed(6)) : null,
      pasaAD: pasaAD,
      estadisticoChi2: chi2 !== null ? parseFloat(chi2.toFixed(6)) : null,
      glChi2: gl,
      valorPChi2: chiP !== null ? parseFloat(chiP.toFixed(6)) : null,
      pasaChi2: pasaChi2,
      ajusteAceptado: ajusteAceptado,
      significativo: !ajusteAceptado,
      nota: esDiscreta
        ? 'Bondad por chi-cuadrado con clases agrupadas (esperado ≥ 5); parámetros estimados por MLE.'
        : 'p-valores aproximados: los parámetros se estimaron con los mismos datos.',
      grafico: _svgAjuste(xs, nombre, est.params, info),
      interpretacion: esDiscreta
        ? (ajusteAceptado
          ? 'No se rechaza ' + info.etiqueta + ' (chi²=' + chi2.toFixed(4) + ', p=' + chiP.toFixed(4) + ' ≥ ' + a + ').'
          : 'Se rechaza ' + info.etiqueta + ' (chi²=' + chi2.toFixed(4) + ', p=' + chiP.toFixed(4) + ' < ' + a + ').')
        : (ajusteAceptado
          ? 'No se rechaza ' + info.etiqueta + ' (KS p=' + ksP.toFixed(4) + ', AD p=' + adP.toFixed(4) + ' ≥ ' + a + ').'
          : 'Se rechaza ' + info.etiqueta + ' (KS p=' + ksP.toFixed(4) + ', AD p=' + adP.toFixed(4) + '; α=' + a + ').')
    };
    return res;
  }

  return {
    ajustar: ajustar,
    _interno: {
      lgamma: _lgamma, normalCDF: _normalCDF, gammaP: _gammaP, betaP: _betaP,
      estimar: _estimar
    }
  };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = AjusteDistribuciones;
