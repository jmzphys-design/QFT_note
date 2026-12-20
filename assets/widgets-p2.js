/* Interactive figures of Part II. Each is registered under the id used by \widget{id} in the LaTeX source. */

// Week 5: block spins in a running Monte Carlo simulation (Wolff clusters, square lattice)
Viz.register('w5-blockspin', function (stage) {
  const L = 162, N = L * L, KC = 0.5 * Math.log(1 + Math.SQRT2);
  const ctl = Viz.controls(stage);
  const grid = Viz.el('div', {class: 'viz-row', style: 'grid-template-columns:repeat(3,1fr)'}, stage);
  const sizes = [L, L / 3, L / 9], cvs = sizes.map((n, k) => {
    const cell = Viz.el('div', {}, grid);
    const c = Viz.el('canvas', {width: n, height: n, role: 'img', 'aria-label': ['Spin configuration', 'After one block-spin step', 'After two block-spin steps'][k],
      style: 'display:block;width:100%;image-rendering:pixelated;border:1px solid var(--rule)'}, cell);
    Viz.el('div', {class: 'viz-readout', text: ['original, 162 × 162', 'blocked once, 54 × 54', 'blocked twice, 18 × 18'][k], style: 'margin:.3rem 0 0;min-height:0'}, cell);
    return c;
  });
  const out = Viz.readout(stage);
  let s = new Int8Array(N), ratio = 1.0;
  const stack = new Int32Array(N);
  const init = () => { for (let i = 0; i < N; i++) s[i] = Math.random() < 0.5 ? 1 : -1; };
  function cluster(p) {
    const i0 = (Math.random() * N) | 0, s0 = s[i0];
    let top = 0, n = 1;
    s[i0] = -s0; stack[top++] = i0;
    while (top) {
      const a = stack[--top], x = a % L, y = (a / L) | 0;
      const nb = [y * L + (x + 1) % L, y * L + (x + L - 1) % L, ((y + 1) % L) * L + x, ((y + L - 1) % L) * L + x];
      for (let k = 0; k < 4; k++) { const b = nb[k]; if (s[b] === s0 && Math.random() < p) { s[b] = -s0; stack[top++] = b; n++; } }
    }
    return n;
  }
  function blockOf(a, n) {            // majority rule on 3x3 blocks
    const m = n / 3, o = new Int8Array(m * m);
    for (let Y = 0; Y < m; Y++) for (let X = 0; X < m; X++) {
      let t = 0;
      for (let dy = 0; dy < 3; dy++) for (let dx = 0; dx < 3; dx++) t += a[(3 * Y + dy) * n + 3 * X + dx];
      o[Y * m + X] = t > 0 ? 1 : -1;
    }
    return o;
  }
  function paint(c, a, n, rgb) {
    const ctx = c.getContext('2d'), img = ctx.createImageData(n, n), d = img.data;
    let mag = 0;
    for (let i = 0; i < n * n; i++) { mag += a[i]; if (a[i] > 0) { d[4 * i] = rgb[0]; d[4 * i + 1] = rgb[1]; d[4 * i + 2] = rgb[2]; d[4 * i + 3] = 255; } }
    ctx.putImageData(img, 0, 0);
    return Math.abs(mag) / (n * n);
  }
  function draw() {
    const h = Viz.colors(stage).c[1], v = parseInt(h.slice(1), 16), rgb = [v >> 16, (v >> 8) & 255, v & 255];
    const b1 = blockOf(s, L), b2 = blockOf(b1, L / 3);
    const m = [paint(cvs[0], s, L, rgb), paint(cvs[1], b1, L / 3, rgb), paint(cvs[2], b2, L / 9, rgb)];
    out.textContent = 'T / Tc = ' + ratio.toFixed(2) + '    K = ' + (KC / ratio).toFixed(3) + '  (Kc = 0.441)\n|magnetization| per spin:  ' +
      m[0].toFixed(2) + '  →  ' + m[1].toFixed(2) + '  →  ' + m[2].toFixed(2) +
      (ratio < 0.97 ? '    blocking flows toward order' : ratio > 1.03 ? '    blocking flows toward disorder' : '    near the fixed point');
  }
  function step() {
    const p = 1 - Math.exp(-2 * KC / ratio);
    let n = 0, k = 0;
    while (n < N / 3 && k < 400) { n += cluster(p); k++; }
    draw();
  }
  const loop = Viz.loop(stage, step);
  Viz.slider(ctl, {id: 'w5-temp', label: 'T / Tc', min: 0.6, max: 1.6, step: 0.01, value: ratio}, v => { ratio = v; if (!loop.running) draw(); });
  const btn = Viz.button(ctl, {id: 'w5-run', label: 'Pause'}, b => {
    if (loop.running) { loop.stop(); b.textContent = 'Run'; } else { loop.start(); b.textContent = 'Pause'; }
  });
  Viz.button(ctl, {id: 'w5-reset', label: 'Restart from random spins'}, () => { init(); draw(); });
  init();
  for (let k = 0; k < 60; k++) cluster(1 - Math.exp(-2 * KC));
  draw();
  if (Viz.calm()) btn.textContent = 'Run'; else loop.start();
  if (window.AQFT && AQFT.onTheme) AQFT.onTheme(() => { if (stage.isConnected) draw(); });
});

