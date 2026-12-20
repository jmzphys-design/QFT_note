/* Interactive figures of Part III. Each is registered under the id used by \widget{id} in the LaTeX source. */

// Week 9: poles of the S-matrix of the shell model, S(k) = (2ik + L(1 - e^{-2ik}))/(2ik - L(1 - e^{2ik})), a = 1
Viz.register('w9-poles', function (stage) {
  const C = Viz.C, ctl = Viz.controls(stage);
  let lam = 10;
  const row = Viz.row(stage), A = Viz.el('div', {}, row), B = Viz.el('div', {}, row);
  const p = Viz.plot(A, {x: [-10.5, 10.5], y: [-3.2, 3.2], aspect: 0.74, pad: [10, 10, 10, 10], label: 'Poles and zeros of the S-matrix in the complex momentum plane'});
  const q1 = Viz.plot(B, {x: [0, 10.5], y: [0, 4], aspect: 0.36, pad: [46, 12, 10, 22], label: 'Probability density inside the shell against momentum'});
  const q2 = Viz.plot(B, {x: [0, 10.5], y: [-3.5, 1.2], aspect: 0.36, pad: [46, 12, 8, 34], label: 'Phase shift against momentum'});
  const out = Viz.readout(stage);
  const D = k => C.sub(C.mul([0, 2], k), C.scale(C.sub([1, 0], C.exp(C.mul([0, 2], k))), lam));
  const dD = k => C.add([0, 2], C.scale(C.mul([0, 2], C.exp(C.mul([0, 2], k))), lam));
  function poles() {
    const found = [];
    for (let re = -10.4; re <= 10.4; re += 0.4) for (let im = -3.1; im <= 3.1; im += 0.45) {
      let z = [re, im], ok = false;
      for (let it = 0; it < 50; it++) {
        const d = dD(z);
        if (C.abs(d) < 1e-13) break;
        const s = C.div(D(z), d);
        z = C.sub(z, s);
        if (C.abs(s) < 1e-12) { ok = true; break; }
      }
      if (!ok || C.abs(z) < 1e-6 || Math.abs(z[0]) > 10.5 || Math.abs(z[1]) > 3.2) continue;
      if (found.every(w => C.abs(C.sub(w, z)) > 1e-4)) found.push(z);
    }
    return found;
  }
  const S = k => {
    const num = C.add([0, 2 * k], C.scale(C.sub([1, 0], C.exp([0, -2 * k])), lam));
    const den = C.sub([0, 2 * k], C.scale(C.sub([1, 0], C.exp([0, 2 * k])), lam));
    return C.div(num, den);
  };
  let cache = null;
  function compute() {
    const ps = poles(), amp = [], del = [];
    let prev = 0, off = 0, amax = 0;
    for (let i = 1; i <= 1400; i++) {
      const k = 10.5 * i / 1400, e = C.scale(C.exp([0, k]), lam * Math.sin(k));
      const a = k * k / ((k + e[0]) * (k + e[0]) + e[1] * e[1]);
      amp.push([k, a]);
      amax = Math.max(amax, a);
      let ph = C.arg(S(k));
      if (i > 1) { while (ph + off - prev > Math.PI) off -= 2 * Math.PI; while (ph + off - prev < -Math.PI) off += 2 * Math.PI; }
      prev = ph + off;
      del.push([k, prev / 2 / Math.PI]);
    }
    cache = {ps, amp, del, amax};
  }
  p.draw = p => {
    const c = p.col;
    p.fill([[-10.5, 0], [10.5, 0], [10.5, 3.2], [-10.5, 3.2]], {color: c.mut, alpha: 0.08});
    p.cplane({ylabel: 'Im ka'});
    p.text('Re ka', 10.2, 0.42, {align: 'right', size: 12, italic: true});
    cache.ps.forEach(z => {
      const bound = Math.abs(z[0]) < 1e-6 && z[1] > 0;
      p.dot(-z[0], -z[1], {hollow: true, color: c.mut, r: 4});
      p.cross(z[0], z[1], {color: bound ? c.c[1] : c.c[2], r: 5.5});
    });
    p.text('× pole    ○ zero', -10.2, -2.9, {size: 11, color: c.mut});
  };
  q1.draw = q => {
    q.y[1] = Math.max(1.5, cache.amax * 1.12);
    q.frame({ylabel: '|A|² / 4', ny: 3, xfmt: () => ''});
    q.clipped(() => q.line(cache.amp, {color: q.col.c[2]}));
  };
  q2.draw = q => {
    let lo = 0, hi = 0;
    cache.del.forEach(d => { lo = Math.min(lo, d[1]); hi = Math.max(hi, d[1]); });
    q.y[0] = lo - 0.3; q.y[1] = hi + 0.3;
    q.frame({xlabel: 'k a', ylabel: 'δ / π', ny: 4});
    q.clipped(() => { q.fn(k => -k / Math.PI, {color: q.col.mut, width: 1.2, dash: [4, 4]}); q.line(cache.del, {color: q.col.c[2]}); });
    q.text('hard wall: −ka', 0.35, q.y[0] + 0.28, {size: 10.5, color: q.col.mut});
  };
  function update() {
    compute();
    p.redraw(); q1.redraw(); q2.redraw();
    const b = cache.ps.filter(z => Math.abs(z[0]) < 1e-6 && z[1] > 0), v = cache.ps.filter(z => Math.abs(z[0]) < 1e-6 && z[1] < 0);
    let res = cache.ps.filter(z => z[0] > 1e-6).sort((a, b) => a[0] - b[0])[0];
    out.textContent = 'λa = ' + lam.toFixed(1) + '   ' +
      (b.length ? 'bound state: k = ' + b[0][1].toFixed(3) + ' i,  energy −κ² = ' + (-b[0][1] * b[0][1]).toFixed(3)
        : (v.length ? 'no bound state; virtual state at k = ' + v[0][1].toFixed(3) + ' i' : 'no bound state')) +
      (res ? '\nnearest resonance: k = ' + res[0].toFixed(3) + ' − ' + (-res[1]).toFixed(3) + ' i,  width Γ = 4 k_r γ = ' + (-4 * res[0] * res[1]).toFixed(3) : '');
  }
  Viz.slider(ctl, {id: 'w9-lam', label: 'shell strength λa', min: -6, max: 25, step: 0.1, value: lam, fmt: v => v.toFixed(1)}, v => { lam = v; update(); });
  update();
});

