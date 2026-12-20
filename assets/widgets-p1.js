/* Interactive figures of Part I. Each is registered under the id used by \widget{id} in the LaTeX source. */

// Week 1: the i-epsilon regulator in time and in frequency
Viz.register('w1-ieps', function (stage) {
  const C = Viz.C, ctl = Viz.controls(stage);
  let D = 0.75, le = -0.5;
  const row = Viz.row(stage), a = Viz.el('div', {}, row), b = Viz.el('div', {}, row);
  const p = Viz.plot(a, {x: [-3, 3], y: [-6, 12], aspect: 0.74, label: 'Real and imaginary parts of the regulated Wightman function against time'});
  const q = Viz.plot(b, {x: [-1, 6], y: [-1.5, 4], aspect: 0.74, label: 'Its Fourier transform, the spectral density, against frequency'});
  const out = Viz.readout(stage);
  p.draw = p => {
    const eps = Math.pow(10, le), re = [], im = [];
    for (let i = 0; i <= 1200; i++) {
      const t = -3 + 6 * i / 1200, f = C.pow([eps, t], -2 * D);
      re.push([t, f[0]]);
      im.push([t, f[1]]);
    }
    p.frame({xlabel: 't'});
    p.clipped(() => { p.line(re, {color: p.col.c[1]}); p.line(im, {color: p.col.c[2], dash: [5, 4]}); });
    p.legend([['Re (ε + it)^(−2Δ)', p.col.c[1]], ['Im', p.col.c[2], [5, 4]]]);
  };
  q.draw = q => {
    const eps = Math.pow(10, le), g = 1 / Viz.gamma(2 * D), lim = [], reg = [];
    for (let i = 1; i <= 600; i++) {
      const w = 6 * i / 600, r = g * Math.pow(w, 2 * D - 1);
      lim.push([w, r]);
      reg.push([w, r * Math.exp(-eps * w)]);
    }
    q.frame({xlabel: 'ω'});
    q.clipped(() => {
      q.seg(-1, 0, 0, 0, {color: q.col.c[1], width: 2.5});
      q.line(lim, {color: q.col.mut, width: 1.5, dash: [2, 4]});
      q.line(reg, {color: q.col.c[1], width: 2.5});
    });
    q.legend([['ρ(ω) e^(−εω)', q.col.c[1]], ['ε → 0', q.col.mut, [2, 4]]]);
    out.textContent = 'ε = ' + eps.toFixed(3) + '   peak at t = 0: ε^(−2Δ) = ' + Math.pow(eps, -2 * D).toPrecision(3) + '   ' +
      (D > 0 ? 'ρ ≥ 0: allowed by unitarity' : D === 0 ? 'Δ = 0: the identity operator, ρ = δ(ω)' : 'ρ < 0: no positive-norm Hilbert space');
  };
  const both = () => { p.redraw(); q.redraw(); };
  Viz.slider(ctl, {id: 'w1-ieps-delta', label: 'Δ', min: -0.4, max: 1.5, step: 0.01, value: D}, v => { D = v; both(); });
  Viz.slider(ctl, {id: 'w1-ieps-eps', label: 'log₁₀ ε', min: -2, max: 0, step: 0.01, value: le}, v => { le = v; both(); });
  both();
});

