/* Interactive figures of Part IV. Each is registered under the id used by \widget{id} in the LaTeX source. */

// Week 13: partial sums of a divergent series and optimal truncation
Viz.register('w13-truncation', function (stage) {
  const ctl = Viz.controls(stage);
  let model = 'quartic', g = 0.05;
  const NMAX = 60;
  const row = Viz.row(stage), A = Viz.el('div', {}, row), B = Viz.el('div', {}, row);
  const p = Viz.plot(A, {x: [-0.5, 40.5], y: [0.9, 1.05], aspect: 0.72, label: 'Partial sums against the number of terms'});
  const q = Viz.plot(B, {x: [-0.5, 40.5], y: [-16, 8], aspect: 0.72, label: 'Logarithm of the error against the number of terms'});
  const out = Viz.readout(stage);
  const simpson = (f, a, b, n) => { let s = f(a) + f(b); const h = (b - a) / n; for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2); return s * h / 3; };
  const models = {
    quartic: {name: 'quartic integral  Z(g)', A: 0.25, ratio: n => -(4 * n + 1) * (4 * n + 3) / (4 * (n + 1)),
      exact: g => simpson(x => Math.exp(-x * x / 2 - g * x * x * x * x / 4), -12, 12, 4000) / Math.sqrt(2 * Math.PI)},
    euler: {name: 'Euler series  Σ (−1)ⁿ n! gⁿ', A: 1, ratio: n => -(n + 1),
      exact: g => simpson(s => Math.exp(-s) / (1 + g * s), 0, 60, 12000)}
  };
  let d = null;
  function compute() {
    const m = models[model], ex = m.exact(g), S = [], term = [];
    let a = 1, s = 0, pw = 1;
    for (let n = 0; n <= NMAX; n++) { const t = a * pw; s += t; S.push(s); term.push(Math.abs(t)); a *= m.ratio(n); pw *= g; }
    let best = 0;
    S.forEach((v, n) => { if (Math.abs(v - ex) < Math.abs(S[best] - ex)) best = n; });
    d = {ex, S, term, best, A: m.A};
  }
  p.draw = p => {
    const c = p.col, w = Math.max(1.6 * Math.abs(d.S[0] - d.ex), 1e-3);
    p.y = [d.ex - w, d.ex + w];
    p.frame({xlabel: 'number of terms N', ylabel: 'partial sum', italic: false, ny: 4});
    p.clipped(() => {
      p.seg(-0.5, d.ex, 40.5, d.ex, {color: c.c[1], width: 1.5, dash: [6, 4]});
      p.line(d.S.slice(0, 41).map((v, n) => (v > p.y[0] && v < p.y[1] ? [n, v] : null)), {color: c.mut, width: 1});
      d.S.slice(0, 41).forEach((v, n) => { if (v > p.y[0] && v < p.y[1]) p.dot(n, v, {color: n === d.best ? c.c[2] : c.ink, r: n === d.best ? 5.5 : 3.2}); });
    });
    p.legend([['exact', c.c[1], [6, 4]]]);
  };
  q.draw = q => {
    const c = q.col, lg = x => Math.log10(Math.max(x, 1e-300));
    q.frame({xlabel: 'number of terms N', ylabel: 'log₁₀ |error|', italic: false, ny: 6});
    q.clipped(() => {
      const fl = -d.A / g / Math.LN10;
      q.seg(-0.5, fl, 40.5, fl, {color: c.mut, width: 1.2, dash: [3, 4]});
      q.line(d.term.slice(0, 41).map((v, n) => [n, lg(v)]), {color: c.mut, width: 1.2});
      q.line(d.S.slice(0, 41).map((v, n) => [n, lg(Math.abs(v - d.ex))]), {color: c.c[1], width: 2});
      d.S.slice(0, 41).forEach((v, n) => q.dot(n, lg(Math.abs(v - d.ex)), {color: n === d.best ? c.c[2] : c.c[1], r: n === d.best ? 5.5 : 2.6}));
    });
    q.legend([['error of the partial sum', c.c[1]], ['size of the next term', c.mut], ['e^(−A/g)', c.mut, [3, 4]]], false, true);
  };
  function update() {
    compute(); p.redraw(); q.redraw();
    out.textContent = models[model].name + '    g = ' + g.toFixed(3) + '    exact value ' + d.ex.toFixed(10) +
      '\nbest truncation: ' + d.best + ' terms beyond the first (|A|/g = ' + (d.A / g).toFixed(1) + '),  error ' + Math.abs(d.S[d.best] - d.ex).toExponential(2) + ',   e^(−A/g) = ' + Math.exp(-d.A / g).toExponential(2);
  }
  Viz.select(ctl, {id: 'w13-model', label: 'series', value: model, options: [['quartic', models.quartic.name], ['euler', models.euler.name]]}, v => { model = v; update(); });
  Viz.slider(ctl, {id: 'w13-g', label: 'coupling g', min: 0.01, max: 0.5, step: 0.002, value: g, fmt: v => v.toFixed(3)}, v => { g = v; update(); });
  update();
});