// domain colouring shared by the widgets of Part III: hue = phase (blue = +1, orange = -1), brightness = modulus
function aqftHsl(h, s, l) {
  const a = s * Math.min(l, 1 - l), f = n => { const k = (n + h * 12) % 12; return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); };
  return [f(0), f(8), f(4)];
}
function aqftDomain(P, f, nx, ny) {
  const off = document.createElement('canvas');
  off.width = nx; off.height = ny;
  const g = off.getContext('2d'), img = g.createImageData(nx, ny), d = img.data;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = P.x[0] + (i + 0.5) / nx * (P.x[1] - P.x[0]), y = P.y[1] - (j + 0.5) / ny * (P.y[1] - P.y[0]);
    const v = f(x, y), k = 4 * (j * nx + i), m = Math.hypot(v[0], v[1]);
    const hue = ((0.6 + Math.atan2(v[1], v[0]) / (2 * Math.PI)) % 1 + 1) % 1;
    const rgb = aqftHsl(hue, 0.6, 0.5 + 0.34 * Math.tanh(0.5 * Math.log(m + 1e-300)));
    d[k] = rgb[0]; d[k + 1] = rgb[1]; d[k + 2] = rgb[2]; d[k + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return off;
}
function aqftBlit(P, off) {
  P.ctx.imageSmoothingEnabled = true;
  P.ctx.drawImage(off, P.X(P.x[0]), P.Y(P.y[1]), P.X(P.x[1]) - P.X(P.x[0]), P.Y(P.y[0]) - P.Y(P.y[1]));
}

// Week 10: a CDD factor on the rapidity plane and on the s plane
Viz.register('w10-strip', function (stage) {
  const C = Viz.C, ctl = Viz.controls(stage), PI = Math.PI;
  let a = 0.3, sign = 1, probe = [1.3, 0.9];
  const row = Viz.row(stage), A = Viz.el('div', {}, row), B = Viz.el('div', {}, row);
  const p = Viz.plot(A, {x: [-4, 4], y: [-3.7, 3.7], aspect: 0.84, pad: [4, 4, 4, 4], label: 'The S-matrix on the complex rapidity plane; drag the point'});
  const q = Viz.plot(B, {x: [-7, 11], y: [-8.3, 8.3], aspect: 0.84, pad: [4, 4, 4, 4], label: 'The S-matrix on the first sheet of the complex s plane; drag the point'});
  const out = Viz.readout(stage);
  const S = th => { const sh = C.sinh(th), s = Math.sin(PI * a), v = C.div([sh[0], sh[1] + s], [sh[0], sh[1] - s]); return [sign * v[0], sign * v[1]]; };
  const sOf = th => { const c = C.cosh(th); return [2 * (1 + c[0]), 2 * c[1]]; };
  const thetaOf = s => {
    const w = [s[0] / 2 - 1, s[1] / 2];
    let t = C.log(C.add(w, C.mul(C.sqrt(C.sub(w, [1, 0])), C.sqrt(C.add(w, [1, 0])))));
    if (t[1] < 0 || (t[1] === 0 && s[1] < 0)) t = [-t[0], -t[1]];
    return t;
  };
  let imgP = null, imgQ = null;
  const paint = () => { imgP = aqftDomain(p, (x, y) => S([x, y]), 200, 185); imgQ = aqftDomain(q, (x, y) => S(thetaOf([x, y])), 200, 185); };
  const W = 'rgba(255,255,255,0.92)', K = 'rgba(20,22,28,0.9)';
  const marks = () => {
    const s = [], al = PI * a, base = [al, PI - al];
    for (const b of base) for (let n = -1; n <= 1; n++) { s.push([b + 2 * PI * n, 'pole']); s.push([-b + 2 * PI * n, 'zero']); }
    return s.filter(m => Math.abs(m[0]) < 3.7);
  };
  p.draw = p => {
    aqftBlit(p, imgP);
    [0, PI, -PI].forEach(y => p.seg(-4, y, 4, y, {color: W, width: y === 0 ? 1.6 : 1.1, dash: y === 0 ? [] : [5, 4]}));
    p.seg(0, -3.7, 0, 3.7, {color: W, width: 1});
    marks().forEach(m => { if (m[1] === 'pole') p.cross(0, m[0], {color: K, r: 5}); else p.dot(0, m[0], {color: K, hollow: true, r: 4}); });
    p.text('physical strip', -3.8, PI / 2, {size: 11.5, color: K});
    p.text('second sheet', -3.8, -PI / 2, {size: 11.5, color: K});
    p.text('Re θ', 3.85, 0.3, {align: 'right', size: 12, italic: true, color: K});
    p.text('iπ', 0.12, PI + 0.3, {size: 12, italic: true, color: K});
    p.dot(probe[0], probe[1], {color: '#ffffff', r: 6});
  };
  q.draw = q => {
    aqftBlit(q, imgQ);
    q.zigzag(4, 0, 11, 0, {color: W}); q.zigzag(0, 0, -7, 0, {color: W});
    q.seg(0, 0, 4, 0, {color: W, width: 1});
    marks().forEach(m => {
      if (m[0] <= 0 || m[0] >= PI) return;
      const x = 2 * (1 + Math.cos(m[0]));
      if (m[1] === 'pole') q.cross(x, 0, {color: K, r: 5}); else q.dot(x, 0, {color: K, hollow: true, r: 4});
    });
    q.text('Re s / m²', 10.8, 0.9, {align: 'right', size: 12, italic: true, color: K});
    q.text('0', 0, -0.9, {align: 'center', size: 11, color: K}); q.text('4', 4, -0.9, {align: 'center', size: 11, color: K});
    if (probe[1] >= 0 && probe[1] <= PI) { const s = sOf(probe); q.dot(s[0], s[1], {color: '#ffffff', r: 6}); }
    else q.text('the point is on the second sheet', -6.7, 7.4, {size: 11.5, color: K});
  };
  function info() {
    const v = S(probe), s = sOf(probe), al = PI * a, f = x => (x < 0 ? '−' : '') + Math.abs(x).toFixed(2);
    let line;
    if (Math.abs(a) < 0.005) line = 'α = 0: S = ' + (sign > 0 ? '+1, a free boson' : '−1, a free fermion');
    else if (a < 0) line = 'zeros in the physical strip, poles on the second sheet: no bound state';
    else {
      const u = sign > 0 ? al : PI - al;
      line = 'direct-channel pole at θ = ' + (u / PI).toFixed(2) + ' iπ, residue ' + (2 * Math.abs(Math.tan(al))).toFixed(2) + ' i:  bound state of mass ' + (2 * Math.cos(u / 2)).toFixed(3) + ' m';
    }
    out.textContent = 'θ = ' + f(probe[0]) + (probe[1] < 0 ? ' − ' : ' + ') + Math.abs(probe[1]).toFixed(2) + ' i    s/m² = ' + f(s[0]) + (s[1] < 0 ? ' − ' : ' + ') + Math.abs(s[1]).toFixed(2) + ' i    |S| = ' +
      C.abs(v).toPrecision(3) + '   arg S = ' + f(C.arg(v) / PI) + ' π\n' + line;
  }
  const all = () => { p.redraw(); q.redraw(); info(); };
  p.drag([{at: () => probe, set: (x, y) => { probe = [x, y]; q.redraw(); info(); }}]);
  q.drag([{at: () => (probe[1] >= 0 && probe[1] <= PI ? sOf(probe) : [1e9, 1e9]), set: (x, y) => { probe = thetaOf([x, y]); p.redraw(); info(); }}]);
  Viz.slider(ctl, {id: 'w10-alpha', label: 'α / π', min: -0.5, max: 0.5, step: 0.01, value: a}, v => { a = v; paint(); all(); });
  Viz.check(ctl, {id: 'w10-sign', label: 'overall sign −1', checked: false}, on => { sign = on ? -1 : 1; paint(); all(); });
  paint(); all();
});

// Week 11: breathers of the sine-Gordon model as chords of a circle of radius M
Viz.register('w11-breathers', function (stage) {
  const ctl = Viz.controls(stage), PI = Math.PI;
  let xi = 0.22, fa = 1, fb = 2;
  const row = Viz.row(stage), A = Viz.el('div', {}, row), B = Viz.el('div', {}, row);
  const p = Viz.plot(A, {x: [0, 1.05], y: [0, 2.35], aspect: 0.8, label: 'Breather masses in units of the soliton mass against the coupling'});
  const q = Viz.plot(B, {x: [-1.6, 1.6], y: [-1.2, 1.36], aspect: 0.8, pad: [6, 6, 6, 6], label: 'Breather masses as chords of a circle of radius M'});
  const out = Viz.readout(stage);
  const nmax = () => Math.ceil(1 / xi) - 1;
  const mass = n => 2 * Math.sin(n * PI * xi / 2);
  const P = n => [-Math.cos(n * PI * xi), Math.sin(n * PI * xi)];
  p.draw = p => {
    const c = p.col;
    p.frame({xlabel: 'ξ', ylabel: 'mₙ / M', nx: 5});
    p.clipped(() => {
      p.seg(0, 2, 1.05, 2, {color: c.ink, width: 1, dash: [5, 4]});
      p.seg(0, 1, 1.05, 1, {color: c.mut, width: 1, dash: [2, 4]});
      for (let n = 1; n <= 12; n++) p.fn(x => 2 * Math.sin(n * PI * x / 2), {color: n <= nmax() ? c.c[1] : c.mut, width: n <= nmax() ? 2 : 1, from: 0.001, to: 1 / n, n: 120});
      p.seg(xi, 0, xi, 2.35, {color: c.c[2], width: 1.2, dash: [4, 3]});
      for (let n = 1; n <= nmax(); n++) p.dot(xi, mass(n), {color: c.c[2], r: 4});
    });
    p.text('2M: soliton + antisoliton', 1.02, 2.12, {align: 'right', size: 11, color: c.mut});
    p.text('M: soliton', 1.02, 1.1, {align: 'right', size: 11, color: c.mut});
  };
  q.draw = q => {
    const c = q.col, N = nmax(), circ = [];
    for (let i = 0; i <= 200; i++) circ.push([Math.cos(2 * PI * i / 200), Math.sin(2 * PI * i / 200)]);
    q.line(circ, {color: c.mut, width: 1.2});
    q.seg(-1, 0, 1, 0, {color: c.ink, width: 1, dash: [5, 4]});
    const a = Math.min(fa, N), b = Math.min(fb, N);
    if (a >= 1 && b >= 1 && a + b <= N) q.fill([P(0), P(a), P(a + b)], {color: c.c[2], alpha: 0.22});
    for (let n = 1; n <= N; n++) q.line([P(0), P(n)], {color: c.c[1], width: 2});
    if (a >= 1 && b >= 1 && a + b <= N) q.line([P(a), P(a + b)], {color: c.c[2], width: 2.5});
    for (let n = 1; n <= N; n++) { const z = P(n); q.dot(z[0], z[1], {color: c.c[1], r: 4}); if (N <= 14) q.text(String(n), z[0] * 1.13, z[1] * 1.13, {align: 'center', size: 11}); }
    q.dot(-1, 0, {r: 5});
    q.text('0', -1.13, 0, {align: 'center', size: 11});
    q.text('diameter 2M', 0.25, -0.12, {align: 'center', size: 11, color: c.mut});
  };
  function update() {
    const N = nmax(), a = Math.min(fa, N), b = Math.min(fb, N);
    p.redraw(); q.redraw();
    let s = 'ξ = ' + xi.toFixed(3) + '   β² / 8π = ' + (xi / (1 + xi)).toFixed(3) + '   breathers: ' + N +
      (N ? '   masses / M: ' + Array.from({length: Math.min(N, 6)}, (_, i) => mass(i + 1).toFixed(3)).join(', ') + (N > 6 ? ', …' : '') : '   (repulsive regime: solitons only)');
    if (a >= 1 && b >= 1) s += a + b <= N
      ? '\nfusion B' + a + ' B' + b + ' → B' + (a + b) + ' at u = ' + ((a + b) * xi / 2).toFixed(3) + ' π:  m² = m_a² + m_b² + 2 m_a m_b cos u = ' + (mass(a) ** 2 + mass(b) ** 2 + 2 * mass(a) * mass(b) * Math.cos((a + b) * PI * xi / 2)).toFixed(4) + ' = (' + mass(a + b).toFixed(4) + ')²'
      : '\nB' + a + ' and B' + b + ' do not form a bound state at this coupling: B' + (a + b) + ' is not in the spectrum';
    out.textContent = s;
  }
  Viz.slider(ctl, {id: 'w11-xi', label: 'coupling ξ', min: 0.04, max: 1.04, step: 0.002, value: xi, fmt: v => v.toFixed(3)}, v => { xi = v; update(); });
  Viz.select(ctl, {id: 'w11-a', label: 'fuse B', value: '1', options: [['1', '1'], ['2', '2'], ['3', '3'], ['4', '4']]}, v => { fa = +v; update(); });
  Viz.select(ctl, {id: 'w11-b', label: 'with B', value: '2', options: [['1', '1'], ['2', '2'], ['3', '3'], ['4', '4']]}, v => { fb = +v; update(); });
  update();
});

// Week 12: the thermodynamic Bethe ansatz, solved live. Curves of c_eff(r) precomputed with a finer grid (src/figs/w12.py).
const TBA_CURVES = {lr: [1.2,1,0.8,0.6,0.4,0.2,-2.22e-16,-0.2,-0.4,-0.6,-0.8,-1,-1.2,-1.4,-1.6,-1.8,-2,-2.2,-2.4,-2.6,-2.8,-3,-3.2,-3.4,-3.6,-3.8,-4,-4.2,-4.4,-4.6,-4.8,-5,-5.2,-5.4,-5.6,-5.8,-6], ff: [4.062e-07,0.0001134,0.003676,0.03068,0.1083,0.2225,0.33,0.4063,0.4519,0.4765,0.4889,0.4949,0.4977,0.499,0.4995,0.4998,0.4999,0.5,0.5,0.5,0.5,0.5,0.5,0.5,0.5,0.5,0.5,0.5,0.5,0.5,0.5,0.5,0.5,0.5,0.5,0.5,0.5], ly: [4.062e-07,0.0001134,0.003674,0.03048,0.1052,0.207,0.2926,0.3463,0.3749,0.3888,0.3951,0.3979,0.3991,0.3996,0.3999,0.3999,0.4,0.4,0.4,0.4,0.4,0.4,0.4,0.4,0.4,0.4,0.4,0.4,0.4,0.4,0.4,0.4,0.4,0.4,0.4,0.4,0.4], shg: [4.062e-07,0.0001134,0.003678,0.03087,0.1115,0.2414,0.3855,0.5154,0.6204,0.7008,0.7611,0.8063,0.8405,0.8667,0.8871,0.9032,0.9161,0.9266,0.9352,0.9425,0.9485,0.9537,0.9581,0.9619,0.9653,0.9682,0.9707,0.973,0.975,0.9768,0.9784,0.9798,0.9811,0.9823,0.9834,0.9844,0.9853]};
Viz.register('w12-tba', function (stage) {
  const ctl = Viz.controls(stage), PI = Math.PI;
  let model = 'ly', lr = -3;
  const N = 220, LM = 23, th = Array.from({length: N}, (_, i) => -LM + 2 * LM * i / (N - 1)), dth = th[1] - th[0];
  const names = {ff: 'free fermion, S = −1', ly: 'Lee–Yang, S = f(2π/3)', shg: 'sinh-Gordon, B = 1/2'};
  const uv = {ff: 0.5, ly: 0.4, shg: 1};
  const row = Viz.row(stage), A = Viz.el('div', {}, row), B = Viz.el('div', {}, row);
  const p = Viz.plot(A, {x: [-18, 18], y: [0, 0.75], aspect: 0.72, label: 'The function log(1 + exp(−ε)) against rapidity'});
  const q = Viz.plot(B, {x: [-6, 1.2], y: [0, 1.08], aspect: 0.72, label: 'Effective central charge against log of the size'});
  const out = Viz.readout(stage);
  function kernel(m) {
    const k = new Float64Array(2 * N - 1);
    if (m === 'ff') return k;
    const s = m === 'ly' ? Math.sin(2 * PI / 3) : -1;
    for (let d = -(N - 1); d <= N - 1; d++) { const x = d * dth, sh = Math.sinh(x); k[d + N - 1] = -2 * s * Math.cosh(x) / (sh * sh + s * s) * dth / (2 * PI); }
    return k;
  }
  let K = kernel(model), eps = null, sol = null;
  function solve() {
    const r = Math.pow(10, lr), drive = th.map(t => r * Math.cosh(t));
    if (!eps) eps = Float64Array.from(drive);
    const L = new Float64Array(N);
    let it = 0;
    for (; it < 1500; it++) {
      for (let i = 0; i < N; i++) L[i] = Math.log1p(Math.exp(-eps[i]));
      let err = 0;
      for (let i = 0; i < N; i++) {
        let c = 0;
        for (let j = 0; j < N; j++) c += K[i - j + N - 1] * L[j];
        const nw = drive[i] - c;
        err = Math.max(err, Math.abs(Math.log1p(Math.exp(-nw)) - L[i]));
        eps[i] = 0.5 * eps[i] + 0.5 * nw;
      }
      if (err < 1e-8) break;
    }
    let c = 0;
    for (let i = 0; i < N; i++) { L[i] = Math.log1p(Math.exp(-eps[i])); c += Math.cosh(th[i]) * L[i]; }
    sol = {L: Array.from(L), c: 3 * r / (PI * PI) * c * dth, r, mid: L[(N - 1) / 2 | 0]};
  }
  p.draw = p => {
    const c = p.col, ymax = Math.max(0.75, Math.max.apply(null, sol.L) * 1.15);
    p.y[1] = ymax;
    p.frame({xlabel: 'θ', ylabel: 'log(1 + e^(−ε))', italic: false});
    const k = Math.log(2 / sol.r);
    p.clipped(() => {
      if (k > 1) { p.seg(-k, 0, -k, ymax, {color: c.mut, width: 1, dash: [3, 4]}); p.seg(k, 0, k, ymax, {color: c.mut, width: 1, dash: [3, 4]}); }
      if (model === 'ly') p.seg(-18, Math.log((1 + Math.sqrt(5)) / 2), 18, Math.log((1 + Math.sqrt(5)) / 2), {color: c.mut, width: 1, dash: [6, 4]});
      if (model === 'ff') p.seg(-18, Math.log(2), 18, Math.log(2), {color: c.mut, width: 1, dash: [6, 4]});
      p.line(th.map((t, i) => [t, sol.L[i]]), {color: c.c[2], width: 2.5});
    });
    if (k > 3) p.text('± log(2/r)', k, ymax * 0.93, {align: 'right', dx: -5, size: 10.5, color: c.mut});
  };
  q.draw = q => {
    const c = q.col;
    q.frame({xlabel: 'log₁₀ r', ylabel: 'c_eff', italic: false, yticks: [0, 0.2, 0.4, 0.6, 0.8, 1]});
    q.clipped(() => {
      q.seg(-6, uv[model], 1.2, uv[model], {color: c.mut, width: 1, dash: [6, 4]});
      ['ff', 'ly', 'shg'].forEach(m => { if (m !== model) q.line(TBA_CURVES.lr.map((x, i) => [x, TBA_CURVES[m][i]]), {color: c.mut, width: 1.2}); });
      q.line(TBA_CURVES.lr.map((x, i) => [x, TBA_CURVES[model][i]]), {color: c.c[2], width: 2.5});
    });
    q.dot(lr, sol.c, {color: c.c[2], r: 5.5});
    q.text('ultraviolet: c = ' + (model === 'ly' ? '2/5' : model === 'ff' ? '1/2' : '1'), -5.8, uv[model], {dy: -9, size: 11, color: c.mut});
  };
  function update(reset) {
    if (reset) { K = kernel(model); eps = null; }
    solve();
    p.redraw(); q.redraw();
    out.textContent = names[model] + '    r = mR = ' + sol.r.toExponential(2) + '    c_eff(r) = ' + sol.c.toFixed(4) +
      '\nvalue on the plateau: ' + sol.mid.toFixed(4) + (model === 'ly' ? '   (r → 0: log of the golden ratio = 0.4812)' : model === 'ff' ? '   (r → 0: log 2 = 0.6931)' : '   (grows without bound as r → 0)');
  }
  Viz.select(ctl, {id: 'w12-model', label: 'S-matrix', value: model, options: [['ff', names.ff], ['ly', names.ly], ['shg', names.shg]]}, v => { model = v; update(true); });
  Viz.slider(ctl, {id: 'w12-r', label: 'size log₁₀ r', min: -6, max: 1.2, step: 0.05, value: lr, fmt: v => v.toFixed(2)}, v => { lr = v; update(false); });
  update(true);
});