// Week 2: operator orderings of a four-point function
Viz.register('w2-orderings', function (stage) {
  const ctl = Viz.controls(stage);
  let a = 0.35, t2 = 0.5, left1 = true, left3 = true, D = 0.6;
  const row = Viz.row(stage), A = Viz.el('div', {}, row), B = Viz.el('div', {}, row);
  const p = Viz.plot(A, {x: [-0.7, 1.7], y: [-0.25, 1.75], aspect: 0.84, pad: [10, 10, 10, 10], label: 'Spacetime diagram: drag the operator phi 2'});
  const q = Viz.plot(B, {x: [-1.4, 1.4], y: [-0.25, 1.75], aspect: 0.84, pad: [10, 10, 10, 10], label: 'Complex tau 2 plane with branch points and continuation path'});
  const out = Viz.readout(stage);
  const sub = n => 'φ' + '₁₂₃₄'[n - 1];
  p.draw = p => {
    const c = p.col;
    p.cplane({xlabel: 'x', ylabel: 't'});
    [[0, 0], [1, 0]].forEach(o => {
      p.seg(o[0], 0, o[0] + 2, 2, {color: c.mut, width: 1, dash: [4, 4]});
      p.seg(o[0], 0, o[0] - 2, 2, {color: c.mut, width: 1, dash: [4, 4]});
    });
    p.seg(a, 0, a, t2, {color: c.c[1], width: 2});
    p.dot(0, 0); p.dot(1, 0); p.dot(a, t2, {color: c.c[1], r: 6.5});
    p.text(sub(1), 0, 0, {dy: 14, align: 'center'}); p.text(sub(3), 1, 0, {dy: 14, align: 'center'});
    p.text(sub(2) + '  (drag)', a, t2, {dx: 11, dy: -9, halo: true});
    p.text(sub(4) + ' → ∞', 1.68, 0.22, {align: 'right', size: 11, color: c.mut});
  };
  q.draw = q => {
    const c = q.col, b1 = a, b3 = 1 - a;
    q.cplane({xlabel: 'Re τ₂', ylabel: 'Im τ₂ = t₂'});
    q.cross(0, b1, {color: c.c[8]}); q.cross(0, b3, {color: c.c[8]});
    q.text('lightcone of ' + sub(1), 0, b1, {dx: 9, dy: b1 <= b3 ? 11 : -11, size: 11, color: c.mut, halo: true});
    q.text('lightcone of ' + sub(3), 0, b3, {dx: 9, dy: b3 < b1 ? 11 : -11, size: 11, color: c.mut, halo: true});
    // sides: +1 = pass on the right (phi2 to the left of that operator)
    const lo = b1 <= b3 ? {h: b1, s: left1 ? 1 : -1} : {h: b3, s: left3 ? 1 : -1};
    const hi = b1 <= b3 ? {h: b3, s: left3 ? 1 : -1} : {h: b1, s: left1 ? 1 : -1};
    const X = 0.85;
    let path;
    if (t2 <= hi.h || hi.s === lo.s) path = [[lo.s * X, 0], [lo.s * X, t2], [0, t2]];
    else { const ym = (lo.h + hi.h) / 2; path = [[lo.s * X, 0], [lo.s * X, ym], [hi.s * X, ym], [hi.s * X, t2], [0, t2]]; }
    q.line(path, {color: c.c[1], width: 2.2});
    q.headAt([[path[0][0], 0], [path[0][0], Math.min(t2, lo.h) * 0.6 + 0.02]], 1, {color: c.c[1]});
    q.dot(path[0][0], 0, {color: c.c[1]});
    q.dot(0, t2, {hollow: true, color: c.c[1], r: 5.5});
    q.text('Euclidean start', path[0][0], 0, {dy: 14, align: 'center', size: 11, color: c.mut});
  };
  function report() {
    const z = a - t2, zb = a + t2, tl1 = z < 0, tl3 = zb > 1;
    const ph = (timelike, left) => !timelike ? 0 : (left ? -1 : 1);       // phase = exp(i pi Delta * ph)
    const p1 = ph(tl1, left1), p3 = ph(tl3, left3);
    const m1 = Math.pow(Math.abs(z * zb), -D), m3 = Math.pow(Math.abs((1 - z) * (1 - zb)), -D);
    const re = m1 * Math.cos(Math.PI * D * p1) + 1 + m3 * Math.cos(Math.PI * D * p3);
    const im = m1 * Math.sin(Math.PI * D * p1) + m3 * Math.sin(Math.PI * D * p3);
    const order = left1 && left3 ? '2 1 3 4' : !left1 && !left3 ? '1 3 2 4' : left3 ? '1 2 3 4' : '3 2 1 4';
    const name = v => v === 0 ? '1' : v < 0 ? 'e^(−iπΔ)' : 'e^(+iπΔ)';
    const sheet = tl1 && tl3 ? (left1 === left3 ? 'boundary value of the Euclidean sheet' : 'second sheet: z̄ has gone around 1') :
      (tl1 || tl3 ? 'one lightcone' : 'no lightcone') + ' crossed: still on the Euclidean sheet';
    out.textContent = 'ordering ⟨φ' + order.split(' ').join(' φ') + '⟩     z = ' + z.toFixed(2) + '   z̄ = ' + zb.toFixed(2) +
      '\nphase of the (12) term: ' + name(p1) + '     phase of the (23) term: ' + name(p3) +
      '\nG = ' + re.toFixed(3) + (im < 0 ? ' − ' : ' + ') + Math.abs(im).toFixed(3) + ' i     ' + sheet;
  }
  const all = () => { p.redraw(); q.redraw(); report(); };
  Viz.check(ctl, {id: 'w2-left1', label: 'φ₂ to the left of φ₁', checked: true}, v => { left1 = v; all(); });
  Viz.check(ctl, {id: 'w2-left3', label: 'φ₂ to the left of φ₃', checked: true}, v => { left3 = v; all(); });
  Viz.slider(ctl, {id: 'w2-delta', label: 'Δ', min: 0.1, max: 2, step: 0.01, value: D}, v => { D = v; report(); });
  p.drag([{at: () => [a, t2], set: (x, y) => { a = Math.max(0.05, Math.min(0.95, x)); t2 = Math.max(0, Math.min(1.7, y)); q.redraw(); report(); }}]);
  all();
});

