// Rehberdeki resimleri panelin kendisinden alır: node resimler.js   (Microsoft Edge gerekir)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), { spawn } = require('child_process');
const root = path.join(__dirname, '..'), media = path.join(root, 'media'), out = path.join(__dirname, 'resim');
const plots = ['MOXexample.plot', 'MOX_300psia.plot'].map(f => path.join(root, '..', f));
const edge = ['ProgramFiles(x86)', 'ProgramFiles'].map(k => path.join(process.env[k], 'Microsoft/Edge/Application/msedge.exe')).find(fs.existsSync);

// Sayfada çalışır: VS Code'un yerine geçer, istenen görünümü hazırlar
const page = () => {
  const q = new URLSearchParams(location.search), shot = q.get('shot'), lang = q.get('lang');
  const set = (id, v) => { const e = $(id); if (e.type === 'checkbox') e.checked = v; else e.value = v; e.dispatchEvent(new Event(e.type === 'range' ? 'input' : 'change')); };
  const point = (x, y) => { const b = $('plot').getBoundingClientRect(); $('plot').dispatchEvent(new PointerEvent('pointermove', { clientX: b.left + x, clientY: b.top + y, bubbles: true })); };
  const badge = (n, x, y) => { const d = document.createElement('div'); d.textContent = n; d.className = 'badge'; d.style.left = x - 12 + 'px'; d.style.top = y - 12 + 'px'; document.body.append(d); };
  const at = (id, fx) => { const b = $(id).getBoundingClientRect(); return [b.left + b.width * fx, b.top + b.height / 2]; };
  const views = {
    main() {
      document.body.style.paddingLeft = '38px';
      set('mode', 3); set('step', 20); paint();
      ['open', 'mode', 'log', 'play'].forEach((id, k) => badge([1, 3, 4, 5][k], 19, at(id, 0)[1]));
      badge(2, at('lang', 1)[0] + 20, at('lang', 1)[1]);
      const b = $('plot').getBoundingClientRect(), [L, T, R, B] = drawn.plot, last = drawn.legend.at(-1);
      badge(6, b.left + L + (R - L) * 0.3, b.top + T + (B - T) * 0.4);
      badge(7, b.left + last.x + 60, b.top + last.y + 36);
    },
    power() { set('mode', 1); set('y', 122); set('power', true); set('limit', '1500'); point(...drawn.lines[3].px[12]); },
    heat() { set('mode', 5); set('step', 18); point(drawn.X(20), drawn.Yu(3)); },
    delta() { set('y', 8); set('delta', true); },
    summary() { $('summary').click(); document.activeElement.blur(); document.body.classList.add('only'); },
  };
  window.acquireVsCodeApi = () => ({ async postMessage(m) {
    if (m.type === 'ready') {
      const names = ['MOXexample.plot', 'MOX_300psia.plot'].slice(0, shot === 'delta' ? 2 : 1);
      const runs = await Promise.all(names.map(async (name, k) => ({ ...core.parse(await (await fetch('/plot' + k)).text(), lang), path: name, name })));
      window.postMessage({ type: 'runs', lang, fresh: true, runs }, '*');
    }
    if (m.type !== 'drawn') return;
    if (views[shot]) return setTimeout(views[shot], 500);  // yerleşim otursun
    const mode = Number(shot.slice(4));  // kind0..kind5: yalnız grafik
    document.body.innerHTML = exporter.svg(plot.scene({ W: 500, H: 305, runs, mode, y: [11, 122, 130, 201, 201, 201][mode], x: 1, step: 16, lang, cam }));
    document.body.style.padding = 0;
    document.documentElement.style.cssText = document.body.style.cssText + 'width: 500px; height: 305px';
  } });
};
const theme = `:root { --vscode-foreground: #3b3b3b; --vscode-font-family: 'Segoe UI'; --vscode-font-size: 13px; --vscode-button-secondaryForeground: #3b3b3b;
  --vscode-button-secondaryBackground: #e5e5e5; --vscode-dropdown-border: #cecece; --vscode-dropdown-background: #fff; --vscode-input-background: #fff; }
  body { background: #f8f8f8; } .badge { position: fixed; width: 24px; height: 24px; line-height: 24px; text-align: center; border-radius: 50%; background: #c43c5e; color: #fff; font-weight: bold; }
  .only > :not(dialog) { visibility: hidden; } .only dialog { margin: 0; border: 0; width: 100%; max-width: none; height: 100%; max-height: none; box-sizing: border-box; }
  .only table { width: 100%; } .only .scroll { max-height: none; } .only dialog::backdrop { background: #fff; }`;

const server = http.createServer((q, r) => {
  const u = q.url.split('?')[0], type = { '.js': 'text/javascript', '.css': 'text/css' }[path.extname(u)] ?? 'text/html';
  r.setHeader('content-type', type + '; charset=utf-8');
  if (u === '/') return r.end(fs.readFileSync(path.join(media, 'index.html'), 'utf8').replace(/<meta http-equiv.*>/, '').replaceAll('{{base}}', '/m')
    .replace('</head>', `<style>${theme} html { width: ${q.url.includes('summary') ? '900px; height: 475px' : '1270px; height: 800px'}; }</style><script>(${page})()</script></head>`));
  if (u.startsWith('/plot')) return r.end(fs.readFileSync(plots[Number(u.slice(5))], 'latin1'));
  if (u.startsWith('/m/')) return r.end(fs.readFileSync(path.join(media, path.basename(u))));
  r.statusCode = 404; r.end();
});

server.listen(0, '127.0.0.1', async () => {
  const jobs = [], temp = fs.mkdtempSync(path.join(os.tmpdir(), 'rehber-'));
  for (const lang of ['tr', 'en']) for (const shot of ['main', 'power', 'heat', 'delta', 'summary', 0, 1, 2, 3, 4, 5]) jobs.push([typeof shot === 'number' ? `kind${shot}` : shot, lang]);
  const work = async n => {
    for (let job; (job = jobs.shift());) {
      const [shot, lang] = job, file = path.join(out, `${shot}_${lang}.png`), size = shot.startsWith('kind') ? '500,305' : shot === 'summary' ? '900,475' : '1270,800';
      fs.rmSync(file, { force: true });
      await new Promise(ok => spawn(edge, ['--headless=new', '--disable-gpu', '--no-first-run', '--hide-scrollbars', `--user-data-dir=${path.join(temp, String(n))}`, '--force-device-scale-factor=2',
        `--window-size=${size}`, '--virtual-time-budget=4000', `--screenshot=${file}`, `http://127.0.0.1:${server.address().port}/?shot=${shot}&lang=${lang}`], { stdio: 'ignore' }).on('exit', ok));
      if (!fs.existsSync(file)) throw new Error(`Resim alınamadı: ${file}`);
    }
  };
  try { await Promise.all([0, 1, 2].map(work)); console.log('resimler hazır'); }
  finally { server.close(); fs.rmSync(temp, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); }
});