// Week 14: thimbles, dual thimbles and Stokes jumps
Viz.register('w14-thimbles', function (stage) {
  const C = Viz.C, ctl = Viz.controls(stage), PI = Math.PI;
  let model = 'quartic', ang = 0.3;                         // phase in units of pi
  const row = Viz.row(stage), A = Viz.el('div', {}, row), B = Viz.el('div', {}, row);
  const p = Viz.plot(A, {x: [-2.6, 2.6], y: [-2.6, 2.6], aspect: 1, pad: [6, 6, 6, 6], maxWidth: 420, label: 'Thimbles and dual thimbles in the complex plane of the integration variable'});
  const q = Viz.plot(B, {x: [-1.5, 1.5], y: [-1.5, 1.5], aspect: 1, pad: [6, 6, 6, 6], maxWidth: 420, label: 'Stokes and anti-Stokes rays in the parameter plane; drag the point'});
  const out = Viz.readout(stage);
  const cx = (a, b) => [a, b], ph = t => [Math.cos(t), Math.sin(t)];
  const M = {
    quartic: {
      par: 'arg g', range: [0, 2], stokes: [0, 1], anti: [0.5, 1.5],
      S: (z, t) => { const z2 = C.mul(z, z); return C.mul(C.add(C.scale(z2, 0.5), C.scale(C.mul(z2, z2), 0.25)), ph(-t)); },
      dS: (z, t) => C.mul(C.add(z, C.mul(z, C.mul(z, z))), ph(-t)),
      d2S: (z, t) => C.mul(C.add([1, 0], C.scale(C.mul(z, z), 3)), ph(-t)),
      saddles: t => [[0, 0], [0, 1], [0, -1]], names: ['0', '+i', '−i'],
      contour: t => [C.scale(ph(t / 4), -50), C.scale(ph(t / 4), 50)]
    },
    airy: {
      par: 'arg x', range: [-1, 1], stokes: [0, 2 / 3, -2 / 3], anti: [1 / 3, -1 / 3, 1],
      S: (z, t) => C.mul([0, -1], C.add(C.scale(C.mul(z, C.mul(z, z)), 1 / 3), C.mul(ph(t), z))),
      dS: (z, t) => C.mul([0, -1], C.add(C.mul(z, z), ph(t))),
      d2S: (z, t) => C.mul([0, -2], z),
      saddles: t => [C.mul([0, 1], ph(t / 2)), C.mul([0, -1], ph(t / 2))], names: ['e^(−ζ)', 'e^(+ζ)'],
      contour: t => [C.scale(ph(5 * PI / 6), 50), [0, 0], C.scale(ph(PI / 6), 50)]
    }
  };
  function trace(m, t, z0, dir, sign, sad) {
    let z = C.add(z0, C.scale(dir, 0.02));
    const pts = [z0, z], h = 0.02;
    const v = w => { const d = C.conj(m.dS(w, t)), n = C.abs(d); return n > 1e-12 ? C.scale(d, sign / n) : [0, 0]; };
    for (let i = 0; i < 900; i++) {
      const k1 = v(z), k2 = v(C.add(z, C.scale(k1, h / 2)));
      z = C.add(z, C.scale(k2, h));
      pts.push(z);
      if (Math.abs(z[0]) > 9 || Math.abs(z[1]) > 9) break;
      if (sad.some(s => C.abs(C.sub(s, z0)) > 1e-6 && C.abs(C.sub(s, z)) < 0.022)) break;
    }
    return pts;
  }
  const orient = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const cross = (a, b, c, d) => orient(a, b, c) * orient(a, b, d) < 0 && orient(c, d, a) * orient(c, d, b) < 0;
  let st = null;
  function compute() {
    const m = M[model], t = ang * PI, sad = m.saddles(t), con = m.contour(t).map(z => [z[0] + 0.0031, z[1] + 0.0017]);
    const res = sad.map(s => {
      const H = m.d2S(s, t), d = ph(-C.arg(H) / 2), dk = [-d[1], d[0]];
      const J = trace(m, t, s, d, 1, sad).reverse().concat(trace(m, t, s, C.scale(d, -1), 1, sad));
      const K = trace(m, t, s, dk, -1, sad).reverse().concat(trace(m, t, s, C.scale(dk, -1), -1, sad));
      let n = 0;
      for (let i = 1; i < K.length; i++) for (let j = 1; j < con.length; j++) if (cross(K[i - 1], K[i], con[j - 1], con[j])) n++;
      return {s, J, K, n: n % 2, act: m.S(s, t)};
    });
    let onray = false;
    for (let i = 0; i < res.length; i++) for (let j = i + 1; j < res.length; j++) if (Math.abs(res[i].act[1] - res[j].act[1]) < 0.012 && Math.abs(res[i].act[0] - res[j].act[0]) > 0.03) onray = true;
    st = {m, t, res, con, onray};
  }
  p.draw = p => {
    const c = p.col, m = st.m, n = 104, w = 5.2 / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const x = -2.6 + (i + 0.5) * w, y = -2.6 + (j + 0.5) * w;
      if (m.S([x, y], st.t)[0] > 3) p.fill([[x - w / 2, y - w / 2], [x + w / 2, y - w / 2], [x + w / 2, y + w / 2], [x - w / 2, y + w / 2]], {color: c.c[3], alpha: 0.16});
    }
    p.cplane({xlabel: 'Re z', ylabel: 'Im z'});
    p.clipped(() => {
      p.line(st.con, {color: c.ink, width: 1.3, dash: [2, 5]});
      st.res.forEach(r => p.line(r.K, {color: c.c[2], width: 1, dash: [5, 4]}));
      st.res.forEach(r => { if (!r.n) p.line(r.J, {color: c.mut, width: 1.5}); });
      st.res.forEach(r => { if (r.n) p.line(r.J, {color: c.c[1], width: 3}); });
    });
    st.res.forEach((r, i) => { p.dot(r.s[0], r.s[1], {r: 5}); p.text(m.names[i], r.s[0], r.s[1], {dx: 9, dy: -11, size: 11.5, halo: true}); });
  };
  q.draw = q => {
    const c = q.col, m = st.m, circ = [];
    for (let i = 0; i <= 120; i++) circ.push(ph(2 * PI * i / 120));
    q.cplane({});
    q.line(circ, {color: c.grid, width: 1});
    m.stokes.forEach(a => q.seg(0, 0, 1.4 * Math.cos(a * PI), 1.4 * Math.sin(a * PI), {color: c.c[1], width: 2.5}));
    m.anti.forEach(a => q.seg(0, 0, 1.4 * Math.cos(a * PI), 1.4 * Math.sin(a * PI), {color: c.c[2], width: 1.5, dash: [6, 4]}));
    q.seg(0, 0, Math.cos(st.t), Math.sin(st.t), {color: c.ink, width: 1.5});
    q.dot(Math.cos(st.t), Math.sin(st.t), {color: c.ink, r: 7});
    q.text(m.par + ' = ' + ang.toFixed(2) + ' π', -1.45, 1.38, {size: 12});
    q.legend([['Stokes ray', c.c[1]], ['anti-Stokes ray', c.c[2], [6, 4]]], false, true);
  };
  let slider = null;
  function update() {
    compute(); p.redraw(); q.redraw();
    const m = st.m;
    let s = m.par + ' = ' + ang.toFixed(2) + ' π     ' + st.res.map((r, i) => 'n(' + m.names[i] + ') = ' + r.n).join('    ') + '\n';
    s += st.res.map((r, i) => 'S/g at ' + m.names[i] + ': ' + r.act[0].toFixed(3) + (r.act[1] < 0 ? ' − ' : ' + ') + Math.abs(r.act[1]).toFixed(3) + ' i').join('     ');
    if (st.onray) s += '\non a Stokes ray: a thimble runs into another saddle, and the decomposition is about to jump';
    out.textContent = s;
  }
  Viz.select(ctl, {id: 'w14-model', label: 'integral', value: model, options: [['quartic', 'quartic integral, S = z²/2 + z⁴/4'], ['airy', 'Airy function Ai(x)']]}, v => {
    model = v; const r = M[model].range; ang = model === 'quartic' ? 0.3 : 0.2;
    slider.input.min = r[0]; slider.input.max = r[1]; slider.set(ang); update();
  });
  slider = Viz.slider(ctl, {id: 'w14-phase', label: 'phase / π', min: 0, max: 2, step: 0.005, value: ang, fmt: v => v.toFixed(3)}, v => { ang = v; update(); });
  q.drag([{at: () => ph(ang * PI), set: (x, y) => {
    let a = Math.atan2(y, x) / PI; const r = M[model].range;
    if (a < r[0]) a += 2; if (a > r[1]) a -= 2;
    ang = Math.max(r[0], Math.min(r[1], a)); slider.set(ang); compute(); p.redraw();
    update();
  }}]);
  update();
});

