// scene() parçalarını SVG, tuval (PNG, GIF) ve PDF'e yazar. Kitaplık gerekmez.
(() => {
const FONT = 'Arial, Helvetica, sans-serif';
const esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`).replace(/[\x00-\x1f]/g, ' ');
const n = v => Number(v.toFixed(2));

function svg({ W, H, shapes }) {
  const clips = new Map(), body = shapes.map(s => {
    let more = '';
    if (s.clip) {
      const key = s.clip.map(n).join(' ');
      if (!clips.has(key)) clips.set(key, `clip${clips.size}`);
      more = ` clip-path="url(#${clips.get(key)})"`;
    }
    const pts = () => s.pts.map(p => `${n(p[0])},${n(p[1])}`).join(' ');
    if (s.t === 'line') return `<polyline points="${pts()}" fill="none" stroke="${s.stroke}" stroke-width="${s.width}" stroke-linejoin="round"${s.dash.length ? ` stroke-dasharray="${s.dash}"` : ''}${more}/>`;
    if (s.t === 'poly') return `<polygon points="${pts()}" fill="${s.fill}"${s.stroke ? ` stroke="${s.stroke}" stroke-width="${s.width}"` : ''}${s.crisp ? ' shape-rendering="crispEdges"' : ''}${more}/>`;
    if (s.t === 'dot') return `<circle cx="${n(s.x)}" cy="${n(s.y)}" r="${s.r}" fill="${s.fill}"${more}/>`;
    return `<text x="${n(s.x)}" y="${n(s.y)}" font-size="${n(s.size)}" text-anchor="${s.anchor}" fill="${s.fill}"${s.rotate ? ` transform="rotate(${s.rotate} ${n(s.x)} ${n(s.y)})"` : ''}>${esc(s.s)}</text>`;
  }).join('\n');
  const defs = [...clips].map(([k, id]) => { const [x, y, w, h] = k.split(' '); return `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath>`; }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="${FONT}"><defs>${defs}</defs>\n${body}\n</svg>`;
}

function canvas({ W, H, shapes }, scale) {
  const c = document.createElement('canvas');
  c.width = Math.round(W * scale); c.height = Math.round(H * scale);
  const x = c.getContext('2d', { willReadFrequently: true });
  x.scale(scale, scale);
  x.lineJoin = 'round';
  for (const s of shapes) {
    x.save();
    if (s.clip) { x.beginPath(); x.rect(...s.clip); x.clip(); }
    x.beginPath();
    if (s.pts) s.pts.forEach((p, k) => k ? x.lineTo(...p) : x.moveTo(...p));
    if (s.t === 'poly') {
      x.closePath(); x.fillStyle = s.fill; x.fill();
      if (s.crisp) { x.strokeStyle = s.fill; x.lineWidth = 0.5; x.stroke(); }  // komşu hücreler arasında beyaz iz kalmasın
    }
    if (s.t === 'line' || s.stroke) { x.strokeStyle = s.stroke; x.lineWidth = s.width; x.setLineDash(s.dash ?? []); x.stroke(); }
    if (s.t === 'dot') { x.arc(s.x, s.y, s.r, 0, 7); x.fillStyle = s.fill; x.fill(); }
    if (s.t === 'text') {
      x.translate(s.x, s.y); x.rotate(s.rotate * Math.PI / 180);
      x.font = `${s.size}px ${FONT}`; x.textAlign = s.anchor === 'middle' ? 'center' : s.anchor; x.fillStyle = s.fill;
      x.fillText(s.s, 0, 0);
    }
    x.restore();
  }
  return c;
}

const png = async s => new Uint8Array(await (await new Promise(ok => canvas(s, 2).toBlob(ok, 'image/png'))).arrayBuffer());

// Her görüntüleyicide hazır olan Helvetica'da bu harfler yok: benzeri yazılır, eksik işareti üstüne çizilir
const PLAIN = { ğ: 'g', Ğ: 'G', ş: 's', Ş: 'S', İ: 'I', '−': '\u2013' };
const CODES = { ı: 0x80, '\u2013': 0x96 };

/** Yazıyı yerel eksenlerde (y yukarı) PDF komutlarına çevirir. */
function pdfText(s, size, width) {
  const out = [], hex = t => [...t].map(c => {
    const u = CODES[c] ?? c.charCodeAt(0);
    return (u >= 32 && u < 256 ? u : 63).toString(16).padStart(2, '0');
  }).join('');
  const show = (font, x, t) => out.push(`BT /${font} ${n(size)} Tf ${n(x)} 0 Td <${hex(t)}> Tj ET`);
  let from = 0;
  s.split('Δ').forEach((part, k) => {
    if (k) { show('S', width(s.slice(0, from)), 'D'); from++; }  // Symbol yazı tipinde D = Δ
    if (part) show('F', width(s.slice(0, from)), [...part].map(c => PLAIN[c] ?? c).join(''));
    from += part.length;
  });
  [...s].forEach((c, k) => {
    if (!'ğĞşŞİ'.includes(c)) return;
    const w = width(PLAIN[c]), mid = width(s.slice(0, k)) + w / 2, e = v => n(v * size), at = v => n(mid + v * size);
    if (c === 'ş' || c === 'Ş') return show('F', mid - 0.1665 * size, '\u00b8');
    const y = c === 'ğ' ? 0.6 : 0.79;
    out.push(c === 'İ' ? `${e(0.1)} w 0 J ${at(-0.05)} ${e(0.84)} m ${at(0.05)} ${e(0.84)} l S`
      : `${e(0.065)} w 0 J ${at(-0.13)} ${e(y + 0.12)} m ${at(-0.1)} ${e(y)} ${at(0.1)} ${e(y)} ${at(0.13)} ${e(y + 0.12)} c S`);
  });
  return out.join(' ');
}

function pdf({ W, H, shapes }) {
  const measure = document.createElement('canvas').getContext('2d'), k = 0.75;  // piksel -> punto
  const paint = (hex, op) => [1, 3, 5].map(q => n(parseInt(hex.slice(q, q + 2), 16) / 255)).join(' ') + ` ${op}`;
  const path = pts => pts.map((p, q) => `${n(p[0])} ${n(p[1])} ${q ? 'l' : 'm'}`).join(' ');
  const out = [`${k} 0 0 ${-k} 0 ${n(H * k)} cm 1 j`];
  for (const s of shapes) {
    out.push('q');
    if (s.clip) out.push(`${s.clip.map(n).join(' ')} re W n`);
    if (s.t === 'line') out.push(`${paint(s.stroke, 'RG')} ${s.width} w [${s.dash.join(' ')}] 0 d ${path(s.pts)} S`);
    if (s.t === 'poly') {
      const edge = s.stroke ?? (s.crisp ? s.fill : null);
      out.push(`${paint(s.fill, 'rg')} ${edge ? `${paint(edge, 'RG')} ${s.width} w ` : ''}${path(s.pts)} h ${edge ? 'B' : 'f'}`);
    }
    if (s.t === 'dot') out.push(`${paint(s.fill, 'RG')} ${2 * s.r} w 1 J ${n(s.x)} ${n(s.y)} m ${n(s.x)} ${n(s.y)} l S`);  // yuvarlak uçlu sıfır uzunlukta çizgi
    if (s.t === 'text') {
      measure.font = `${s.size}px ${FONT}`;
      const width = t => measure.measureText(t).width;
      const back = width(s.s) * { start: 0, middle: 0.5, end: 1 }[s.anchor];
      const a = s.rotate * Math.PI / 180, [c, d] = [Math.cos(a), Math.sin(a)];
      const real = [...s.s].map(ch => ch.charCodeAt(0).toString(16).padStart(4, '0')).join('');  // kopyalanan ve aranan metin
      out.push(`/Span << /ActualText <feff${real}> >> BDC ${paint(s.fill, 'rg')} ${paint(s.fill, 'RG')}`,
        `${n(c)} ${n(d)} ${n(d)} ${n(-c)} ${n(s.x - back * c)} ${n(s.y - back * d)} cm ${pdfText(s.s, s.size, width)} EMC`);
    }
    out.push('Q');
  }
  const stream = out.join('\n');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${n(W * k)} ${n(H * k)}] /Contents 4 0 R /Resources << /Font << /F 5 0 R /S 6 0 R >> >> >>`,
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding << /Type /Encoding /BaseEncoding /WinAnsiEncoding /Differences [128 /dotlessi] >> >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Symbol >>',
  ];
  let file = '%PDF-1.4\n';
  const at = objects.map((o, q) => { const p = file.length; file += `${q + 1} 0 obj\n${o}\nendobj\n`; return p; });
  const xref = file.length;
  file += `xref\n0 7\n0000000000 65535 f \n${at.map(p => `${String(p).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new TextEncoder().encode(file);  // dosyanın tamamı ASCII
}

/** RGBA pikselleri en çok 256 renge indirir: {palette: [r, g, b, ...], pixels}. */
function quantize(rgba) {
  const buckets = new Map(), count = rgba.length / 4, keys = new Uint16Array(count);
  for (let p = 0; p < count; p++) {
    const [r, gr, b] = [rgba[4 * p], rgba[4 * p + 1], rgba[4 * p + 2]];
    const key = keys[p] = (r >> 3) << 10 | (gr >> 3) << 5 | b >> 3;
    const e = buckets.get(key);
    if (e) { e[0]++; e[1] += r; e[2] += gr; e[3] += b; } else buckets.set(key, [1, r, gr, b]);
  }
  const mean = ([m, ...c]) => c.map(v => Math.round(v / m));
  const palette = [...buckets.values()].sort((a, b) => b[0] - a[0]).slice(0, 256).map(mean);
  const index = new Map([...buckets].map(([key, e]) => {
    const c = mean(e);
    let best = 0, gap = Infinity;
    palette.forEach((q, i) => { const d = (q[0] - c[0]) ** 2 + (q[1] - c[1]) ** 2 + (q[2] - c[2]) ** 2; if (d < gap) { gap = d; best = i; } });
    return [key, best];
  }));
  return { palette: palette.flat(), pixels: Uint8Array.from(keys, key => index.get(key)) };
}

/** GIF'in 8 bitlik LZW sıkıştırması, 255 baytlık bloklar hâlinde. */
function lzw(pixels) {
  const bytes = [], out = [8];
  let bits = 0, held = 0, size = 9, next = 258, dict = new Map(), prefix = pixels[0];
  const put = c => { held |= c << bits; bits += size; while (bits >= 8) { bytes.push(held & 255); held >>>= 8; bits -= 8; } };
  put(256);
  for (let p = 1; p < pixels.length; p++) {
    const key = prefix << 8 | pixels[p], found = dict.get(key);
    if (found !== undefined) { prefix = found; continue; }
    put(prefix);
    if (next === 4096) { put(256); dict = new Map(); next = 258; size = 9; }
    else { if (next === 1 << size) size++; dict.set(key, next++); }
    prefix = pixels[p];
  }
  put(prefix); put(257);
  if (bits) bytes.push(held & 255);
  for (let p = 0; p < bytes.length; p += 255) { const b = bytes.slice(p, p + 255); out.push(b.length, ...b); }
  out.push(0);
  return out;
}

/** Sonsuz döngülü GIF; draw(k) k. karenin parçalarını verir, cancelled() doğruysa null döner. */
async function gif(count, wait, draw, progress, cancelled) {
  const two = v => [v & 255, v >> 8], parts = [];
  for (let k = 0; k < count; k++) {
    const c = canvas(draw(k), 1), { palette, pixels } = quantize(c.getContext('2d').getImageData(0, 0, c.width, c.height).data);
    if (!k) parts.push(new TextEncoder().encode('GIF89a'), [...two(c.width), ...two(c.height), 0x70, 0, 0,
      0x21, 0xff, 11, ...new TextEncoder().encode('NETSCAPE2.0'), 3, 1, 0, 0, 0]);
    parts.push([0x21, 0xf9, 4, 0, ...two(Math.round(wait / 10)), 0, 0, 0x2c, 0, 0, 0, 0, ...two(c.width), ...two(c.height), 0x87,
      ...palette, ...Array(768 - palette.length).fill(0)], lzw(pixels));
    progress(k + 1);
    await new Promise(ok => setTimeout(ok));  // panel donmasın
    if (cancelled()) return null;
  }
  parts.push([0x3b]);
  return new Uint8Array(await new Blob(parts.map(p => Uint8Array.from(p))).arrayBuffer());
}

globalThis.exporter = { svg, png, pdf, gif };
})();
