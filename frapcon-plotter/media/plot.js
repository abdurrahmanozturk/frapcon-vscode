// Grafik panelinin arayüzü. Dosyalara ve pencerelere yalnız extension.js erişir.
const { TEXT, label, unitText, rescale, convert, differences, summary, toCsv, g } = core;
const vscode = acquireVsCodeApi();
const $ = id => document.getElementById(id);

let lang = 'tr', raw = [], runs = [], shown = [], excluded = [];  // raw: dosyadaki birimlerle; shown: runs ya da farkları
let sel = { mode: 0, y: 2, x: 1 }, step = 0, view = null, viewKey = '', timer = null, movie = null, drawn = null, drag = null;
let shownLimit = '';
const hidden = new Set(), limits = new Map(), cam = { elev: 30, azim: -60, zoom: 1 };  // limits: değişken no -> [değer, birim]
const steps = () => raw[0].data[1].length;

function options(select, items, chosen) {
  select.replaceChildren(...items.map(([value, text]) => new Option(text, value, false, value === chosen)));
}

/** Birimleri ve kutuları yeniler, çizer. */
function fill() {
  const t = TEXT[lang], system = Number($('system').value || 0);
  document.documentElement.lang = lang;
  for (const id of ['open', 'reload', 'compare', 'uncompare', 'csv', 'summary', 'units', 'graph', 'home']) $(id).textContent = t[id];
  for (const id of ['lang', 'log', 'power', 'delta', 'limit', 'speed']) $(id + 'Text').textContent = t[id];
  $('gif').textContent = movie ? t.cancel : t.gif;
  $('home').title = t.hint;
  $('lang').value = lang;
  options($('system'), t.systems.map((s, k) => [k, s]), system);
  runs = raw.map(r => convert(r, system));
  const { ids, labels } = runs[0];
  const groups = [0, 100, 100, 200, 200, 200].map(lo => ids.filter(i => i >= lo && i < lo + 100));
  const empty = groups.findIndex(q => !q.length), modes = t.modes.slice(0, empty < 0 ? 6 : empty);  // verisi olmayan grafik seçilemesin
  sel.mode = Math.min(sel.mode, modes.length - 1);
  const ys = groups[sel.mode], xs = groups[0];
  if (!ys.includes(sel.y)) sel.y = sel.mode === 0 && ys.length > 1 ? ys[1] : ys[0];  // ilk değişken zaman: zaman-zaman grafiği açılmasın
  if (!xs.includes(sel.x)) sel.x = xs[0];
  options($('mode'), modes.map((s, k) => [k, s]), sel.mode);
  options($('y'), ys.map(i => [i, label(labels[i], lang)]), sel.y);
  options($('x'), xs.map(i => [i, label(labels[i], lang)]), sel.x);
  $('uncompare').disabled = raw.length < 2;
  $('step').max = steps();
  showLimit();
  refresh();
}

/** Limit kutusuna seçili değişkenin limitini seçili birimle yazar. */
function showLimit() {
  const l = runs[0].labels[sel.y];
  $('limit').value = shownLimit = limits.has(sel.y) ? g(rescale(...limits.get(sel.y), l.unit, l.us, l.si)) : '';
  $('limitUnit').textContent = l.unit === 'na' ? '' : unitText(l.unit, lang);
}

function setLimit() {
  const text = $('limit').value.trim();
  if (text === shownLimit) return;
  const value = Number(text.replace(',', '.'));
  if (text && !Number.isFinite(value)) return showLimit();
  if (text) limits.set(sel.y, [value, runs[0].labels[sel.y].unit]); else limits.delete(sel.y);
  showLimit();
  refresh();
}

/** scene() için bütün seçenekler. */
function request(W, H) {
  const { mode, y, x } = sel, main = runs[0], { data, labels, naxn } = main, l = labels[y];
  let power = null;
  if ($('power').checked && data[2] && (mode === 1 || mode === 0 && x === 1)) {
    const open = mode === 1 ? Array.from({ length: naxn }, (_, k) => k).filter(k => !hidden.has(k)) : [];
    power = open.length === 1 && data[130]  // tek düğüm açıksa onun gücü
      ? { xs: data[1], ys: data[130].filter((_, k) => k % naxn === open[0]), label: `${TEXT[lang].axial} ${open[0] + 1}: ${label(labels[130], lang)}` }
      : { xs: data[1], ys: data[2], label: label(labels[2], lang) };
  }
  const delta = shown !== runs;
  return { W, H, runs: shown, mode, y, x, step, lang, hidden: new Set(hidden), power, delta, excluded, view, cam: { ...cam }, log: $('log').checked,
    limit: limits.has(y) && mode < 4 && !delta ? rescale(...limits.get(y), l.unit, l.us, l.si) : null };
}

