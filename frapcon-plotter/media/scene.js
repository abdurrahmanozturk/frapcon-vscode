// Grafiği çizim parçalarına (çizgi, çokgen, yazı) çevirir; ekran, PNG, SVG, PDF ve GIF aynı parçalardan üretilir.
(() => {
const { TEXT, INFERNO, VIRIDIS, label, g } = typeof module === 'object' ? require('./core.js') : globalThis.core;
const RUN_COLORS = ['#2a78d6', '#eb6834', '#2e9e5b', '#8a4fc4', '#c43c5e', '#555555'];
const DASHES = [[], [7, 3], [2, 3], [7, 3, 2, 3]];
const GRID = '#e6e6e6', INK = '#222222', LIMIT = '#c43c5e';

const rgb = hex => [1, 3, 5].map(k => parseInt(hex.slice(k, k + 2), 16));
const mix = (a, b, t) => '#' + rgb(a).map((c, k) => Math.round(c + (rgb(b)[k] - c) * t).toString(16).padStart(2, '0')).join('');
function color(map, t) {
  const p = Math.min(Math.max(t, 0), 1) * (map.length - 1), k = Math.min(Math.floor(p), map.length - 2);
  return mix(map[k], map[k + 1], p - k);
}
const textWidth = (s, size) => s.length * size * 0.56;

function wrap(text, width) {
  const out = [''];
  for (let word of text.split(/\s+/)) {
    if (out.at(-1) && out.at(-1).length + 1 + word.length > width) out.push('');
    else if (out.at(-1)) out[out.length - 1] += ' ';
    while (word.length > width) { out[out.length - 1] += word.slice(0, width); word = word.slice(width); out.push(''); }
    out[out.length - 1] += word;
  }
  return out;
}

/** [değer, yazı] çiftleri. */
function linearTicks(lo, hi, count, integer) {
  const rough = (hi - lo) / count, ten = 10 ** Math.floor(Math.log10(rough));
  let step = [1, 2, 2.5, 5, 10].map(k => k * ten).find(s => s >= rough * 0.999);
  if (integer) step = Math.max(1, Math.ceil(step));
  const digits = Math.min(Math.max(6, Math.ceil(Math.log10(Math.max(Math.abs(lo), Math.abs(hi)) / step)) + 2), 12);
  const out = [];
  for (let k = Math.ceil(lo / step - 1e-9); k * step <= hi + step * 1e-9; k++) out.push([k * step, g(k * step, digits)]);
  return out;
}

function decades(lo, hi, most) {
  const from = Math.ceil(Math.log10(lo) - 1e-9), to = Math.floor(Math.log10(hi) + 1e-9);
  const stride = Math.max(1, Math.ceil((to - from + 1) / most)), out = [];
  for (let e = from; e <= to; e += stride) out.push(Number(`1e${e}`));
  return out;
}

/** f: değer -> eksen konumu, back: tersi. thresh varsa sıfırın çevresi doğrusal kalan simetrik log. */
function axisScale(kind, thresh) {
  if (kind === 'log') return {
    f: Math.log10, back: u => 10 ** u,
    ticks(lo, hi, n) {
      const tens = decades(lo, hi, n);
      const all = tens.length > 2 ? tens : decades(lo / 10, hi, n).flatMap(d => [1, 2, 5].map(k => k * d)).filter(v => v >= lo && v <= hi);
      return all.length > 2 ? all.map(v => [v, g(v)]) : linearTicks(lo, hi, n);
    },
  };
  if (kind === 'symlog') return {
    f: v => Math.abs(v) <= thresh ? v / thresh : Math.sign(v) * (1 + Math.log10(Math.abs(v) / thresh)),
    back: u => Math.abs(u) <= 1 ? u * thresh : Math.sign(u) * thresh * 10 ** (Math.abs(u) - 1),
    ticks(lo, hi, n) {
      const side = decades(thresh, Math.max(Math.abs(lo), Math.abs(hi), thresh), Math.max(2, n / 2));
      const all = [...side.map(v => -v).reverse(), 0, ...side].filter(v => v >= lo && v <= hi);
      return all.length > 2 ? all.map(v => [v, g(v)]) : linearTicks(lo, hi, n);
    },
  };
  return { f: v => v, back: u => u, ticks: linearTicks };
}

function range(values) {
  let lo = Infinity, hi = -Infinity;
  for (const v of values) if (Number.isFinite(v)) { if (v < lo) lo = v; if (v > hi) hi = v; }
  return lo <= hi ? [lo, hi] : null;
}
function padded([lo, hi]) {
  const pad = (hi - lo) * 0.05 || Math.abs(hi) * 0.05 || 1;
  return [lo - pad, hi + pad];
}

/** Seçilen grafiği çizer; mode, TEXT'teki "modes" sırasıdır.
 *  o.runs: ilki ana koşu, ötekiler üstüne çizilir (3B ve ısı haritası yalnız ana koşu); o.delta ise differences() sonucu.
 *  o.hidden: gizlenen eksenel düğümler. o.limit: yatay çizginin Y değeri. o.power: {xs, ys, label} sağ eksene çizilir.
 *  o.view: yakınlaştırılmış eksen aralığı {x: [..], y: [..]}. o.cam: 3B bakış açısı {elev, azim, zoom}. */
function scene(o) {
  const { W, H, mode, y, x, step, lang, hidden = new Set(), power, delta, excluded = [] } = o;
  let { limit = null } = o;
  const t = TEXT[lang], main = o.runs[0], shapes = [];
  const day = main.data[1][step], at = d => t.at.replace('{:g}', g(d));
  const name = (delta ? 'Δ ' : '') + label(main.labels[y], lang);
  const title = mode < 2 ? [name] : [name, at(day)];
  const runs = o.runs.filter(r => r.data[y] && (mode || r.data[x]));
  const named = runs.length > 1 || !!delta;
  const { naxn, nmesh } = main;
  const all = range((function* () { for (const r of mode < 4 ? runs : [main]) yield* r.data[y]; })());

  const line = (pts, stroke, width = 1, more) => shapes.push({ t: 'line', pts, stroke, width, dash: [], ...more });
  const poly = (pts, fill, stroke, more) => shapes.push({ t: 'poly', pts, fill, stroke, width: 0.4, ...more });
  const text = (s, tx, ty, more) => shapes.push({ t: 'text', s, x: tx, y: ty, size: 12, anchor: 'start', fill: INK, rotate: 0, ...more });
  const box = (l, r, top, b) => [[l, top], [r, top], [r, b], [l, b]];
  const done = more => ({ W, H, shapes, title: title.join(', '), lines: [], legend: [], ...more });

  poly(box(0, W, 0, H), '#ffffff');
  if (mode === 4) return done(surface());

  // --- çizgiler ---
  const lines = [], nodes = mode === 1 || mode === 3 ? Math.max(...runs.map(r => r.naxn)) : 0;
  const nodeColor = k => color(VIRIDIS, nodes > 1 ? 0.9 * k / (nodes - 1) : 0);
  if (mode < 4) runs.forEach((run, r) => {
    const w = run.data[y], days = run.data[1], n = run.naxn;
    let s = step;  // öteki koşuda güne en yakın adım
    if (r) { s = 0; days.forEach((d, k) => { if (Math.abs(d - day) < Math.abs(days[s] - day)) s = k; }); }
    const when = mode >= 2 && runs.length > 1 && !delta ? at(days[s]) : '';
    const add = (xs, ys, what, stroke, visible, marker) => lines.push({
      xs: Array.from(xs), ys: Array.from(ys), stroke, visible, marker, dash: DASHES[r % DASHES.length],
      tip: [named ? run.name : '', what].filter(Boolean).join(' - '),  // bilgi kutusu ve CSV başlığı
    });
    const count = m => Array.from({ length: m }, (_, k) => k + 1);
    if (mode === 0) return add(run.data[x], w, when, RUN_COLORS[r % 6], true, 2);
    if (mode === 2) return add(count(n), w.subarray(s * n, s * n + n), when, RUN_COLORS[r % 6], true, 3);
    for (let k = 0; k < n; k++) {
      const node = `${t.axial} ${k + 1}`, m = run.nmesh;
      const [xs, ys] = mode === 1 ? [days, Array.from(days, (_, q) => w[q * n + k])]
        : [count(m), count(m).map(q => w[(s * m + q - 1) * n + k])];
      add(xs, ys, when ? `${node}, ${when}` : node, nodeColor(k), !hidden.has(k), 0);
    }
  });
  const shown = lines.filter(l => l.visible);

  // --- eksen aralıkları --- (2. gruptan sonra adımlar arasında eksen sabit kalır)
  let yr = mode === 5 ? null : mode >= 2 ? all : range((function* () { for (const l of shown) yield* l.ys; })());
  const nonzero = range((function* () { for (const r of runs) for (const v of r.data[y]) if (v) yield Math.abs(v); })());
  const log = o.log && mode < 4 && nonzero && all[0] < all[1];
  const scale = !log ? axisScale() : all[0] > 0 ? axisScale('log') : axisScale('symlog', Math.max(nonzero[0], nonzero[1] * 1e-6));
  if (log && all[0] > 0 && limit !== null && limit <= 0) limit = null;  // log eksende yeri yok
  if (mode >= 4) limit = null;
  if (limit !== null) yr = yr ? [Math.min(yr[0], limit), Math.max(yr[1], limit)] : [limit, limit];
  yr = mode === 5 ? [0.5, naxn + 0.5] : padded((yr ?? [0, 1]).map(scale.f));
  let xr = mode === 5 ? [0.5, nmesh + 0.5] : padded(range((function* () { for (const l of shown) yield* l.xs; })()) ?? [0, 1]);
  if (o.view) { xr = o.view.x; yr = o.view.y; }
  const yTicks = mode === 5 ? linearTicks(...yr, 10, true) : scale.ticks(...yr.map(scale.back), Math.max(3, Math.round(H / 60)));
  const powerRange = power && padded(range(power.ys) ?? [0, 1]);
  const powerTicks = power ? linearTicks(...powerRange, 6) : [];

  // --- yerleşim ---
  const wide = ticks => Math.max(20, ...ticks.map(k => textWidth(k[1], 12)));
  const keys = [];
  if (nodes) for (let k = 0; k < nodes; k++) keys.push({ node: k, texts: [`${t.axial} ${k + 1}`], stroke: nodeColor(k), dash: [] });
  if (nodes && named) runs.forEach((r, k) => keys.push({ texts: wrap(r.name, 30), stroke: '#555555', dash: DASHES[k % 4] }));
  if (!nodes && named) for (const l of lines) keys.push({ texts: wrap(l.tip, 30), stroke: l.stroke, dash: l.dash });
  const pick = nodes ? t.pick.split('\n') : [];
  const legendWidth = keys.length ? 34 + Math.max(...keys.flatMap(k => k.texts).map(s => textWidth(s, 11)), ...pick.map(s => textWidth(s, 9) - 28)) : 0;
  const L = 34 + wide(yTicks), T = 14 + 19 * title.length, B = H - 46;
  const powerWidth = power ? wide(powerTicks) + 34 : 0;
  const R = Math.max(L + 80, W - 14 - powerWidth - legendWidth - (mode === 5 ? 80 : 0));
  const X = v => L + (v - xr[0]) / (xr[1] - xr[0]) * (R - L), Yu = u => B - (u - yr[0]) / (yr[1] - yr[0]) * (B - T);
  const Y = v => Yu(scale.f(v));
  const xName = [mode === 0 ? label(main.labels[x], lang) : '', label(main.labels[1], lang), t.axial, t.radial_long, '', t.radial_long][mode];
  const yName = mode === 5 ? t.axial : name;
  const mid = (L + R) / 2, clip = { clip: [L, T, R - L, B - T] };

  title.forEach((s, k) => text(s, mid, 20 + 19 * k, { size: 14, anchor: 'middle' }));
  text(xName, mid, H - 10, { anchor: 'middle', size: Math.min(12, (W - 20) / (xName.length * 0.56)) });
  text(yName, 15, (T + B) / 2, { anchor: 'middle', rotate: -90 });
  const xTicks = linearTicks(...xr, Math.max(3, Math.round((R - L) / 80)), mode > 1);
  for (const [v, s] of xTicks) {
    if (mode !== 5) line([[X(v), T], [X(v), B]], GRID);
    line([[X(v), B], [X(v), B + 4]], INK);
    text(s, X(v), B + 17, { anchor: 'middle' });
  }
  for (const [v, s] of yTicks) {
    if (mode !== 5) line([[L, Y(v)], [R, Y(v)]], GRID);
    line([[L - 4, Y(v)], [L, Y(v)]], INK);
    text(s, L - 7, Y(v) + 4, { anchor: 'end' });
  }

  if (mode === 5) {
    const w = main.data[y].subarray(step * nmesh * naxn, (step + 1) * nmesh * naxn);
    const part = v => all && all[1] > all[0] ? (v - all[0]) / (all[1] - all[0]) : 0;
    for (let i = 0; i < nmesh; i++) for (let k = 0; k < naxn; k++) {
      const v = w[i * naxn + k];
      if (Number.isFinite(v)) poly(box(X(i + 0.5), X(i + 1.5), Yu(k + 1.5), Yu(k + 0.5)), color(INFERNO, part(v)), null, { ...clip, crisp: true });
    }
    if (all) {
      const l = R + 14, r = R + 28, [lo, hi] = all[0] < all[1] ? all : padded(all), h = (B - T) / 64;
      for (let k = 0; k < 64; k++) poly(box(l, r, B - (k + 1) * h, B - k * h), color(INFERNO, (k + 0.5) / 64), null, { crisp: true });
      line([...box(l, r, T, B), [l, T]], INK, 0.8);
      for (const [v, s] of linearTicks(lo, hi, 8)) {
        const p = B - (v - lo) / (hi - lo) * (B - T);
        line([[r, p], [r + 4, p]], INK);
        text(s, r + 6, p + 4, { size: 11 });
      }
    }
  }

  if (power) {
    const P = v => B - (v - powerRange[0]) / (powerRange[1] - powerRange[0]) * (B - T);
    broken(power.xs, power.ys, X, P).forEach(pts => line(pts, '#999999', 1.2, clip));
    for (const [v, s] of powerTicks) {
      line([[R, P(v)], [R + 4, P(v)]], '#777777');
      text(s, R + 7, P(v) + 4, { fill: '#777777' });
    }
    text(power.label, R + powerWidth - 10, (T + B) / 2, { anchor: 'middle', rotate: -90, fill: '#777777' });
  }
  for (const l of shown) {
    l.px = l.xs.map((v, k) => [X(v), Y(l.ys[k])]);
    for (const pts of broken(l.xs, l.ys, X, Y)) {
      line(pts, l.stroke, 2, { dash: l.dash, ...clip });
      if (l.marker) for (const [cx, cy] of pts) shapes.push({ t: 'dot', x: cx, y: cy, r: l.marker, fill: l.stroke, ...clip });
      else if (pts.length === 1) shapes.push({ t: 'dot', x: pts[0][0], y: pts[0][1], r: 2, fill: l.stroke, ...clip });
    }
  }
  if (limit !== null) {
    const p = Y(limit), s = `Limit: ${g(limit)}`;
    line([[L, p], [R, p]], LIMIT, 1.5, { dash: [6, 3], ...clip });
    if (p > T + 14 && p <= B) {
      poly(box(L + 5, L + 9 + textWidth(s, 12), p - 16, p - 2), '#ffffff');
      text(s, L + 7, p - 5, { fill: LIMIT });
    }
  }
  line([...box(L, R, T, B), [L, T]], INK, 0.8);
  if (excluded.length) {
    const rows = [...wrap(t.no_delta, 50), ...excluded];
    rows.forEach((s, k) => text(s, L + 6, B - 6 - 13 * (rows.length - 1 - k), { size: 11, fill: LIMIT }));
  }

  // --- açıklama ---
  const legend = [], left = R + powerWidth + 12;
  let top = T + 8;
  pick.forEach((s, k) => text(s, left, top + 11 * k, { size: 9, fill: '#666666' }));
  top += 11 * pick.length + 4;
  const row = Math.min(16, (H - top - 6) / Math.max(1, keys.reduce((n, k) => n + k.texts.length, 0)));
  for (const key of keys) {
    const pale = hidden.has(key.node) ? 0.75 : 0, h = row * key.texts.length;
    line([[left, top + 5], [left + 22, top + 5]], mix(key.stroke, '#ffffff', pale), 2, { dash: key.dash });
    key.texts.forEach((s, k) => text(s, left + 28, top + 9 + row * k, { size: Math.min(11, row), fill: mix(INK, '#ffffff', pale) }));
    if (key.node !== undefined) legend.push({ node: key.node, label: key.texts[0], x: left - 2, y: top - 3, w: legendWidth, h });
    top += h;
  }
  return done({ lines, legend, xName, yName, plot: [L, T, R, B], xr, yr, X, Y, Yu,
    toAxis: (px, py) => [xr[0] + (px - L) / (R - L) * (xr[1] - xr[0]), yr[0] + (B - py) / (B - T) * (yr[1] - yr[0])] });

  /** Sonlu olmayan değerlerde bölünen çizgi parçaları. */
  function broken(xs, ys, fx, fy) {
    const out = [[]];
    for (let k = 0; k < xs.length; k++) {
      const p = [fx(xs[k]), fy(ys[k])];
      if (p.every(Number.isFinite)) out.at(-1).push(p); else if (out.at(-1).length) out.push([]);
    }
    return out.filter(p => p.length);
  }

  /** 3B yüzey: x radyal düğüm, y eksenel düğüm, z sıcaklık; dik izdüşüm, uzaktaki yüz önce çizilir. */
  function surface() {
    const { elev, azim, zoom } = o.cam, e = elev * Math.PI / 180, a = azim * Math.PI / 180;
    const cam = [Math.cos(e) * Math.cos(a), Math.cos(e) * Math.sin(a), Math.sin(e)];
    const right = [-Math.sin(a), Math.cos(a), 0], up = [-Math.sin(e) * Math.cos(a), -Math.sin(e) * Math.sin(a), Math.cos(e)];
    const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
    const size = Math.min((W - 150) / 1.45, (H - 110) / 1.25) * zoom, cy = H / 2 + 14;
    const P = p => [W / 2 + size * dot(p, right), cy - size * dot(p, up)];
    const zr = padded(all ?? [0, 1]), half = [0.5, 0.5, 0.375];
    const ranges = [[1, Math.max(2, nmesh)], [1, Math.max(2, naxn)], zr];
    const unit = (v, k) => ((v - ranges[k][0]) / (ranges[k][1] - ranges[k][0]) - 0.5) * 2 * half[k];
    const front = cam.map((c, k) => (c >= 0 ? 1 : -1) * half[k]), back = front.map(c => -c);
    const ticks = ranges.map((r, k) => linearTicks(...r, 6, k < 2));

    // arka üç yüz ve ızgaraları
    for (let k = 0; k < 3; k++) {
      const [i, j] = [0, 1, 2].filter(q => q !== k);
      const at3 = (u, v) => { const p = []; p[k] = back[k]; p[i] = u; p[j] = v; return P(p); };
      poly([at3(-half[i], -half[j]), at3(half[i], -half[j]), at3(half[i], half[j]), at3(-half[i], half[j])], '#f4f4f4', '#bbbbbb');
      for (const [v] of ticks[i]) line([at3(unit(v, i), -half[j]), at3(unit(v, i), half[j])], '#dddddd', 0.8);
      for (const [v] of ticks[j]) line([at3(-half[i], unit(v, j)), at3(half[i], unit(v, j))], '#dddddd', 0.8);
    }
    const w = main.data[y].subarray(step * nmesh * naxn, (step + 1) * nmesh * naxn), faces = [];
    for (let i = 0; i < nmesh - 1; i++) for (let k = 0; k < naxn - 1; k++) {
      const c = [[i, k], [i + 1, k], [i + 1, k + 1], [i, k + 1]], vs = c.map(([p, q]) => w[p * naxn + q]);
      if (!vs.every(Number.isFinite)) continue;
      const pts = c.map(([p, q], n) => [unit(p + 1, 0), unit(q + 1, 1), unit(vs[n], 2)]);
      const mean = vs.reduce((s, v) => s + v) / 4;
      faces.push({ depth: pts.reduce((s, p) => s + dot(p, cam), 0), pts: pts.map(P),
        fill: color(INFERNO, all[1] > all[0] ? (mean - all[0]) / (all[1] - all[0]) : 0) });
    }
    faces.sort((p, q) => p.depth - q.depth).forEach(f => poly(f.pts, f.fill, '#555555'));

    for (const k of [0, 1]) {  // yatay eksen yazıları öndeki kenarlarda
      const edge = (v, out) => { const p = [...back]; p[k] = v; p[1 - k] = front[1 - k] * out; return P(p); };
      for (const [v, s] of ticks[k]) { const [px, py] = edge(unit(v, k), 1.13); text(s, px, py + 4, { anchor: 'middle', size: 11 }); }
      const s = k ? t.axial : t.radial, [ax, ay] = edge(0, 1.13), [bx, by] = edge(0, 2), far = Math.hypot(bx - ax, by - ay) || 1;
      const push = 24 + Math.abs(bx - ax) / far * textWidth(s, 12) / 2;  // yazı, sayıların üstüne binmesin
      text(s, ax + (bx - ax) / far * push, ay + (by - ay) / far * push + 4, { anchor: 'middle' });
    }
    const sides = [[front[0], back[1]], [back[0], front[1]]].sort((p, q) => P([...p, 0])[0] - P([...q, 0])[0]);
    for (const [v, s] of ticks[2]) { const [px, py] = P([...sides[0], unit(v, 2)]); text(s, px - 8, py + 4, { anchor: 'end', size: 11 }); }
    const [zx, zy] = P([...sides[0], 0]);
    text(name, Math.max(14, zx - 20 - Math.max(...ticks[2].map(k => textWidth(k[1], 11)))), zy, { anchor: 'middle', rotate: -90 });
    title.forEach((s, k) => text(s, W / 2, 20 + 19 * k, { size: 14, anchor: 'middle' }));
    return {};
  }
}

/** Çizili grafiğin sayıları, CSV satırları olarak. 3B ve ısı haritasında satır radyal, sütun eksenel düğüm. */
function table(s, run, mode, y, step, lang) {
  const t = TEXT[lang];
  if (mode >= 4) {
    const { naxn, nmesh } = run, v = run.data[y].subarray(step * nmesh * naxn);
    return [[s.title], [t.radial, ...Array.from({ length: naxn }, (_, k) => `${t.axial} ${k + 1}`)],
      ...Array.from({ length: nmesh }, (_, i) => [i + 1, ...v.subarray(i * naxn, (i + 1) * naxn)])];
  }
  const columns = [];
  let last;
  for (const l of s.lines) {
    if (!l.visible) continue;
    if (!last || last.length !== l.xs.length || last.some((v, k) => !Object.is(v, l.xs[k]))) {
      columns.push([mode === 3 ? t.radial : s.xName, ...l.xs]);
      last = l.xs;
    }
    columns.push([[s.yName, l.tip].filter(Boolean).join(' - '), ...l.ys]);
  }
  const rows = Math.max(0, ...columns.map(c => c.length));
  return [[s.title], ...Array.from({ length: rows }, (_, k) => columns.map(c => c[k] ?? ''))];
}

/** İmlecin 8 piksel yakınındaki çizginin en yakın hesap noktası: {line, k}; çizgi yoksa null. */
function nearest(s, px, py) {
  let best = null;
  for (const line of s.lines) {
    if (!line.visible) continue;
    let touch = false, near = { gap: Infinity };
    line.px.forEach((p, k) => {
      if (!p.every(Number.isFinite)) return;
      const gap = Math.hypot(p[0] - px, p[1] - py), q = line.px[k + 1];
      if (gap < near.gap) near = { gap, line, k };
      if (gap <= 8) touch = true;
      if (!q?.every(Number.isFinite)) return;
      const dx = q[0] - p[0], dy = q[1] - p[1];
      const u = Math.min(Math.max(((px - p[0]) * dx + (py - p[1]) * dy) / (dx * dx + dy * dy || 1), 0), 1);
      if (Math.hypot(p[0] + u * dx - px, p[1] + u * dy - py) <= 8) touch = true;
    });
    if (touch && (!best || near.gap < best.gap)) best = near;
  }
  return best;
}

const api = { scene, table, nearest };
if (typeof module === 'object') module.exports = api; else globalThis.plot = api;
})();