// Week 6: find the exponents by data collapse (linear parametric equation of state, 3d Ising values)
Viz.register('w6-collapse', function (stage) {
  const B0 = 0.3265, D0 = 4.789, G0 = B0 * D0, b2 = (D0 - 3) / ((D0 - 1) * (1 - 2 * B0));
  const temps = [0.01, 0.03, 0.09, -0.01, -0.03, -0.09];
  const data = temps.map(t => {                       // each curve: [h, M] along the isotherm
    const pts = [], lo = t > 0 ? 0.004 : 1 / Math.sqrt(b2) + 1e-4, hi = t > 0 ? 1 / Math.sqrt(b2) - 1e-4 : 0.9995;
    for (let i = 0; i <= 160; i++) {
      const th = lo + (hi - lo) * (t > 0 ? Math.pow(i / 160, 1.5) : 1 - Math.pow(1 - i / 160, 1.5));
      const R = Math.abs(t) / Math.abs(1 - b2 * th * th);
      pts.push([Math.pow(R, G0) * th * (1 - th * th), Math.pow(R, B0) * th]);
    }
    return {t, pts: pts.filter(q => q[0] > 1e-7 && q[0] < 0.2)};
  });
  const ctl = Viz.controls(stage);
  let be = 0.5, ga = 1.5;
  const row = Viz.row(stage), A = Viz.el('div', {}, row), B = Viz.el('div', {}, row);
  const p = Viz.plot(A, {x: [-6, -0.7], y: [-1.6, 0], aspect: 0.8, label: 'Magnetization isotherms, logarithmic axes'});
  const q = Viz.plot(B, {x: [-3.5, 4], y: [-0.8, 1.6], aspect: 0.8, label: 'The same isotherms in scaled variables'});
  const out = Viz.readout(stage);
  const lg = Math.log10, col = (c, t) => t > 0 ? c.c[1] : c.c[2];
  const alpha = t => ({0.01: 1, 0.03: 0.7, 0.09: 0.45})[Math.abs(t)];
  p.draw = p => {
    p.frame({xlabel: 'log₁₀ h', ylabel: 'log₁₀ M'});
    p.clipped(() => data.forEach(d => p.line(d.pts.map(v => [lg(v[0]), lg(v[1])]), {color: col(p.col, d.t), alpha: alpha(d.t)})));
    p.legend([['t > 0', p.col.c[1]], ['t < 0', p.col.c[2]]], false, true);
  };
  const scaled = d => d.pts.map(v => [lg(v[0]) - ga * lg(Math.abs(d.t)), lg(v[1]) - be * lg(Math.abs(d.t))]);
  function spread() {                                   // rms distance between curves of the same sign of t
    let s = 0, n = 0;
    [1, -1].forEach(sg => {
      const cs = data.filter(d => d.t * sg > 0).map(scaled);
      const at = (c, x) => { for (let i = 1; i < c.length; i++) if (c[i - 1][0] <= x && x <= c[i][0]) return c[i - 1][1] + (c[i][1] - c[i - 1][1]) * (x - c[i - 1][0]) / (c[i][0] - c[i - 1][0]); return null; };
      for (let x = -3; x <= 3.5; x += 0.25) {
        const ys = cs.map(c => at(c, x)).filter(v => v !== null);
        if (ys.length < 2) continue;
        const m = ys.reduce((a, v) => a + v, 0) / ys.length;
        ys.forEach(v => { s += (v - m) * (v - m); n++; });
      }
    });
    return n ? Math.sqrt(s / n) : NaN;
  }
  q.draw = q => {
    q.frame({xlabel: 'log₁₀ ( h / |t|^βδ )', ylabel: 'log₁₀ ( M / |t|^β )'});
    q.clipped(() => data.forEach(d => q.line(scaled(d), {color: col(q.col, d.t), alpha: alpha(d.t)})));
    const s = spread();
    out.textContent = 'β = ' + be.toFixed(3) + '   βδ = ' + ga.toFixed(3) + '   δ = ' + (ga / be).toFixed(2) +
      '\nspread between curves: ' + s.toFixed(4) + (s < 0.004 ? '   collapsed' : s < 0.02 ? '   close' : '   not collapsed');
  };
  const sb = Viz.slider(ctl, {id: 'w6-beta', label: 'β', min: 0.1, max: 0.7, step: 0.0005, value: be, fmt: v => v.toFixed(3)}, v => { be = v; q.redraw(); });
  const sg = Viz.slider(ctl, {id: 'w6-gap', label: 'βδ', min: 1, max: 2.2, step: 0.0005, value: ga, fmt: v => v.toFixed(3)}, v => { ga = v; q.redraw(); });
  Viz.button(ctl, {id: 'w6-mf', label: 'Mean-field values'}, () => { be = 0.5; ga = 1.5; sb.set(be); sg.set(ga); q.redraw(); });
  Viz.button(ctl, {id: 'w6-show', label: 'Show the answer'}, () => { be = B0; ga = G0; sb.set(be); sg.set(ga); q.redraw(); });
  p.redraw(); q.redraw();
});