// Week 15: Pade poles of the Borel transform and the large-order relation. Data precomputed in exact arithmetic (checks/resurgence.py, src/figs/w15.py).
const W15_POLES = {"quartic":{"4":[[-2.9235,0.0],[-0.7131,0.0],[-0.3662,0.0],[-0.2678,0.0]],"8":[[-9.8787,0.0],[-2.2436,0.0],[-1.0058,0.0],[-0.5969,0.0],[-0.4167,0.0],[-0.3256,0.0],[-0.2776,0.0],[-0.2549,0.0]],"12":[[-20.9909,0.0],[-4.6997,0.0],[-2.0499,0.0],[-1.1681,0.0],[-0.7721,0.0],[-0.5625,0.0],[-0.4397,0.0],[-0.3631,0.0],[-0.3138,0.0],[-0.2819,0.0],[-0.2624,0.0],[-0.2523,0.0]],"16":[[-36.2533,0.0],[-8.0767,0.0],[-3.4883,0.0],[-1.9588,0.0],[-1.2699,0.0],[-0.9028,0.0],[-0.6851,0.0],[-0.5461,0.0],[-0.4528,0.0],[-0.3878,0.0],[-0.3415,0.0],[-0.3082,0.0],[-0.2844,0.0],[-0.2678,0.0],[-0.257,0.0],[-0.2513,0.0]],"20":[[-55.6629,0.0],[-12.3732,0.0],[-5.3194,0.0],[-2.9666,0.0],[-1.9059,0.0],[-1.3396,0.0],[-1.0027,0.0],[-0.7865,0.0],[-0.64,0.0],[-0.5365,0.0],[-0.4612,0.0],[-0.4051,0.0],[-0.3625,0.0],[-0.33,0.0],[-0.305,0.0],[-0.2859,0.0],[-0.2716,0.0],[-0.2614,0.0],[-0.2545,0.0],[-0.2509,0.0]]},"sine":{"4":[[0.535,0.0],[0.7274,0.0],[1.3944,0.0],[5.4009,0.0]],"8":[[0.5098,0.0],[0.5546,0.0],[0.6494,0.0],[0.829,0.0],[1.1818,0.0],[1.9742,0.0],[4.3203,0.0],[17.8461,0.0]],"12":[[0.5045,0.0],[0.5246,0.0],[0.5634,0.0],[0.6266,0.0],[0.7244,0.0],[0.8758,0.0],[1.1179,0.0],[1.5293,0.0],[2.3009,0.0],[3.9994,0.0],[8.9817,0.0],[37.4888,0.0]],"16":[[0.5026,0.0],[0.514,0.0],[0.5354,0.0],[0.5684,0.0],[0.6158,0.0],[0.6819,0.0],[0.7738,0.0],[0.9025,0.0],[1.0872,0.0],[1.3613,0.0],[1.7896,0.0],[2.508,0.0],[3.8461,0.0],[6.7799,0.0],[15.3613,0.0],[64.2676,0.0]],"20":[[0.5017,0.0],[0.509,0.0],[0.5226,0.0],[0.5431,0.0],[0.5715,0.0],[0.6095,0.0],[0.6592,0.0],[0.7239,0.0],[0.8084,0.0],[0.9198,0.0],[1.0691,0.0],[1.2738,0.0],[1.5632,0.0],[1.9891,0.0],[2.6505,0.0],[3.7564,0.0],[5.8117,0.0],[10.311,0.0],[23.4519,0.0],[98.1453,0.0]]},"aho":{"4":[[-6.0433,0.0],[-0.83,0.0],[-0.4624,0.0],[-0.3441,0.0]],"8":[[-21.0954,0.0],[-2.8842,0.0],[-0.3636,0.0],[-0.3365,0.0],[-0.5898,-0.058],[-0.5898,0.058],[-0.8172,-0.2411],[-0.8172,0.2411]],"12":[[-41.3606,0.0],[-5.6935,0.0],[-2.0458,0.0],[-0.73,0.0],[-0.5393,0.0],[-0.3772,0.0],[-0.3481,0.0],[-0.3349,0.0],[-0.6889,0.221],[-0.6889,-0.221],[-0.5115,0.4716],[-0.5115,-0.4716]],"16":[[-92.6731,0.0],[-12.6718,0.0],[-4.5732,0.0],[-2.1843,0.0],[-0.6524,0.0],[-0.6212,0.0],[-0.4961,0.0],[-0.3885,0.0],[-0.3606,0.0],[-0.3431,0.0],[-0.3344,0.0],[-0.3109,0.0],[-0.7865,-0.2],[-0.7865,0.2],[-0.8779,-0.4722],[-0.8779,0.4722]],"20":[[-115.7429,0.0],[-16.0204,0.0],[-5.8892,0.0],[-2.8851,0.0],[-1.2611,0.0],[-0.5974,0.0],[-0.5066,0.0],[-0.4472,0.0],[-0.4142,0.0],[-0.3832,0.0],[-0.3621,0.0],[-0.3475,0.0],[-0.3383,0.0],[-0.3339,0.0],[-0.7648,0.0492],[-0.7648,-0.0492],[-0.9199,0.2831],[-0.9199,-0.2831],[-1.0112,0.5846],[-1.0112,-0.5846]]},"dw":{"4":[[0.3547,0.0],[0.3646,0.0],[0.4688,0.0],[4.4591,0.0]],"8":[[0.3328,0.0],[0.3767,0.0],[2.2632,0.0],[16.9534,0.0],[0.465,0.077],[0.465,-0.077],[0.5051,0.2635],[0.5051,-0.2635]],"12":[[0.3332,0.0],[0.3534,0.0],[0.3948,0.0],[0.5075,0.0],[0.5459,0.0],[2.4925,0.0],[9.2024,0.0],[158.4939,0.0],[0.5794,0.1995],[0.5794,-0.1995],[0.6018,0.4081],[0.6018,-0.4081]],"16":[[0.3333,0.0],[0.3405,0.0],[0.3556,0.0],[0.3821,0.0],[0.4268,0.0],[0.5183,0.0],[0.6778,0.0],[2.8123,0.0],[8.0568,0.0],[59.1922,0.0],[0.6383,-0.1466],[0.6383,0.1466],[0.6889,0.3278],[0.6889,-0.3278],[0.6967,-0.5551],[0.6967,0.5551]],"20":[[-1.419,0.0],[0.3333,0.0],[0.3403,0.0],[0.3526,0.0],[0.3721,0.0],[0.4014,0.0],[0.4465,0.0],[0.5307,0.0],[1.4562,0.0],[3.7817,0.0],[10.6689,0.0],[77.9408,0.0],[0.6365,-0.1063],[0.6365,0.1063],[0.7169,0.2457],[0.7169,-0.2457],[0.7596,-0.4269],[0.7596,0.4269],[0.765,0.6631],[0.765,-0.6631]]}};
const W15_COEF = {aho: [0.5,0.75,-2.625,20.8125,-241.2890625,3580.98046875,-63982.8134766,1329733.72705,-31448214.6928,833541603.263,-24478940702.8,789333316003,-2.77387769635e+13,1.05564665831e+15,-4.32681068354e+16,1.9008171976e+18,-8.91210175364e+19,4.44255088999e+21,-2.34646430681e+23,1.30915026105e+25,-7.69399985382e+26,4.75124077343e+28,-3.07579295113e+30,2.08301009434e+32,-1.47290492138e+34,1.08552296005e+36,-8.32483627531e+37,6.63329371112e+39,-5.4839243133e+41,4.69782420784e+43,-4.16502699806e+45,3.81734895502e+47,-3.61299554016e+49,3.52778001982e+51,-3.55023393767e+53,3.67917476478e+55,-3.92301600257e+57,4.30055097492e+59,-4.8432727833e+61,5.59961162001e+63,-6.64186377517e+65,8.07715625319e+67,-1.00646863922e+70,1.28429408835e+72,-1.67730490075e+74,2.24085871222e+76,-3.06093131234e+78,4.27287814796e+80,-6.0927765812e+82,8.87045954492e+84,-1.31804184041e+87,1.99796510697e+89,-3.08853507485e+91,4.86698406263e+93,-7.81543229859e+95,1.27844051221e+98,-2.12959346691e+100,3.61127834038e+102,-6.23214611884e+104,1.09419743747e+107,-1.95392812615e+109], dw: [0.5,-1,-4.5,-44.5,-626.625,-11031.375,-228885.5625,-5419808.0625,-143599409.602,-4201554300.74,-134484265594,-4.67553939774e+12,-1.75548559445e+14,-7.083907154e+15,-3.05939303113e+17,-1.40883060988e+19,-6.89399519513e+20,-3.57376631474e+22,-1.95698893566e+24,-1.12906706484e+26,-6.84654207831e+27,-4.35386691432e+29,-2.89759420479e+31,-2.01433762132e+33,-1.46013967537e+35,-1.10183076785e+37,-8.64241746982e+38,-7.03627481632e+40,-5.93835974107e+42,-5.18887349493e+44,-4.68882010851e+46,-4.37693667169e+48,-4.21651806937e+50,-4.1879505494e+52,-4.28473267638e+54,-4.51183446189e+56,-4.88587769292e+58,-5.43705038187e+60,-6.21303652802e+62,-7.28565382127e+64,-8.76145431771e+66,-1.07984023542e+69,-1.3632129476e+71,-1.76175633779e+73,-2.32956041502e+75,-3.15011520055e+77,-4.35402740285e+79,-6.14844210749e+81,-8.86652858705e+83,-1.30517899195e+86,-1.96035733794e+88,-3.00314936354e+90,-4.69061271612e+92,-7.46678858143e+94,-1.21097826898e+97,-2.00027278847e+99,-3.36395311962e+101,-5.75812288568e+103,-1.00288102309e+106,-1.77675317226e+108,-3.20103174389e+110]};