function refresh() {
  const { mode, y, x } = sel;
  shown = runs; excluded = [];
  if ($('delta').checked && runs.length > 1 && mode < 4) {
    const { made, failed } = differences(runs, mode, y, x);
    if (made.length) { shown = made; excluded = failed; }
    else { $('delta').checked = false; vscode.postMessage({ type: 'warn', text: TEXT[lang].no_delta }); }
  }
  const key = [mode, y, x, $('system').value, $('log').checked, shown !== runs, raw.map(r => r.path)].join();
  if (key !== viewKey) { view = null; viewKey = key; }  // başka grafik: yakınlaştırma sıfırlanır
  $('x').disabled = mode > 0;
  $('step').disabled = $('play').disabled = mode < 2;
  $('log').disabled = $('limit').disabled = mode > 3;
  $('power').disabled = !(mode === 1 || mode === 0 && x === 1);
  $('delta').disabled = mode > 3 || runs.length < 2;
  $('gif').disabled = mode < 2 && !movie;
  $('step').value = step + 1;
  $('stepText').textContent = `${TEXT[lang].step}: ${step + 1} / ${steps()}`;
  $('play').textContent = TEXT[lang][timer ? 'stop' : 'play'];
  paint();
}

function paint() {
  const { clientWidth: W, clientHeight: H } = $('plot');
  if (!runs.length || W < 50 || H < 50) return;
  const focused = document.activeElement?.dataset?.node;
  hideTip();
  drawn = plot.scene(request(W, H));
  $('plot').innerHTML = exporter.svg(drawn);
  const svg = $('plot').firstChild;
  svg.setAttribute('role', 'group');
  svg.setAttribute('aria-label', drawn.title);
  for (const k of drawn.legend) {  // açıklama satırlarının üstünde tıklanabilir alanlar
    const r = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    for (const [name, value] of Object.entries({ x: k.x, y: k.y, width: k.w, height: k.h, fill: 'transparent', tabindex: 0, role: 'button',
      'aria-label': k.label, 'aria-pressed': !hidden.has(k.node), 'data-node': k.node })) r.setAttribute(name, value);
    svg.append(r);
  }
  if (focused !== undefined) svg.querySelector(`[data-node="${focused}"]`)?.focus();
}

// --- açıklamada düğüm seçme ---
function pickNode(k, only) {
  const others = Array.from({ length: Math.max(...runs.map(r => r.naxn)) }, (_, n) => n).filter(n => n !== k);
  if (only) {
    const already = !hidden.has(k) && others.every(n => hidden.has(n));
    hidden.clear();
    if (!already) others.forEach(n => hidden.add(n));
  } else if (!hidden.delete(k)) hidden.add(k);
  refresh();
}
const nodeOf = e => e.target.dataset?.node === undefined ? null : Number(e.target.dataset.node);
$('plot').addEventListener('click', e => { if (nodeOf(e) !== null) pickNode(nodeOf(e), false); });
$('plot').addEventListener('contextmenu', e => { e.preventDefault(); if (nodeOf(e) !== null) pickNode(nodeOf(e), true); });

// --- değer okuma ---
function hideTip() { $('tip').hidden = $('dot').hidden = true; }
function hover(e) {
  const area = $('plot').getBoundingClientRect(), px = e.clientX - area.left, py = e.clientY - area.top, t = TEXT[lang];
  // shortcut: 3B yüzeyde değer gösterilmez, aynı veri ısı haritasında okunur
  if (!drawn?.plot || px < drawn.plot[0] || px > drawn.plot[2] || py < drawn.plot[1] || py > drawn.plot[3]) return hideTip();
  let text, at;
  if (sel.mode === 5) {
    const { naxn, nmesh, data } = runs[0], [cx, cy] = drawn.toAxis(px, py);
    const r = Math.min(Math.max(Math.round(cx), 1), nmesh), a = Math.min(Math.max(Math.round(cy), 1), naxn);
    text = `${t.axial}: ${a}\n${t.radial}: ${r}\n${drawn.title.split(', ' + t.at.split('{')[0])[0]}: ${g(data[sel.y][(step * nmesh + r - 1) * naxn + a - 1])}`;
    at = [drawn.X(r), drawn.Yu(a)];
  } else {
    const hit = plot.nearest(drawn, px, py);
    if (!hit) return hideTip();
    const { line, k } = hit;
    text = `${line.tip ? line.tip + '\n' : ''}${sel.mode === 3 ? t.radial : drawn.xName}: ${g(line.xs[k])}\n${drawn.yName}: ${g(line.ys[k])}`;
    at = line.px[k];
  }
  const x = area.left + at[0], y = area.top + at[1], tip = $('tip');
  tip.textContent = text;
  tip.hidden = $('dot').hidden = false;
  $('dot').style.left = x + 'px'; $('dot').style.top = y + 'px';
  tip.style.left = (at[0] > area.width / 2 ? x - tip.offsetWidth - 12 : x + 12) + 'px';  // kutu grafikten taşmasın
  tip.style.top = (at[1] > area.height / 2 ? y - tip.offsetHeight - 12 : y + 12) + 'px';
}