// shared: draw flow lines of a planar vector field f(x, y) -> [dx, dy] with direction arrows
function aqftFlow(p, f, seeds, style) {
  const sx = p.x[1] - p.x[0], sy = p.y[1] - p.y[0];
  const unit = (x, y) => { const v = f(x, y), n = Math.hypot(v[0] / sx, v[1] / sy); return n < 1e-9 ? null : [v[0] / (n * sx), v[1] / (n * sy)]; };
  seeds.forEach(s => {
    [1, -1].forEach(dir => {
      let x = s[0], y = s[1];
      const pts = [[x, y]];
      for (let i = 0; i < 260; i++) {
        const k1 = unit(x, y); if (!k1) break;
        const h = 0.008 * dir, xm = x + 0.5 * h * k1[0] * sx, ym = y + 0.5 * h * k1[1] * sy, k2 = unit(xm, ym); if (!k2) break;
        x += h * k2[0] * sx; y += h * k2[1] * sy;
        if (x < p.x[0] || x > p.x[1] || y < p.y[0] || y > p.y[1]) break;
        pts.push([x, y]);
      }
      if (dir < 0) pts.reverse();
      if (pts.length > 4) { p.line(pts, style); if (pts.length > 30) p.headAt(pts, 0.55, style); }
    });
  });
}

// Week 7: the Wilson-Fisher fixed point as a function of dimension
Viz.register('w7-wf', function (stage) {
  const ctl = Viz.controls(stage);
  let d = 3.4;
  const p = Viz.plot(stage, {x: [-0.016, 0.036], y: [-0.11, 0.11], aspect: 0.62, maxWidth: 640, label: 'Renormalization group flows in the plane of u and t'});
  const out = Viz.readout(stage);
  p.draw = p => {
    const e = 4 - d, c = p.col;
    const f = (u, t) => [e * u - t * t - 16 * t * u - 72 * u * u, 2 * t - 4 * t * t - 24 * t * u - 96 * u * u];
    p.clipped(() => p.fill([[-0.016, -0.11], [0, -0.11], [0, 0.11], [-0.016, 0.11]], {color: c.mut, alpha: 0.12}));
    p.frame({xlabel: 'u', ylabel: 't', nx: 5, grid: false});
    const seeds = [];
    for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) seeds.push([-0.013 + 0.0058 * i, -0.095 + 0.038 * j]);
    p.clipped(() => aqftFlow(p, f, seeds, {color: c.mut, width: 1.1}));
    // Wilson-Fisher point by Newton iteration from the first-order estimate
    let u = e / 72, t = 48 * u * u;
    for (let k = 0; k < 30; k++) {
      const F = f(u, t), a = e - 16 * t - 144 * u, b = -2 * t - 16 * u, cc = -24 * t - 192 * u, dd = 2 - 8 * t - 24 * u, det = a * dd - b * cc;
      u -= (F[0] * dd - F[1] * b) / det; t -= (a * F[1] - cc * F[0]) / det;
    }
    p.dot(0, 0, {color: c.ink, hollow: e > 0, r: 5.5}); p.text('G', 0, 0, {dx: -9, dy: -11, align: 'right', bold: true, halo: true});
    if (Math.abs(e) > 0.01 && u > p.x[0] && u < p.x[1]) { p.dot(u, t, {color: c.c[1], r: 6}); p.text('WF', u, t, {dx: 9, dy: -11, bold: true, halo: true}); }
    p.text('u < 0: unstable Hamiltonian', -0.0155, -0.1, {size: 11, color: c.mut});
    const yt = 2 - 24 * u - 8 * t;
    out.textContent = 'd = ' + d.toFixed(2) + '   ε = ' + e.toFixed(2) + '   u* = ' + u.toFixed(4) + '   (ε/72 = ' + (e / 72).toFixed(4) + ')' +
      (e > 0 ? '\nat WF:  y_t ≈ ' + yt.toFixed(3) + '   ν ≈ ' + (1 / yt).toFixed(3) + '   (first order: ½ + ε/12 = ' + (0.5 + e / 12).toFixed(3) + ')'
             : '\nd ≥ 4: the Gaussian fixed point controls the transition, ν = ½');
  };
  Viz.slider(ctl, {id: 'w7-d', label: 'dimension d', min: 3, max: 5, step: 0.01, value: d}, v => { d = v; p.redraw(); });
  p.redraw();
});