Viz.register('w15-borelplane', function (stage) {
  const ctl = Viz.controls(stage);
  let model = 'dw', M = 12, ncorr = 0;
  const N = 60, fact = [1];
  for (let k = 1; k <= N + 2; k++) fact.push(fact[k - 1] * k);
  const quartic = [1], sine = [1];
  for (let n = 0; n < N; n++) { quartic.push(-quartic[n] * (4 * n + 1) * (4 * n + 3) / (4 * (n + 1))); sine.push(sine[n] * 2 * (n + 0.5) * (n + 0.5) / (n + 1)); }
  const models = {
    quartic: {name: 'quartic integral (Week 13)', a: quartic, A: -0.25, what: 'the complex saddles φ = ±i',
      lead: k => Math.pow(-4, k) * fact[k - 1] / (Math.SQRT2 * Math.PI), corr: k => [quartic[1] / (4 * (k - 1)), quartic[2] / (16 * (k - 1) * (k - 2))]},
    sine: {name: 'pendulum integral', a: sine, A: 0.5, what: 'the saddle at the top of the potential',
      lead: k => Math.pow(2, k) * fact[k - 1] / Math.PI, corr: k => [-sine[1] / (2 * (k - 1)), sine[2] / (4 * (k - 1) * (k - 2))]},
    aho: {name: 'anharmonic oscillator', a: W15_COEF.aho, A: -1 / 3, what: 'the bounce at negative coupling',
      lead: k => -Math.sqrt(6) / Math.pow(Math.PI, 1.5) * Math.pow(-3, k) * Viz.gamma(k + 0.5), corr: k => [-95 / (72 * k), -20099 / (10368 * k * k)]},
    dw: {name: 'double well', a: W15_COEF.dw, A: 1 / 3, what: 'the instanton–anti-instanton pair, 2 × 1/6',
      lead: k => -Math.pow(3, k + 1) * fact[k] / Math.PI, corr: k => [-53 / (18 * k), -1277 / (648 * k * k)]}
  };
  const row = Viz.row(stage), A = Viz.el('div', {}, row), B = Viz.el('div', {}, row);
  const p = Viz.plot(A, {x: [-1.5, 1.5], y: [-1.08, 1.08], aspect: 0.72, pad: [8, 8, 8, 8], label: 'Poles of the Padé approximant of the Borel transform in the complex Borel plane'});
  const q = Viz.plot(B, {x: [2, 61], y: [0.6, 1.08], aspect: 0.72, label: 'Ratio of exact coefficients to the large-order prediction'});
  const out = Viz.readout(stage);
  p.draw = p => {
    const c = p.col, m = models[model], poles = W15_POLES[model][String(M)];
    p.cplane({xlabel: 'Re t', ylabel: 'Im t'});
    p.zigzag(m.A, 0, m.A > 0 ? 1.5 : -1.5, 0, {color: c.mut, width: 1});
    p.seg(0, 0, 1.5, 0, {color: c.c[1], width: m.A > 0 ? 1.2 : 2.5, dash: m.A > 0 ? [5, 4] : []});
    p.clipped(() => poles.forEach(z => p.cross(z[0], z[1], {color: c.c[2], r: 4.5})));
    p.dot(m.A, 0, {color: c.ink, r: 5});
    p.text('A = ' + (Math.abs(m.A) === 0.25 ? '−1/4' : m.A === 0.5 ? '1/2' : m.A > 0 ? '1/3' : '−1/3'), m.A, 0, {dy: 18, align: 'center', size: 12, halo: true});
    p.text(m.A > 0 ? 'singularity on the Laplace contour:' : 'Laplace contour free:', -1.45, -0.82, {size: 11, color: c.mut});
    p.text(m.A > 0 ? 'not Borel summable' : 'Borel summable', -1.45, -0.96, {size: 11, color: c.mut});
  };
  const ratio = (m, k) => { const cc = m.corr(k); let f = 1; for (let j = 0; j < ncorr; j++) f += cc[j]; return m.a[k] / (m.lead(k) * f); };
  q.draw = q => {
    const c = q.col, m = models[model], pts = [];
    for (let k = 4; k <= N; k++) pts.push([k, ratio(m, k)]);
    q.frame({xlabel: 'order k', ylabel: 'exact / predicted', italic: false, ny: 5});
    q.clipped(() => { q.seg(2, 1, 61, 1, {color: c.mut, width: 1.2, dash: [5, 4]}); q.line(pts, {color: c.c[1], width: 1}); pts.forEach(z => q.dot(z[0], z[1], {color: c.c[1], r: 2.8})); });
  };
  function update() {
    p.redraw(); q.redraw();
    const m = models[model], poles = W15_POLES[model][String(M)];
    let near = poles[0];
    poles.forEach(z => { if (Math.hypot(z[0], z[1]) < Math.hypot(near[0], near[1])) near = z; });
    out.textContent = m.name + ':  Padé [' + M + '/' + M + '] from ' + (2 * M + 1) + ' coefficients;  pole nearest to the origin at t = ' + near[0].toFixed(4) + (Math.abs(near[1]) > 1e-4 ? (near[1] > 0 ? ' + ' : ' − ') + Math.abs(near[1]).toFixed(4) + ' i' : '') +
      '   (exact branch point ' + m.A.toFixed(4) + ': ' + m.what + ')\nlarge-order prediction with ' + ncorr + ' correction' + (ncorr === 1 ? '' : 's') + ':  exact/predicted at k = 20: ' + ratio(m, 20).toFixed(6) + ',  at k = 60: ' + ratio(m, 60).toFixed(6);
  }
  Viz.select(ctl, {id: 'w15-model', label: 'series', value: model, options: Object.keys(models).map(k => [k, models[k].name])}, v => { model = v; update(); });
  Viz.slider(ctl, {id: 'w15-M', label: 'Padé order M', min: 4, max: 20, step: 4, value: M, fmt: v => String(v)}, v => { M = v; update(); });
  Viz.slider(ctl, {id: 'w15-corr', label: '1/k corrections', min: 0, max: 2, step: 1, value: ncorr, fmt: v => String(v)}, v => { ncorr = v; update(); });
  update();
});

