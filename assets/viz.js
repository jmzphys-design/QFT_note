/* Viz: small helpers for the interactive figures (canvas 2D, theme-aware, resize-aware).
   A figure is registered with Viz.register(id, (stage) => { ... }) and started by notes.js.

   const p = Viz.plot(stage, {x:[-2,2], y:[-1,1], aspect:0.6, label:'...'});
   p.draw = p => { p.frame({xlabel:'t'}); p.fn(Math.sin, {color:p.col.c[1]}); };  p.redraw();           */
(function () {
  'use strict';
  const A = window.AQFT = window.AQFT || {};
  A.widgets = A.widgets || {};
  const V = window.Viz = {};
  const plots = new Set();

  V.register = (id, fn) => { A.widgets[id] = fn; };

  V.el = function (tag, attrs, parent) {
    const e = document.createElement(tag);
    for (const k in (attrs || {})) {
      if (k === 'text') e.textContent = attrs[k];
      else if (k === 'class') e.className = attrs[k];
      else e.setAttribute(k, attrs[k]);
    }
    if (parent) parent.appendChild(e);
    return e;
  };

  V.colors = function (el) {
    const cs = getComputedStyle(el || document.body), g = n => cs.getPropertyValue(n).trim();
    const c = [null];
    for (let i = 1; i <= 8; i++) c.push(g('--f-c' + i));
    return {ink: g('--f-ink'), mut: g('--f-mut'), grid: g('--f-grid'), bg: g('--f-bg'), accent: g('--accent'), c};
  };

  // ---------- controls (every control gets a stable id)
  V.controls = stage => V.el('div', {class: 'viz-controls'}, stage);
  V.slider = function (parent, o, oninput) {
    const wrap = V.el('label', {class: 'viz-slider', for: o.id}, parent);
    V.el('span', {text: o.label}, wrap);
    const inp = V.el('input', {type: 'range', id: o.id, min: o.min, max: o.max, step: o.step || 'any', value: o.value}, wrap);
    const out = V.el('output', {class: 'viz-value', for: o.id}, wrap);
    const fmt = o.fmt || (v => v.toFixed(2));
    const show = () => { out.textContent = fmt(+inp.value); };
    inp.addEventListener('input', () => { show(); oninput(+inp.value); });
    show();
    return {get value() { return +inp.value; }, set(v) { inp.value = v; show(); }, input: inp};
  };
  V.button = function (parent, o, onclick) {
    const b = V.el('button', {type: 'button', class: 'viz-btn', id: o.id, text: o.label}, parent);
    b.addEventListener('click', () => onclick(b));
    return b;
  };
  V.select = function (parent, o, onchange) {
    const wrap = V.el('label', {class: 'viz-select', for: o.id}, parent);
    V.el('span', {text: o.label}, wrap);
    const sel = V.el('select', {id: o.id}, wrap);
    o.options.forEach(([v, t]) => { const op = V.el('option', {value: v, text: t}, sel); if (v === o.value) op.selected = true; });
    sel.addEventListener('change', () => onchange(sel.value));
    return sel;
  };
  V.check = function (parent, o, onchange) {
    const wrap = V.el('label', {class: 'viz-check', for: o.id}, parent);
    const inp = V.el('input', {type: 'checkbox', id: o.id}, wrap);
    inp.checked = !!o.checked;
    V.el('span', {text: o.label}, wrap);
    inp.addEventListener('change', () => onchange(inp.checked));
    return inp;
  };
  V.readout = stage => V.el('div', {class: 'viz-readout', 'aria-live': 'polite'}, stage);
  V.row = stage => V.el('div', {class: 'viz-row'}, stage);

  V.ticks = function (a, b, n) {
    const span = b - a, raw = span / (n || 5), mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 2.5, 5, 10].map(s => s * mag).find(s => s >= raw * 0.999) || raw;
    const out = [];
    for (let t = Math.ceil(a / step - 1e-9) * step; t <= b + 1e-9 * span; t += step) out.push(Math.abs(t) < step * 1e-9 ? 0 : t);
    return out;
  };
  V.fmt = v => (Math.abs(v) >= 1e4 || (Math.abs(v) < 1e-3 && v !== 0)) ? v.toExponential(0) : String(+v.toFixed(4));

  // ---------- plot on a canvas
  V.plot = function (stage, o) {
    const cv = V.el('canvas', {class: 'viz-canvas', role: 'img', 'aria-label': o.label || 'interactive plot'}, stage);
    const ctx = cv.getContext('2d');
    const p = {cv, ctx, x: o.x.slice(), y: o.y.slice(), pad: o.pad || [46, 14, 12, 36], W: 600, H: 360,
      col: V.colors(stage), draw: null, hoverPt: null};
    const UI = '"IBM Plex Sans", system-ui, sans-serif', SERIF = '"Source Serif 4", Georgia, serif';
    let d = 1;

    function size() {
      const w = Math.max(220, Math.floor(stage.clientWidth - 2 * parseFloat(getComputedStyle(stage).paddingLeft || 0)) || 600);
      const cw = o.maxWidth ? Math.min(w, o.maxWidth) : w;
      p.W = cv.parentElement !== stage ? Math.max(200, Math.floor(cv.parentElement.clientWidth)) : cw;
      p.H = Math.round(p.W * (o.aspect || 0.6));
      d = Math.min(window.devicePixelRatio || 1, 2.5);
      cv.width = Math.round(p.W * d);
      cv.height = Math.round(p.H * d);
      cv.style.height = p.H + 'px';
      if (o.maxWidth) cv.style.maxWidth = o.maxWidth + 'px';
    }
    p.X = x => p.pad[0] + (x - p.x[0]) / (p.x[1] - p.x[0]) * (p.W - p.pad[0] - p.pad[1]);
    p.Y = y => p.H - p.pad[3] - (y - p.y[0]) / (p.y[1] - p.y[0]) * (p.H - p.pad[2] - p.pad[3]);
    p.ix = px => p.x[0] + (px - p.pad[0]) / (p.W - p.pad[0] - p.pad[1]) * (p.x[1] - p.x[0]);
    p.iy = py => p.y[0] + (p.H - p.pad[3] - py) / (p.H - p.pad[2] - p.pad[3]) * (p.y[1] - p.y[0]);
    p.clear = function () {
      ctx.setTransform(d, 0, 0, d, 0, 0);
      ctx.clearRect(0, 0, p.W, p.H);
      p.col = V.colors(stage);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
    };
    function style(s, fill) {
      s = s || {};
      ctx.globalAlpha = s.alpha == null ? 1 : s.alpha;
      ctx.lineWidth = s.width || 2;
      ctx.setLineDash(s.dash || []);
      const col = s.color || p.col.ink;
      if (fill) ctx.fillStyle = col; else ctx.strokeStyle = col;
    }
    p.clipped = function (fn) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(p.pad[0], p.pad[2], p.W - p.pad[0] - p.pad[1], p.H - p.pad[2] - p.pad[3]);
      ctx.clip();
      fn();
      ctx.restore();
    };
    p.text = function (str, x, y, s) {
      s = s || {};
      ctx.save();
      ctx.globalAlpha = 1;
      ctx.font = (s.italic ? 'italic ' : '') + (s.bold ? '600 ' : '') + (s.size || 12) + 'px ' + (s.serif || s.italic ? SERIF : UI);
      ctx.fillStyle = s.color || p.col.ink;
      ctx.textAlign = s.align || 'left';
      ctx.textBaseline = s.base || 'middle';
      const px = (s.px ? x : p.X(x)) + (s.dx || 0), py = (s.px ? y : p.Y(y)) + (s.dy || 0);
      if (s.halo) { ctx.lineWidth = 4; ctx.strokeStyle = p.col.bg; ctx.strokeText(str, px, py); }
      ctx.fillText(str, px, py);
      ctx.restore();
    };
    // boxed axes with ticks
    p.frame = function (f) {
      f = f || {};
      const xt = f.xticks || V.ticks(p.x[0], p.x[1], f.nx || 6), yt = f.yticks || V.ticks(p.y[0], p.y[1], f.ny || 5);
      const x0 = p.pad[0], x1 = p.W - p.pad[1], y0 = p.H - p.pad[3], y1 = p.pad[2];
      ctx.save();
      ctx.lineWidth = 1;
      ctx.setLineDash([]);
      if (f.grid !== false) {
        ctx.strokeStyle = p.col.grid;
        ctx.beginPath();
        xt.forEach(t => { ctx.moveTo(p.X(t), y0); ctx.lineTo(p.X(t), y1); });
        yt.forEach(t => { ctx.moveTo(x0, p.Y(t)); ctx.lineTo(x1, p.Y(t)); });
        ctx.stroke();
      }
      ctx.strokeStyle = p.col.mut;
      ctx.beginPath();
      ctx.moveTo(x0, y1); ctx.lineTo(x0, y0); ctx.lineTo(x1, y0);
      ctx.stroke();
      ctx.restore();
      const tf = f.fmt || V.fmt;
      xt.forEach(t => p.text((f.xfmt || tf)(t), p.X(t), y0 + 6, {px: true, align: 'center', base: 'top', size: 11, color: p.col.mut}));
      yt.forEach(t => p.text((f.yfmt || tf)(t), x0 - 6, p.Y(t), {px: true, align: 'right', size: 11, color: p.col.mut}));
      if (f.xlabel) p.text(f.xlabel, (x0 + x1) / 2, p.H - 4, {px: true, align: 'center', base: 'bottom', size: 12, italic: f.italic !== false});
      if (f.ylabel) p.text(f.ylabel, x0 + 6, y1 + 2, {px: true, base: 'top', size: 12, italic: f.italic !== false});
    };
    // axes through the origin, for complex planes and spacetime diagrams
    p.cplane = function (f) {
      f = f || {};
      ctx.save();
      ctx.lineWidth = 1;
      ctx.setLineDash([]);
      ctx.strokeStyle = p.col.mut;
      ctx.beginPath();
      ctx.moveTo(p.X(p.x[0]), p.Y(0)); ctx.lineTo(p.X(p.x[1]), p.Y(0));
      ctx.moveTo(p.X(0), p.Y(p.y[0])); ctx.lineTo(p.X(0), p.Y(p.y[1]));
      ctx.stroke();
      ctx.restore();
      if (f.xlabel) p.text(f.xlabel, p.X(p.x[1]) - 4, p.Y(0) - 9, {px: true, align: 'right', size: 12, italic: true});
      if (f.ylabel) p.text(f.ylabel, p.X(0) + 7, p.Y(p.y[1]) + 9, {px: true, size: 12, italic: true});
    };
    p.line = function (pts, s) {
      style(s);
      ctx.beginPath();
      let pen = false;
      for (const q of pts) {
        if (!q || !isFinite(q[0]) || !isFinite(q[1])) { pen = false; continue; }
        const X = p.X(q[0]), Y = Math.max(-1e4, Math.min(1e4, p.Y(q[1])));
        if (pen) ctx.lineTo(X, Y); else ctx.moveTo(X, Y);
        pen = true;
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.setLineDash([]);
    };
    p.fn = function (f, s) {
      s = s || {};
      const n = s.n || 400, a = s.from == null ? p.x[0] : s.from, b = s.to == null ? p.x[1] : s.to, pts = [];
      for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n; pts.push([x, f(x)]); }
      p.line(pts, s);
    };
    p.fill = function (pts, s) {
      style(s, true);
      ctx.beginPath();
      pts.forEach((q, i) => { if (i) ctx.lineTo(p.X(q[0]), p.Y(q[1])); else ctx.moveTo(p.X(q[0]), p.Y(q[1])); });
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    };
    p.seg = (x0, y0, x1, y1, s) => p.line([[x0, y0], [x1, y1]], s);
    p.dot = function (x, y, s) {
      s = s || {};
      const r = s.r || 4.5;
      ctx.save();
      ctx.beginPath();
      ctx.arc(p.X(x), p.Y(y), r, 0, 2 * Math.PI);
      ctx.fillStyle = s.hollow ? p.col.bg : (s.color || p.col.ink);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = s.hollow ? (s.color || p.col.ink) : p.col.bg;
      ctx.stroke();
      ctx.restore();
    };
    p.cross = function (x, y, s) {
      s = s || {};
      const r = s.r || 5, X = p.X(x), Y = p.Y(y);
      ctx.save();
      ctx.lineWidth = 2;
      ctx.strokeStyle = s.color || p.col.ink;
      ctx.beginPath();
      ctx.moveTo(X - r, Y - r); ctx.lineTo(X + r, Y + r); ctx.moveTo(X - r, Y + r); ctx.lineTo(X + r, Y - r);
      ctx.stroke();
      ctx.restore();
    };
    p.arrow = function (x0, y0, x1, y1, s) {
      s = s || {};
      p.seg(x0, y0, x1, y1, s);
      const X0 = p.X(x0), Y0 = p.Y(y0), X1 = p.X(x1), Y1 = p.Y(y1), a = Math.atan2(Y1 - Y0, X1 - X0), h = s.head || 8;
      ctx.save();
      ctx.fillStyle = s.color || p.col.ink;
      ctx.beginPath();
      ctx.moveTo(X1, Y1);
      ctx.lineTo(X1 - h * Math.cos(a - 0.4), Y1 - h * Math.sin(a - 0.4));
      ctx.lineTo(X1 - h * Math.cos(a + 0.4), Y1 - h * Math.sin(a + 0.4));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };
    // arrow head in the middle of a polyline (direction of a contour)
    p.headAt = function (pts, frac, s) {
      const i = Math.max(1, Math.min(pts.length - 1, Math.round(frac * (pts.length - 1))));
      const a = pts[i - 1], b = pts[i];
      if (!a || !b) return;
      const X0 = p.X(a[0]), Y0 = p.Y(a[1]), X1 = p.X(b[0]), Y1 = p.Y(b[1]), ang = Math.atan2(Y1 - Y0, X1 - X0), h = 9;
      ctx.save();
      ctx.fillStyle = (s && s.color) || p.col.ink;
      ctx.beginPath();
      ctx.moveTo(X1 + 3 * Math.cos(ang), Y1 + 3 * Math.sin(ang));
      ctx.lineTo(X1 - h * Math.cos(ang - 0.45), Y1 - h * Math.sin(ang - 0.45));
      ctx.lineTo(X1 - h * Math.cos(ang + 0.45), Y1 - h * Math.sin(ang + 0.45));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };
    // zigzag line: a branch cut
    p.zigzag = function (x0, y0, x1, y1, s) {
      const X0 = p.X(x0), Y0 = p.Y(y0), X1 = p.X(x1), Y1 = p.Y(y1), L = Math.hypot(X1 - X0, Y1 - Y0);
      const n = Math.max(2, Math.round(L / 7)), ux = (X1 - X0) / L, uy = (Y1 - Y0) / L;
      style(Object.assign({width: 1.5}, s));
      ctx.beginPath();
      ctx.moveTo(X0, Y0);
      for (let i = 1; i <= n; i++) {
        const t = L * (i - 0.5) / n, a = (i % 2 ? 3 : -3);
        ctx.lineTo(X0 + ux * t - uy * a, Y0 + uy * t + ux * a);
      }
      ctx.lineTo(X1, Y1);
      ctx.stroke();
      ctx.globalAlpha = 1;
    };
    // legend: [[label, color, dash], ...] drawn at the top right; left=true and bottom=true move it
    p.legend = function (items, left, bottom) {
      items.forEach((it, i) => {
        const y = bottom ? p.H - p.pad[3] - 12 - 16 * (items.length - 1 - i) : p.pad[2] + 10 + 16 * i;
        const x = left ? p.pad[0] + 12 : p.W - p.pad[1] - 12;
        ctx.save();
        ctx.lineWidth = 2;
        ctx.strokeStyle = it[1];
        ctx.setLineDash(it[2] || []);
        ctx.beginPath();
        ctx.moveTo(left ? x : x - 22, y); ctx.lineTo(left ? x + 22 : x, y);
        ctx.stroke();
        ctx.restore();
        p.text(it[0], left ? x + 28 : x - 28, y, {px: true, align: left ? 'left' : 'right', size: 11.5, halo: true});
      });
    };
    p.redraw = function () {
      if (!p.draw || !cv.isConnected) return;
      p.clear();
      p.draw(p);
      if (p.hoverPt && p.hoverFn) {
        const [hx, hy] = p.hoverPt;
        ctx.save();
        ctx.lineWidth = 1;
        ctx.strokeStyle = p.col.mut;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(p.X(hx), p.pad[2]); ctx.lineTo(p.X(hx), p.H - p.pad[3]);
        ctx.moveTo(p.pad[0], p.Y(hy)); ctx.lineTo(p.W - p.pad[1], p.Y(hy));
        ctx.stroke();
        ctx.restore();
      }
    };
    const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * p.W / r.width, (e.clientY - r.top) * p.H / r.height]; };
    // draggable handles: [{at: () => [x, y], set: (x, y) => {...}}]
    p.drag = function (handles) {
      cv.classList.add('draggable');
      let active = null;
      cv.addEventListener('pointerdown', e => {
        const [mx, my] = pos(e);
        let best = 26;
        handles.forEach(h => {
          const q = h.at(), dist = Math.hypot(p.X(q[0]) - mx, p.Y(q[1]) - my);
          if (dist < best) { best = dist; active = h; }
        });
        if (active) { cv.setPointerCapture(e.pointerId); e.preventDefault(); }
      });
      cv.addEventListener('pointermove', e => {
        if (!active) return;
        const [mx, my] = pos(e);
        active.set(Math.max(p.x[0], Math.min(p.x[1], p.ix(mx))), Math.max(p.y[0], Math.min(p.y[1], p.iy(my))));
        p.redraw();
      });
      const up = () => { active = null; };
      cv.addEventListener('pointerup', up);
      cv.addEventListener('pointercancel', up);
    };
    // hover read-out: fn(x, y) returns the text to show, or null
    p.hover = function (fn, out) {
      p.hoverFn = fn;
      cv.addEventListener('pointermove', e => {
        const [mx, my] = pos(e), x = p.ix(mx), y = p.iy(my);
        if (x < p.x[0] || x > p.x[1] || y < p.y[0] || y > p.y[1]) return;
        p.hoverPt = [x, y];
        const t = fn(x, y);
        if (out && t != null) out.textContent = t;
        p.redraw();
      });
      cv.addEventListener('pointerleave', () => { p.hoverPt = null; p.redraw(); });
    };

    size();
    plots.add(p);
    if ('ResizeObserver' in window) {
      let w0 = stage.clientWidth;
      new ResizeObserver(() => {
        if (!cv.isConnected) { plots.delete(p); return; }
        if (Math.abs(stage.clientWidth - w0) < 2) return;
        w0 = stage.clientWidth;
        size();
        p.redraw();
      }).observe(stage);
    }
    return p;
  };

  if (A.onTheme) A.onTheme(() => plots.forEach(p => { if (p.cv.isConnected) p.redraw(); else plots.delete(p); }));
  else document.addEventListener('DOMContentLoaded', () => A.onTheme && A.onTheme(() => plots.forEach(p => p.redraw())));

  // ---------- animation loop that only runs while the figure is on screen
  V.loop = function (stage, step) {
    let on = false, vis = false, raf = 0, last = 0;
    const frame = t => {
      raf = 0;
      if (!on || !vis || !stage.isConnected) return;
      const dt = Math.min(0.05, (t - last) / 1000 || 0.016);
      last = t;
      step(dt);
      raf = requestAnimationFrame(frame);
    };
    const kick = () => { if (on && vis && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { vis = es[es.length - 1].isIntersecting; kick(); }).observe(stage);
    else vis = true;
    return {start() { on = true; kick(); }, stop() { on = false; }, get running() { return on; }};
  };
  V.calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- special functions
  V.gamma = function (x) {          // Lanczos approximation, real x
    if (x < 0.5) return Math.PI / (Math.sin(Math.PI * x) * V.gamma(1 - x));
    x -= 1;
    const g = 7, c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
      -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    let a = c[0];
    for (let i = 1; i < g + 2; i++) a += c[i] / (x + i);
    const t = x + g + 0.5;
    return Math.sqrt(2 * Math.PI) * Math.pow(t, x + 0.5) * Math.exp(-t) * a;
  };

  // ---------- complex numbers as [re, im]
  V.C = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1]],
    sub: (a, b) => [a[0] - b[0], a[1] - b[1]],
    mul: (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]],
    div: (a, b) => { const q = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / q, (a[1] * b[0] - a[0] * b[1]) / q]; },
    scale: (a, k) => [a[0] * k, a[1] * k],
    conj: a => [a[0], -a[1]],
    abs: a => Math.hypot(a[0], a[1]),
    arg: a => Math.atan2(a[1], a[0]),
    exp: a => { const e = Math.exp(a[0]); return [e * Math.cos(a[1]), e * Math.sin(a[1])]; },
    log: a => [Math.log(Math.hypot(a[0], a[1])), Math.atan2(a[1], a[0])],
    pow: (a, s) => { const r = Math.pow(Math.hypot(a[0], a[1]), s), t = s * Math.atan2(a[1], a[0]); return [r * Math.cos(t), r * Math.sin(t)]; },
    sqrt: a => V.C.pow(a, 0.5),
    polar: (r, t) => [r * Math.cos(t), r * Math.sin(t)],
    sinh: a => [Math.sinh(a[0]) * Math.cos(a[1]), Math.cosh(a[0]) * Math.sin(a[1])],
    cosh: a => [Math.cosh(a[0]) * Math.cos(a[1]), Math.sinh(a[0]) * Math.sin(a[1])]
  };
})();