// Week 8: Heisenberg versus cubic fixed point
Viz.register('w8-cubic', function (stage) {
  const ctl = Viz.controls(stage);
  let n = 3;
  const p = Viz.plot(stage, {x: [-0.008, 0.032], y: [-0.024, 0.03], aspect: 0.7, maxWidth: 620, label: 'Flows in the plane of the isotropic and cubic quartic couplings'});
  const out = Viz.readout(stage);
  p.draw = p => {
    const c = p.col, f = (u, v) => [u - 8 * (n + 8) * u * u - 48 * u * v, v - 96 * u * v - 72 * v * v];
    p.clipped(() => {
      p.fill([[0, 0], [0.032, -0.032], [0.032, -0.024], [-0.008, -0.024], [-0.008, 0]].concat(n >= 1 ? [] : []), {color: c.mut, alpha: 0.14});
      p.fill([[0, 0], [0.024 / n, -0.024], [-0.008, -0.024], [-0.008, 0.008 * n], [0, 0]], {color: c.mut, alpha: 0.14});
      p.fill([[0, 0], [-0.008, 0.008 * n], [-0.008, 0.03], [-0.03 / n, 0.03]], {color: c.mut, alpha: 0.0});
      p.fill([[0, 0], [-0.03, 0.03], [-0.008, 0.03], [-0.008, 0.008]], {color: c.mut, alpha: 0.14});
    });
    p.frame({xlabel: 'u', ylabel: 'v', grid: false, nx: 4});
    const seeds = [];
    for (let i = 0; i < 9; i++) for (let j = 0; j < 8; j++) seeds.push([-0.006 + 0.0045 * i, -0.021 + 0.007 * j]);
    p.clipped(() => aqftFlow(p, f, seeds, {color: c.mut, width: 1.1}));
    const pts = [['G', 0, 0], ['I', 0, 1 / 72], ['H', 1 / (8 * (n + 8)), 0], ['C', 1 / (24 * n), (n - 4) / (72 * n)]];
    const stable = Math.abs(n - 4) < 0.02 ? '' : (n < 4 ? 'H' : 'C');
    pts.forEach(q => { p.dot(q[1], q[2], {color: q[0] === stable ? c.c[1] : c.ink, hollow: q[0] !== stable, r: 5.5}); p.text(q[0], q[1], q[2], {dx: 8, dy: -10, bold: true, halo: true}); });
    out.textContent = 'n = ' + n.toFixed(1) + '   eigenvalue of v at H: ' + ((n - 4) / (n + 8)).toFixed(3) + ' ε    at C: ' + ((4 - n) / (3 * n)).toFixed(3) + ' ε\n' +
      (stable === 'H' ? 'Heisenberg point stable: rotational symmetry emerges at the critical point' : stable === 'C' ? 'cubic point stable: a different universality class' : 'n = 4: the two fixed points coincide');
  };
  Viz.slider(ctl, {id: 'w8-n', label: 'components n', min: 1, max: 8, step: 0.1, value: n, fmt: v => v.toFixed(1)}, v => { n = v; p.redraw(); });
  p.redraw();
});