// Week 3: spectral density of a conformal two-point function and the unitarity bound
Viz.register('w3-unitarity', function (stage) {
  const ctl = Viz.controls(stage);
  let d = 4, D = 1.6;
  const row = Viz.row(stage), A = Viz.el('div', {}, row), B = Viz.el('div', {}, row);
  const p = Viz.plot(A, {x: [0, 3], y: [-3, 6], aspect: 0.74, label: 'Spectral density against invariant mass'});
  const q = Viz.plot(B, {x: [-2.4, 4], y: [-1.4, 1.8], aspect: 0.74, label: 'Sign of the coefficient C against the scaling dimension'});
  const out = Viz.readout(stage);
  const rg = x => { const g = Viz.gamma(x); return isFinite(g) ? 1 / g : 0; };
  const coef = x => rg(x - (d - 2) / 2) * rg(x);          // C_Delta without its positive prefactor
  p.draw = p => {
    const c = coef(D), s = Math.abs(c) < 1e-9 ? 0 : Math.sign(c), pts = [];
    for (let i = 1; i <= 500; i++) { const M = 3 * i / 500; pts.push([M, s * Math.pow(M, 2 * D - d)]); }
    p.frame({xlabel: 'M = √(−p²)'});
    p.clipped(() => p.line(pts, {color: s < 0 ? p.col.c[8] : p.col.c[1], width: 2.5}));
    p.legend([['sign(C) · M^(2Δ−d)', s < 0 ? p.col.c[8] : p.col.c[1]]]);
  };
  q.draw = q => {
    const b = (d - 2) / 2, pts = [];
    for (let i = 0; i <= 800; i++) { const x = -2.4 + 6.4 * i / 800; pts.push([x, coef(x)]); }
    q.frame({xlabel: 'Δ'});
    q.clipped(() => {
      q.fill([[b, -1.4], [4, -1.4], [4, 1.8], [b, 1.8]], {color: q.col.c[3], alpha: 0.12});
      q.seg(-2.4, 0, 4, 0, {color: q.col.mut, width: 1});
      q.line(pts, {color: q.col.c[1], width: 2});
    });
    q.text('allowed: Δ ≥ (d−2)/2', Math.min(3.9, b + 0.1), 1.6, {size: 11, color: q.col.mut});
    q.dot(0, 0, {r: 4, color: q.col.c[3]});
    q.dot(D, coef(D), {r: 6, color: q.col.ink});
  };
  function report() {
    const b = (d - 2) / 2, c = coef(D), ex = 2 * D - d;
    let v;
    if (Math.abs(D) < 0.006) v = 'allowed: the identity operator, density ∝ δ(p)';
    else if (Math.abs(D - b) < 0.006) v = 'allowed: a free massless field, density ∝ δ(p²) θ(p⁰)';
    else if (D > b) v = 'allowed: positive and integrable';
    else if (c < 0) v = 'forbidden: the density is negative';
    else v = 'forbidden: positive, but not integrable at the lightcone (exponent of −p² is ' + (ex / 2).toFixed(2) + ' ≤ −1)';
    out.textContent = 'd = ' + d + '   Δ = ' + D.toFixed(2) + '   bound (d−2)/2 = ' + b.toFixed(1) + '\n' + v;
  }
  const all = () => { p.redraw(); q.redraw(); report(); };
  Viz.select(ctl, {id: 'w3-d', label: 'spacetime dimension d', value: '4', options: [['2', '2'], ['3', '3'], ['4', '4'], ['6', '6']]}, v => { d = +v; all(); });
  Viz.slider(ctl, {id: 'w3-delta', label: 'Δ', min: -2, max: 3.9, step: 0.01, value: D}, v => { D = v; all(); });
  all();
});

