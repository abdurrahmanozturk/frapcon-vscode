// Çalıştır: node test.js   (aplotter.py --check'in karşılığı)
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path');
const c = require('./media/core.js'), { scene, table, nearest } = require('./media/scene.js'), { plotPath, runNames } = require('./files.js');

const step = k => ` ===next time step   ${k}\n 1   ${k}.5\n101  -0.1E+01 0.12345-100\n201 1.0 2.0\n201 3.0 *****\n`;
const head = ' data\n 1 days days Time\n 1D data\n 101 psia mpa Stress\n 2D data\n 201 F K Temp\n end data\n naxn=   2\n nmesh=   2\n unit=  T\n';
const run = c.parse(head + step(1) + step(2) + ' ===next time step 3\n 1  3.5\n');
assert.deepEqual(run.labels[101], { name: 'Stress', unit: 'psia', us: 'psia', si: 'mpa' });
assert.deepEqual([...run.data[1]], [1.5, 2.5]);
assert.equal(run.skipped, 1);
assert.deepEqual([...run.data[101]].slice(0, 2), [-1, 0.12345e-100]);
assert.deepEqual([...run.data[201]].slice(0, 4), [1, 2, 3, NaN]);
assert.equal(c.parse(head.replace('=  T', '=  F') + step(1)).labels[201].unit, 'K');
assert([...c.parse((head + step(1)).replace('-0.1E+01 0.12345-100', '*'.repeat(26))).data[101]].every(Number.isNaN));
assert.deepEqual(c.parse(' For Case: naxn= 9 unit= F\n 5 a b c\n' + head + step(1)).labels, run.labels);
assert.deepEqual(c.parse((head + step(1)).replaceAll('\n', '\r\n')).labels, run.labels);
const hot = { ids: [1], labels: { 1: { name: 'T', unit: 'F', us: 'F', si: 'K' } }, data: { 1: Float64Array.of(212) } };
[[0, 'F', 212], [1, 'K', 373.15], [2, 'C', 100], [3, 'F', 212]].forEach(([s, unit, want]) => {
  const q = c.convert(hot, s);
  assert.equal(q.labels[1].unit, unit);
  assert(Math.abs(q.data[1][0] - want) < 1e-9);
});
const make = (name, days, v, naxn) => ({ name, naxn, data: { 1: Float64Array.from(days), 105: Float64Array.from(v) } });
const { made, failed } = c.differences([make('a', [0, 1, 2, 3], Array(8).fill(0), 2), make('b', [0, 2], [0, 10, 4, 30], 2), make('c', [0, 1, 2, 3], Array(12).fill(0), 3)], 1, 105, 1);
assert.deepEqual(failed, ['c']);
assert.equal(made[0].name, 'b − a');
assert.deepEqual([...made[0].data[105]], [0, 10, 2, 20, 4, 30, NaN, NaN]);
const whole = head + step(1) + step(2);
assert.equal(c.parse(whole.slice(0, -1)).skipped, 1);  // yarım kalmış sayı dosyanın tamamını düşürmesin
for (const bad of ['', head, whole.replace('nmesh', 'x'), whole.replace(' 1 days days Time\n', '')])
  assert.throws(() => c.parse(bad, 'en'), { message: c.TEXT.en.not_plot });
assert.deepEqual(c.summary({ naxn: 2, data: { 1: [0, 7], 108: [1, -9, NaN, 3], 11: [0.1, 0.2] } }),
  [{ id: 108, kind: 'absmax', value: -9, day: 0, node: 2 }, { id: 11, kind: 'last', value: 0.2, day: 7, node: null }]);
assert.equal(c.toCsv([['a,b', 1.5]], 'tr'), 'a,b;1,5\r\n');
assert.equal(c.toCsv([['a,b', 1.5]], 'en'), '"a,b",1.5\r\n');
assert.deepEqual([0, 1.5e-5, 123456.7, 1234567, 0.1 + 0.2].map(v => c.g(v)), ['0', '1.5e-05', '123457', '1.23457e+06', '0.3']);
assert.equal(c.label({ name: 'ZIRLO(TM) Oxide Thickness', unit: 'microns' }, 'en'), 'ZIRLO Oxide Thickness (µm)');
assert.equal(c.label({ name: 'Time', unit: 'days' }, 'tr'), 'Zaman (gün)');
assert.deepEqual(Object.keys(c.TEXT.tr), Object.keys(c.TEXT.en));

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'frapcon-'));
try {
  const deck = path.join(dir, 'a.inp.txt');
  for (const [body, want] of [["FILE06='x.out',\nFILE66='b.plot',\n", 'b.plot'], ['FILE66 = "c.plot"\n', 'c.plot'], ['im = 1\n', 'a.inp.txt'], [whole, 'a.inp.txt']]) {
    fs.writeFileSync(deck, body);
    assert.equal(plotPath(deck), path.join(dir, want));
  }
} finally { fs.rmSync(dir, { recursive: true }); }
const at = (...p) => path.resolve('/a', ...p);
assert.deepEqual(runNames([at('x', 'r.plot'), at('y', 'r.plot')]), ['x', 'y']);
assert.deepEqual(runNames([at('r.plot'), at('y', 'r.plot')]), ['r.plot', path.join('y', 'r.plot')]);

// Her grafik türü, her seçenekle sonlu koordinat üretmeli
const main = { ...run, name: 'a' };
for (const [mode, y] of [[0, 1], [1, 101], [2, 101], [3, 201], [4, 201], [5, 201]]) for (const log of [false, true]) for (const lang of ['tr', 'en']) {
  const s = scene({ W: 900, H: 550, runs: [main, { ...main, name: 'b' }], mode, y, x: 1, step: 1, lang, log, limit: 1.7, cam: { elev: 30, azim: -60, zoom: 1 },
    power: mode < 2 ? { xs: main.data[1], ys: main.data[1], label: 'P' } : null });
  for (const p of s.shapes) for (const v of p.pts?.flat() ?? [p.x, p.y]) assert(Number.isFinite(v), `${mode} ${p.t}`);
  assert(table(s, main, mode, y, 1, lang).length > 2);
  if (mode === 0) { const [px, py] = s.lines[0].px[1]; assert.equal(nearest(s, px + 3, py).k, 1); assert.equal(nearest(s, 0, 0), null); }
}
console.log('ok');