// --- yakınlaştırma, kaydırma, 3B döndürme ---
$('plot').addEventListener('pointerdown', e => {
  if (e.button || nodeOf(e) !== null || !drawn) return;
  const area = $('plot').getBoundingClientRect(), x = e.clientX - area.left, y = e.clientY - area.top;
  if (drawn.plot && (x < drawn.plot[0] || x > drawn.plot[2] || y < drawn.plot[1] || y > drawn.plot[3])) return;
  drag = { x, y, area, pan: e.shiftKey, cam: { ...cam }, from: drawn };
  $('plot').setPointerCapture(e.pointerId);
});
$('plot').addEventListener('pointermove', e => {
  if (!drag) return hover(e);
  hideTip();
  const x = e.clientX - drag.area.left, y = e.clientY - drag.area.top, dx = x - drag.x, dy = y - drag.y;
  if (sel.mode === 4) {
    cam.azim = drag.cam.azim - dx * 0.5;
    cam.elev = Math.min(Math.max(drag.cam.elev + dy * 0.5, -90), 90);
    paint();
  } else if (drag.pan) {
    const { plot: [L, T, R, B], xr, yr } = drag.from;
    const u = -dx / (R - L) * (xr[1] - xr[0]), v = dy / (B - T) * (yr[1] - yr[0]);
    view = { x: xr.map(q => q + u), y: yr.map(q => q + v) };
    paint();
  } else {
    const s = $('zoom').style;
    $('zoom').hidden = false;
    s.left = drag.area.left + Math.min(x, drag.x) + 'px'; s.top = drag.area.top + Math.min(y, drag.y) + 'px';
    s.width = Math.abs(dx) + 'px'; s.height = Math.abs(dy) + 'px';
  }
});
$('plot').addEventListener('pointerup', e => {
  const d = drag;
  drag = null;
  $('zoom').hidden = true;
  if (!d || d.pan || sel.mode === 4) return;
  const x = e.clientX - d.area.left, y = e.clientY - d.area.top;
  if (Math.abs(x - d.x) < 6 || Math.abs(y - d.y) < 6) return;
  const [L, T, R, B] = d.from.plot, fit = (v, a, b) => Math.min(Math.max(v, a), b);
  const [x0, y0] = d.from.toAxis(Math.min(x, d.x), fit(Math.max(y, d.y), T, B)), [x1, y1] = d.from.toAxis(fit(Math.max(x, d.x), L, R), Math.max(T, Math.min(y, d.y)));
  view = { x: [Math.max(x0, d.from.xr[0]), x1], y: [y0, y1] };
  paint();
});
$('plot').addEventListener('pointercancel', () => { drag = null; $('zoom').hidden = true; });
$('plot').addEventListener('pointerleave', hideTip);
$('plot').addEventListener('wheel', e => {
  if (!drawn) return;
  e.preventDefault();
  const k = e.deltaY > 0 ? 1.15 : 1 / 1.15;
  if (sel.mode === 4) cam.zoom = Math.min(Math.max(cam.zoom / k, 0.3), 5);
  else {
    const area = $('plot').getBoundingClientRect(), [cx, cy] = drawn.toAxis(e.clientX - area.left, e.clientY - area.top);
    view = { x: drawn.xr.map(q => cx + (q - cx) * k), y: drawn.yr.map(q => cy + (q - cy) * k) };
  }
  paint();
}, { passive: false });
function home() { view = null; Object.assign(cam, { elev: 30, azim: -60, zoom: 1 }); paint(); }
$('plot').addEventListener('dblclick', e => { if (nodeOf(e) === null) home(); });
$('home').onclick = home;

// --- zaman adımları ---
function stop() { clearInterval(timer); timer = null; $('play').textContent = TEXT[lang].play; }
function go(to) { step = Math.min(Math.max(to, 0), steps() - 1); refresh(); }
function advance() { if (step + 1 >= steps() - 1) stop(); go(step + 1); }
function toggle() {
  if (timer) return stop();
  if (step === steps() - 1) step = -1;
  timer = setInterval(advance, Number($('speed').value));
  advance();
}
$('play').onclick = toggle;
$('speed').onchange = () => { if (timer) { clearInterval(timer); timer = setInterval(advance, Number($('speed').value)); } };
$('step').oninput = () => { stop(); go(Number($('step').value) - 1); };