// Week 4: why an exponent above 2 pi / beta is impossible
Viz.register('w4-chaos', function (stage) {
  const ctl = Viz.controls(stage);
  let L = 1.25, le = -2.5;
  const p = Viz.plot(stage, {x: [0, 6.5], y: [-Math.PI / 2, Math.PI / 2], aspect: 0.36, pad: [58, 14, 12, 38],
    label: 'Modulus of the trial function over the strip of width beta over two'});
  const out = Viz.readout(stage);
  const hex = (h, a) => { const n = parseInt(h.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; };
  p.draw = p => {
    const e1 = Math.pow(10, le), ctx = p.ctx, nx = 180, ny = 44;
    const x0 = p.X(0), x1 = p.X(6.5), y0 = p.Y(Math.PI / 2), y1 = p.Y(-Math.PI / 2), dx = (x1 - x0) / nx, dy = (y1 - y0) / ny;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const T = 6.5 * (i + 0.5) / nx, th = Math.PI / 2 - Math.PI * (j + 0.5) / ny, dev = e1 * Math.exp(L * T);
      const m = Math.sqrt(1 - 2 * dev * Math.cos(L * th) + dev * dev);
      const a = Math.min(0.85, Math.abs(Math.log(m)) * 3.2);
      ctx.fillStyle = hex(m > 1 ? p.col.c[8] : p.col.c[1], a.toFixed(3));
      ctx.fillRect(x0 + i * dx, y0 + j * dy, dx + 0.6, dy + 0.6);
    }
    p.frame({grid: false, xlabel: 'Re 2πt/β', yticks: [-Math.PI / 2, 0, Math.PI / 2], yfmt: v => v === 0 ? '0' : (v > 0 ? '+β/4' : '−β/4'), ylabel: ''});
    p.text('Im t', 6, p.pad[2] + 8, {px: true, size: 11.5, italic: true});
    const Tm = Math.log(0.3 / e1) / L;
    if (Tm < 6.5) { p.seg(Tm, -Math.PI / 2, Tm, Math.PI / 2, {color: p.col.ink, width: 1, dash: [4, 4]}); p.text('deviation = 0.3', Tm, 0, {dx: -6, align: 'right', size: 11, halo: true}); }
    p.legend([['|f| < 1', p.col.c[1]], ['|f| > 1: bound violated', p.col.c[8]]], true);
    const edge = Math.sqrt(1 - 0.2 * Math.cos(L * Math.PI / 2) + 0.01);
    out.textContent = 'λ = ' + L.toFixed(2) + ' × 2π/β     on the edge, when the deviation is 0.1:  |f| = ' + edge.toFixed(4) +
      (edge > 1.0000001 ? '  > 1, not allowed' : '  ≤ 1, allowed');
  };
  Viz.slider(ctl, {id: 'w4-lambda', label: 'λ β / 2π', min: 0.4, max: 1.8, step: 0.01, value: L}, v => { L = v; p.redraw(); });
  Viz.slider(ctl, {id: 'w4-eps', label: 'log₁₀ ε₁', min: -4, max: -1, step: 0.05, value: le}, v => { le = v; p.redraw(); });
  p.redraw();
});