// Week 16: the epsilon-expansion of the Ising exponents, raw and Borel summed with a conformal map
Viz.register('w16-eps', function (stage) {
  const ctl = Viz.controls(stage);
  // six-loop series of Kompaniets and Panzer (2017), converted to d = 4 - eps
  const series = {
    nu: {c: [2, -1 / 3, -0.46914 / 4, 0.99622 / 8, -4.9096 / 16, 30.440 / 32, -228.65 / 64], inv: true, y: [0.45, 1.25], ref: [[2, 1], [3, 0.62997]], name: 'ν', exact: {1: 0.62997, 2: 1}},
    eta: {c: [0, 0, 0.074074 / 4, 0.14952 / 8, -0.13326 / 16, 0.82101 / 32, -5.2014 / 64], inv: false, y: [-0.05, 0.4], ref: [[2, 0.25], [3, 0.036298]], name: 'η', exact: {1: 0.036298, 2: 0.25}}
  };
  let which = 'nu', L = 4, eps = 1;
  const a = 1 / 3, fact = [1, 1, 2, 6, 24, 120, 720];
  const binom = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return r; };
  function ucoef(c, L) {            // B(t) = sum c_k t^k/k! re-expanded in w, t = (4/a) w/(1-w)^2
    const u = new Array(L + 1).fill(0);
    for (let k = 0; k <= L; k++) for (let m = 0; k + m <= L; m++) u[k + m] += c[k] / fact[k] * Math.pow(4 / a, k) * (k === 0 ? (m === 0 ? 1 : 0) : binom(2 * k + m - 1, m));
    return u;
  }
  function resum(c, L, e) {
    const u = ucoef(c, L), n = 1500, h = 45 / n;
    let s = 0;
    for (let i = 0; i <= n; i++) {
      const t = i * h, r = Math.sqrt(1 + a * e * t), w = (r - 1) / (r + 1);
      let f = 0, pw = 1;
      for (let j = 0; j <= L; j++) { f += u[j] * pw; pw *= w; }
      s += f * Math.exp(-t) * (i === 0 || i === n ? 0.5 : 1);
    }
    return s * h;
  }
  const partial = (c, L, e) => { let s = 0, pw = 1; for (let k = 0; k <= L; k++) { s += c[k] * pw; pw *= e; } return s; };
  const p = Viz.plot(stage, {x: [2, 4], y: [0.45, 1.25], aspect: 0.5, maxWidth: 640, label: 'Critical exponent against dimension: partial sum and Borel sum'});
  const out = Viz.readout(stage);
  p.draw = p => {
    const c = p.col, S = series[which], f = v => (S.inv ? 1 / v : v);
    p.y = S.y.slice();
    p.frame({xlabel: 'dimension d = 4 − ε', ylabel: S.name, italic: false});
    const raw = [], sum = [];
    for (let i = 0; i <= 100; i++) {
      const d = 2 + 0.02 * i, e = 4 - d, ps = partial(S.c, L, e);
      raw.push(S.inv && ps < 0.2 ? null : [d, f(ps)]);
      sum.push([d, f(resum(S.c, L, e))]);
    }
    p.clipped(() => {
      for (let l = 1; l <= 6; l++) if (l !== L) p.fn(d => { const v = partial(S.c, l, 4 - d); return S.inv && v < 0.2 ? NaN : f(v); }, {color: c.grid, width: 1.2, n: 100});
      p.seg(4 - eps, p.y[0], 4 - eps, p.y[1], {color: c.mut, width: 1, dash: [3, 4]});
      p.line(raw, {color: c.c[2], width: 2, dash: [6, 4]});
      p.line(sum, {color: c.c[1], width: 3});
    });
    S.ref.forEach(r => p.dot(r[0], r[1], {hollow: true, r: 5.5}));
    p.legend([['Borel sum, order ' + L, c.c[1]], ['partial sum, order ' + L, c.c[2], [6, 4]], ['other partial sums', c.grid]]);
  };
  function update() {
    p.redraw();
    const S = series[which], f = v => (S.inv ? 1 / v : v), d = 4 - eps;
    out.textContent = S.name + ' at d = ' + d.toFixed(2) + ' (ε = ' + eps.toFixed(2) + '), order ' + L + ':   partial sum ' + f(partial(S.c, L, eps)).toFixed(4) + '    Borel sum ' + f(resum(S.c, L, eps)).toFixed(4) +
      (Math.abs(eps - 1) < 0.011 ? '    conformal bootstrap ' + S.exact[1] : Math.abs(eps - 2) < 0.011 ? '    exact ' + S.exact[2] : '') +
      '\nsize of the last term kept: ' + Math.abs(S.c[L] * Math.pow(eps, L)).toFixed(4) + '   (terms stop decreasing near order 1/(aε) = ' + (3 / Math.max(eps, 0.01)).toFixed(1) + ')';
  }
  Viz.select(ctl, {id: 'w16-which', label: 'exponent', value: which, options: [['nu', 'ν (correlation length)'], ['eta', 'η (anomalous dimension)']]}, v => { which = v; update(); });
  Viz.slider(ctl, {id: 'w16-L', label: 'order', min: 1, max: 6, step: 1, value: L, fmt: v => String(v)}, v => { L = v; update(); });
  Viz.slider(ctl, {id: 'w16-epsv', label: 'ε', min: 0, max: 2, step: 0.01, value: eps}, v => { eps = v; update(); });
  update();
});