// --- kaydetme ---
const save = (kind, data) => vscode.postMessage({ type: 'save', kind, data });
$('csv').onclick = () => save('csv', '\ufeff' + toCsv(plot.table(drawn, runs[0], sel.mode, sel.y, step, lang), lang));
$('svg').onclick = () => save('svg', exporter.svg(drawn));
$('png').onclick = async () => save('png', await exporter.png(drawn));
$('pdf').onclick = () => save('pdf', exporter.pdf(drawn));
$('gif').onclick = async () => {
  if (movie) { movie.cancelled = true; return; }
  const job = movie = { cancelled: false }, asked = request(900, 550), count = steps();
  try {
    const data = await exporter.gif(count, Number($('speed').value), k => plot.scene({ ...asked, step: k }),
      k => { $('gif').textContent = `${TEXT[lang].cancel} (${k}/${count})`; }, () => job.cancelled);
    if (data) save('gif', data);
  } finally {
    movie = null;
    $('gif').textContent = TEXT[lang].gif;
    $('gif').disabled = sel.mode < 2;
  }
};

// --- özet ---
let rows = [];
$('summary').onclick = () => {
  const t = TEXT[lang];
  rows = [t.columns, ...runs.flatMap(r => summary(r).map(s => [r.name, `${t[s.kind]}: ${label(r.labels[s.id], lang)}`, s.value, s.day, s.node ?? '']))];
  const row = (cells, tag) => { const tr = document.createElement('tr'); tr.append(...cells.map(c => { const d = document.createElement(tag); d.textContent = typeof c === 'number' ? g(c) : c; return d; })); return tr; };
  $('tableTitle').textContent = t.summary;
  $('table').querySelector('thead').replaceChildren(row(rows[0], 'th'));
  $('table').querySelector('tbody').replaceChildren(...rows.slice(1).map(r => row(r, 'td')));
  $('tableCsv').textContent = t.csv; $('tableCopy').textContent = t.copy.replace(/ \(.*/, ''); $('tableClose').textContent = t.close;
  $('table').showModal();
};
$('tableCsv').onclick = () => save('csv', '\ufeff' + toCsv(rows, lang));
const copyTable = () => vscode.postMessage({ type: 'copy', text: toCsv(rows, lang, '\t').replaceAll('\r\n', '\n') });  // Excel ve Word'e tablo olarak yapışır
$('tableCopy').onclick = copyTable;
$('tableClose').onclick = () => $('table').close();

// --- seçimler ve tuşlar ---
for (const id of ['mode', 'y', 'x']) $(id).onchange = () => { sel[id] = Number($(id).value); if (id === 'mode') stop(); fill(); };
$('system').onchange = fill;
for (const id of ['log', 'power', 'delta']) $(id).onchange = refresh;
$('limit').onchange = setLimit;
$('limit').onkeydown = e => { if (e.key === 'Enter') $('limit').blur(); };
$('lang').onchange = () => { lang = $('lang').value; vscode.postMessage({ type: 'lang', lang }); if (raw.length) fill(); };
for (const id of ['open', 'compare', 'uncompare', 'reload']) $(id).onclick = () => vscode.postMessage({ type: id });
document.addEventListener('keydown', e => {
  const on = e.target.tagName, act = f => { e.preventDefault(); e.stopPropagation(); f(); };  // VS Code'un aynı tuşa bağlı komutu çalışmasın
  if (e.key === 'F5') return act(() => vscode.postMessage({ type: 'reload' }));
  if ($('table').open) { if (e.ctrlKey && e.key === 'c' && getSelection().isCollapsed) act(copyTable); return; }
  if (e.target.dataset?.node !== undefined && (e.key === 'Enter' || e.key === ' ')) return act(() => pickNode(Number(e.target.dataset.node), e.shiftKey));
  if (!raw.length || sel.mode < 2 || e.ctrlKey || e.altKey || e.metaKey || on === 'SELECT' || on === 'INPUT' && e.target.type !== 'checkbox') return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') act(() => { stop(); go(step + (e.key === 'ArrowLeft' ? -1 : 1)); });
  if (e.key === ' ' && on !== 'BUTTON' && on !== 'INPUT') act(toggle);
});
new ResizeObserver(paint).observe($('plot'));

addEventListener('message', ({ data: m }) => {
  if (m.type !== 'runs') return;
  lang = m.lang;
  stop();
  raw = m.runs;
  if (m.fresh) { hidden.clear(); step = 0; }
  step = Math.min(step, steps() - 1);
  fill();
  vscode.postMessage({ type: 'drawn', title: drawn?.title });
});
vscode.postMessage({ type: 'ready' });
