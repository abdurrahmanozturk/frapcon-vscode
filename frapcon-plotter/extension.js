const vscode = require('vscode');
const fs = require('fs');
const path = require('path');
const { TEXT, parse } = require('./media/core.js');
const { plotPath, runNames } = require('./files.js');

/** Dosyayı okur ya da hatayı gösterip null döndürür. */
function read(file, lang) {
  const t = TEXT[lang];
  try {
    file = plotPath(file);
    const run = parse(fs.readFileSync(file, 'latin1'), lang);
    if (run.skipped) vscode.window.showWarningMessage(`${t.missing}: ${file} - ${t.skipped.replace('{}', run.skipped)}`);
    return { ...run, path: file };
  } catch (e) {
    vscode.window.showErrorMessage(`${t.unreadable}: ${file} - ${e.code === 'ENOENT' ? t.absent : e.message}`);
    return null;
  }
}

async function choose(lang, near) {
  const t = TEXT[lang];
  const picked = await vscode.window.showOpenDialog({
    title: t.choose, defaultUri: near ? vscode.Uri.file(path.dirname(near)) : vscode.workspace.workspaceFolders?.[0]?.uri,
    filters: { 'FRAPCON plot': ['plot'], [t.all]: ['*'] },
  });
  return picked?.[0].fsPath;
}

/** Grafik panelini açar. Çizim VS Code'un içindedir: ayrı .exe olmadığı için Akıllı Uygulama Denetimi engellemez. */
async function open(context, files) {
  let lang = context.globalState.get('lang', 'tr');
  if (!files.length) {
    const file = await choose(lang);
    if (!file) return;
    files = [file];
  }
  const opened = files.map(f => read(f, lang)).filter(Boolean);
  if (!opened.length) return;
  let runs = [...new Map(opened.map(r => [path.resolve(r.path), r])).values()];  // aynı dosya iki kez verilirse bir kez

  const media = vscode.Uri.joinPath(context.extensionUri, 'media');
  const panel = vscode.window.createWebviewPanel('frapconPlotter', 'FRAPCON Plotter', vscode.ViewColumn.Active,
    { enableScripts: true, retainContextWhenHidden: true, localResourceRoots: [media] });
  panel.iconPath = vscode.Uri.joinPath(context.extensionUri, 'icon.png');
  const send = fresh => {
    const names = runNames(runs.map(r => r.path));
    panel.title = `FRAPCON - ${path.basename(runs[0].path)}${runs.length > 1 ? ` (+${runs.length - 1})` : ''}`;
    return panel.webview.postMessage({ type: 'runs', lang, fresh, runs: runs.map((r, k) => ({ ...r, name: names[k] })) });
  };
  const add = async compare => {
    const file = await choose(lang, runs[0].path);
    const run = file && read(file, lang);
    if (!run) return;
    if (!compare) runs = [run];
    else if (runs.some(r => path.resolve(r.path) === path.resolve(run.path))) return;
    else runs = [...runs, run];
    send(!compare);
  };
  const actions = {
    ready: () => send(true),
    open: () => add(false),
    compare: () => add(true),
    uncompare: () => { runs = runs.slice(0, 1); send(false); },
    reload: () => { const again = runs.map(r => read(r.path, lang)); if (again.every(Boolean)) { runs = again; send(false); } },
    lang: m => { lang = m.lang; return context.globalState.update('lang', lang); },
    copy: m => vscode.env.clipboard.writeText(m.text),
    warn: m => vscode.window.showWarningMessage(m.text),
    async save({ kind, data }) {
      const { dir, name } = path.parse(runs[0].path);
      const target = await vscode.window.showSaveDialog({ defaultUri: vscode.Uri.file(path.join(dir, `${name}.${kind}`)), filters: { [kind.toUpperCase()]: [kind] } });
      if (!target) return;
      try { await fs.promises.writeFile(target.fsPath, data); } catch (e) {
        vscode.window.showErrorMessage(`${TEXT[lang].unwritable}: ${target.fsPath} - ${e.message}`);
      }
    },
  };
  panel.webview.onDidReceiveMessage(m => actions[m.type]?.(m));
  panel.webview.html = fs.readFileSync(path.join(media.fsPath, 'index.html'), 'utf8')
    .replaceAll('{{base}}', panel.webview.asWebviewUri(media).toString()).replaceAll('{{source}}', panel.webview.cspSource);
  return panel;
}

exports.activate = context => {
  context.subscriptions.push(
    // Gezginden gelirse (tıklanan, seçilenlerin hepsi); birden çok dosya karşılaştırmalı açılır
    vscode.commands.registerCommand('frapconPlotter.open', (clicked, selected) => {
      const active = vscode.window.activeTextEditor?.document.uri;
      const uris = Array.isArray(selected) && selected.length ? selected : [clicked ?? active];
      // tıklanan dosya ana koşu olsun
      const files = [...new Set([clicked, ...uris].filter(u => u?.scheme === 'file').map(u => u.fsPath))];
      return open(context, files);  // dosya yoksa sorulur
    }),
    vscode.commands.registerCommand('frapconPlotter.choose', () => open(context, [])),
    vscode.commands.registerCommand('frapconPlotter.guide', async language => {
      const guides = { 'Türkçe': 'FRAPCON_Grafik_Kullanici_Rehberi_TR.pdf', English: 'FRAPCON_Plotter_User_Guide_EN.pdf' };
      const choice = language ?? await vscode.window.showQuickPick(Object.keys(guides), { title: 'FRAPCON Plotter' });
      if (choice) return vscode.env.openExternal(vscode.Uri.file(path.join(context.extensionPath, 'guides', guides[choice])));
    })
  );
};
