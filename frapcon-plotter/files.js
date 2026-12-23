const fs = require('fs');
const path = require('path');

/** Girdi dosyası verilirse FILE66 satırındaki .plot dosyasını, satır yoksa aynı adlı .plot dosyasını döndürür. */
function plotPath(file) {
  if (file.toLowerCase().endsWith('.plot')) return file;
  const text = fs.readFileSync(file, 'latin1').slice(0, 65536);
  if (/^\s*naxn=/m.test(text)) return file;  // uzantısı farklı ama kendisi plot dosyası
  const found = /^\s*FILE66\s*=\s*(['"])(.+?)\1/mi.exec(text);
  if (found) return path.resolve(path.dirname(file), found[2].trim());
  const { dir, name } = path.parse(file), same = path.join(dir, name + '.plot');
  return fs.existsSync(same) ? same : file;
}

/** Koşuları ayırt eden en kısa adlar (bağlantı koşularının hepsi frapcon.plot). */
function runNames(files) {
  if (files.length === 1) return [path.basename(files[0])];
  const full = files.map(f => path.resolve(f));
  let root = path.dirname(full[0]);
  const outside = f => { const r = path.relative(root, f); return r.startsWith('..') || path.isAbsolute(r); };
  while (full.some(outside)) {
    if (path.dirname(root) === root) return files;  // farklı sürücüler
    root = path.dirname(root);
  }
  const names = full.map(f => path.relative(root, f)), folders = names.map(n => path.dirname(n));
  return new Set(names.map(n => path.basename(n))).size === 1 && folders.every(f => f !== '.') ? folders : names;
}

module.exports = { plotPath, runNames };
