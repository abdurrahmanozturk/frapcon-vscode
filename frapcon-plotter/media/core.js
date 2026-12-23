// Dosya okuma ve hesaplar: hem eklenti (Node) hem grafik paneli (tarayıcı) kullanır. aplotter.py'nin karşılığıdır.
(() => {
const TEXT = {
  tr: {
    home: "Görünümü sıfırla", hint: "Sürükle: yakınlaştır (3B'de döndür)\nShift + sürükle: kaydır\nTekerlek: yakınlaştır\nÇift tık: sıfırla", close: "Kapat",
    modes: ["Genel değişken (X-Y)", "Eksenel düğümler - zaman", "Eksenel profil", "Radyal sıcaklık profili", "3B sıcaklık yüzeyi", "Sıcaklık ısı haritası"],
    units: "Birim:",
    systems: ["Dosyadaki", "SI (K)", "SI (°C)", "İngiliz (°F)"],
    log: "Log Y",
    reload: "Yenile (F5)",
    compare: "Karşılaştır...",
    uncompare: "Karşılaştırmayı kaldır",
    csv: "CSV kaydet...",
    summary: "Özet",
    speed: "Hız (ms):",
    unwritable: "Dosya yazılamadı",
    columns: ["Koşu", "Büyüklük", "Değer", "Gün", "Eksenel düğüm"],
    max: "En yüksek",
    absmax: "Mutlak değerce en yüksek",
    last: "Son",
    power: "Gücü göster",
    delta: "Fark (Δ)",
    limit: "Limit (Y):",
    gif: "GIF kaydet...",
    cancel: "İptal",
    copy: "Kopyala (Ctrl+C)",
    no_delta: "Fark alınamadı: koşuların düğüm sayıları farklı ya da değişken ortak değil.",
    pick: "Sol tık: gizle/göster\nSağ tık: yalnız bu",
    graph: "Grafik:",
    open: "Dosya aç...",
    lang: "Dil / Language:",
    play: "Oynat",
    stop: "Durdur",
    step: "Zaman adımı",
    axial: "Eksenel düğüm",
    radial: "Radyal düğüm",
    radial_long: "Radyal düğüm (1: oksit yüzeyi, 2-3: zarf dış/iç yüzeyi, 4: yakıt yüzeyi, son: en iç yakıt düğümü)",
    at: "Zaman = {:g} gün",
    choose: "FRAPCON .plot dosyasını seçin",
    all: "Tüm dosyalar",
    unreadable: "Dosya okunamadı",
    missing: "Eksik veri",
    skipped: "{} eksik zaman adımı atlandı.",
    error: "Beklenmeyen hata",
    absent: "Dosya yok. FRAPCON bu girdiyle henüz çalıştırılmamış olabilir.",
    not_plot: "Bu bir FRAPCON .plot dosyası değil (nplot = 1 ile üretilen dosyayı seçin).",
    no_step: "Dosyada tamamlanmış zaman adımı yok.",
  },
  en: {
    home: "Reset view", hint: "Drag: zoom (rotate in 3D)\nShift + drag: pan\nWheel: zoom\nDouble-click: reset", close: "Close",
    modes: ["General variables (X-Y)", "Axial nodes vs. time", "Axial profile", "Radial temperature profile", "3D temperature surface", "Temperature heat map"],
    units: "Units:",
    systems: ["As in file", "SI (K)", "SI (°C)", "US customary (°F)"],
    log: "Log Y",
    reload: "Reload (F5)",
    compare: "Compare...",
    uncompare: "Clear comparison",
    csv: "Save CSV...",
    summary: "Summary",
    speed: "Speed (ms):",
    unwritable: "Cannot write file",
    columns: ["Run", "Quantity", "Value", "Day", "Axial node"],
    max: "Maximum",
    absmax: "Maximum absolute",
    last: "Final",
    power: "Show power",
    delta: "Difference (Δ)",
    limit: "Limit (Y):",
    gif: "Save GIF...",
    cancel: "Cancel",
    copy: "Copy (Ctrl+C)",
    no_delta: "No difference: the runs have different node counts or do not share this variable.",
    pick: "Left click: hide/show\nRight click: only this",
    graph: "Plot:",
    open: "Open file...",
    lang: "Dil / Language:",
    play: "Play",
    stop: "Stop",
    step: "Time step",
    axial: "Axial node",
    radial: "Radial node",
    radial_long: "Radial node (1: oxide surface, 2-3: cladding outer/inner surface, 4: fuel surface, last: innermost fuel node)",
    at: "Time = {:g} days",
    choose: "Select a FRAPCON .plot file",
    all: "All files",
    unreadable: "Cannot read file",
    missing: "Incomplete data",
    skipped: "Incomplete time steps skipped: {}",
    error: "Unexpected error",
    absent: "File not found. FRAPCON may not have been run with this input yet.",
    not_plot: "This is not a FRAPCON .plot file (select a file generated with nplot = 1).",
    no_step: "The file contains no complete time step.",
  },
};
// FRAPCON'un yazdığı ad: [İngilizce, Türkçe]
const NAMES = {
  "Time": ["Time", "Zaman"],
  "Average Power": ["Rod-Average Linear Power", "Çubuk ortalama lineer gücü"],
  "Fuel Stack Axial Extention": ["Fuel Stack Axial Extension", "Yakıt sütunu eksenel uzaması"],
  "Cladding Axial Extention": ["Cladding Axial Extension", "Zarf eksenel uzaması"],
  "Plenum Gas Temperature": ["Plenum Gas Temperature", "Plenum gazı sıcaklığı"],
  "Plenum Pressure": ["Plenum Gas Pressure", "Plenum gazı basıncı"],
  "Total Void Volume": ["Total Void Volume", "Toplam serbest gaz hacmi"],
  "Average Fuel Temperature": ["Average Fuel Temperature", "Ortalama yakıt sıcaklığı"],
  "Fuelled Region Stored Energy": ["Fueled Region Stored Energy", "Yakıtlı bölgede depolanan enerji"],
  "Rod Average Burnup": ["Rod-Average Burnup", "Çubuk ortalama yanması"],
  "Fission Gas Release": ["Fission Gas Release", "Fisyon gazı salımı"],
  "Cladding Axial Strain": ["Cladding Axial Strain", "Zarf eksenel gerinimi"],
  "Cladding Hoop Strain": ["Cladding Hoop Strain", "Zarf çevresel gerinimi"],
  "Cladding Radial Strain": ["Cladding Radial Strain", "Zarf radyal gerinimi"],
  "Cladding Perm Axial Strain": ["Cladding Permanent Axial Strain", "Zarf kalıcı eksenel gerinimi"],
  "Cladding Perm Hoop Strain": ["Cladding Permanent Hoop Strain", "Zarf kalıcı çevresel gerinimi"],
  "Cladding Perm Radial Strain": ["Cladding Permanent Radial Strain", "Zarf kalıcı radyal gerinimi"],
  "Cladding Axial Stress": ["Cladding Axial Stress", "Zarf eksenel gerilmesi"],
  "Cladding Hoop Stress": ["Cladding Hoop Stress", "Zarf çevresel gerilmesi"],
  "Effective Cladding Stress": ["Cladding Effective Stress", "Zarf eşdeğer gerilmesi"],
  "Structural Radial Gap": ["Structural Radial Gap", "Yapısal radyal boşluk"],
  "Gap Conductance": ["Gap Conductance", "Boşluk iletkenliği"],
  "Fuel Duty Index": ["Fuel Duty Index", "Yakıt görev indeksi (FDI)"],
  "Oxide Thickness": ["Oxide Thickness", "oksit kalınlığı"],
  "Hydrogen Concentration": ["Hydrogen Concentration", "hidrojen derişimi"],
  "Surface Heat Flux": ["Surface Heat Flux", "Yüzey ısı akısı"],
  "Coolant Density": ["Coolant Density", "Soğutucu yoğunluğu"],
  "Coolant Mass Flux": ["Coolant Mass Flux", "Soğutucu kütle akısı"],
  "Coolant Pressure": ["Coolant Pressure", "Soğutucu basıncı"],
  "Stored Energy": ["Fuel Stored Energy", "Yakıtta depolanan enerji"],
  "Fuel Centerline Temperature": ["Fuel Centerline Temperature", "Yakıt merkez sıcaklığı"],
  "Fuel Pellet Surface Temperature": ["Fuel Pellet Surface Temperature", "Yakıt peleti yüzey sıcaklığı"],
  "Fuel Volume Average Temperature": ["Fuel Volume-Average Temperature", "Yakıt hacimsel ortalama sıcaklığı"],
  "Cladding Inside Temperature": ["Cladding Inner Surface Temperature", "Zarf iç yüzey sıcaklığı"],
  "Cladding Average Temperature": ["Cladding Average Temperature", "Zarf ortalama sıcaklığı"],
  "Cladding Outside Temperature": ["Cladding Outer Surface Temperature", "Zarf dış yüzey sıcaklığı"],
  "Oxide Surface Temperature": ["Oxide Surface Temperature", "Oksit yüzey sıcaklığı"],
  "Bulk Coolant Temperature": ["Bulk Coolant Temperature", "Soğutucu yığın sıcaklığı"],
  "Fuel Surface Displacement": ["Fuel Surface Radial Displacement", "Yakıt yüzeyi radyal yer değiştirmesi"],
  "Gap Gas Pressure": ["Gap Gas Pressure", "Boşluk gazı basıncı"],
  "Axial Power": ["Nodal Linear Power", "Düğüm lineer gücü"],
  "Gap Interface Pressure": ["Fuel-Cladding Interface Pressure", "Yakıt-zarf arayüz basıncı"],
  "Fuel Surface Axial Strain": ["Fuel Surface Axial Strain", "Yakıt yüzeyi eksenel gerinimi"],
  "Cladding Elastic Hoop Strain": ["Cladding Elastic Hoop Strain", "Zarf elastik çevresel gerinimi"],
  "Cladding Elastic Axial Strain": ["Cladding Elastic Axial Strain", "Zarf elastik eksenel gerinimi"],
  "Cladding Elastic Radial Strain": ["Cladding Elastic Radial Strain", "Zarf elastik radyal gerinimi"],
  "Nodal FGR": ["Nodal Fission Gas Release", "Düğüm fisyon gazı salımı"],
  "Nodal Burnup": ["Nodal Burnup", "Düğüm yanması"],
  "Fuel Swelling Rate": ["Fuel Swelling Rate", "Yakıt şişme hızı"],
  "Cladding Creep Rate": ["Cladding Hoop Creep Rate", "Zarf çevresel sünme hızı"],
  "Fuel Rod Mesh Temperatures": ["Fuel Rod Temperature", "Yakıt çubuğu sıcaklığı"],
};
// 'İngiliz|SI' birim çifti: SI = (değer + kayma) * çarpan
const CONVERT = {
  "F|K": [0.5555555555555556, 459.67],
  "kW/ft|kW/m": [3.280839895013123, 0],
  "in|mm": [25.4, 0],
  "mils|mm": [0.0254, 0],
  "mils|microns": [25.4, 0],
  "psia|mpa": [0.006894757, 0],
  "in^3|cm^3": [16.387064, 0],
  "Btu/lbm|j/kg": [2326, 0],
  "BTU/(hr-ft^2-F)|W/(m^2K)": [5.678263, 0],
  "Btu/(hr-ft^2)|W/(m^2)": [3.154591, 0],
  "lbm/ft^3|kg/m^3": [16.018463, 0],
  "lb/(hr-ft^2)|kg/(s-m^2)": [0.00135623, 0],
  "in/in/s|m/m/s": [1, 0],
};
// Özet tablosu: [değişken numarası, hangi değer]
const SUMMARY = [[122, "max"], [125, "max"], [130, "max"], [108, "absmax"], [109, "max"], [102, "absmax"], [105, "absmax"], [131, "max"], [6, "max"], [115, "max"], [140, "max"], [142, "max"], [10, "last"], [11, "last"]];
const UNITS = {
  "F": "°F",
  "C": "°C",
  "mpa": "MPa",
  "in^3": "in³",
  "cm^3": "cm³",
  "j/kg": "J/kg",
  "mils": "mil",
  "microns": "µm",
  "BTU/(hr-ft^2-F)": "Btu/(h·ft²·°F)",
  "W/(m^2K)": "W/(m²·K)",
  "Btu/(hr-ft^2)": "Btu/(h·ft²)",
  "W/(m^2)": "W/m²",
  "lbm/ft^3": "lbm/ft³",
  "kg/m^3": "kg/m³",
  "lb/(hr-ft^2)": "lbm/(h·ft²)",
  "kg/(s-m^2)": "kg/(m²·s)",
};
const INFERNO = ["#000004", "#040312", "#0b0724", "#150b37", "#210c4a", "#2f0a5b", "#3d0965", "#4a0c6b", "#57106e", "#64156e", "#71196e", "#7d1e6d", "#8a226a", "#972766", "#a32c61", "#b0315b", "#bc3754", "#c73e4c", "#d24644", "#db503b", "#e45a31", "#eb6628", "#f1731d", "#f68013", "#f98e09", "#fb9d07", "#fcac11", "#fbbc21", "#f9cb35", "#f5db4c", "#f2ea69", "#f3f68a", "#fcffa4"];
const VIRIDIS = ["#440154", "#470d60", "#48186a", "#482374", "#472d7b", "#453781", "#424086", "#3e4989", "#3b528b", "#375b8d", "#33638d", "#2f6b8e", "#2c728e", "#297a8e", "#26828e", "#23898e", "#21918c", "#1f988b", "#1fa088", "#22a785", "#28ae80", "#32b67a", "#3fbc73", "#4ec36b", "#5ec962", "#70cf57", "#84d44b", "#98d83e", "#addc30", "#c2df23", "#d8e219", "#ece51b", "#fde725"];

const isTime = i => i < 100;

/** FRAPCON'un ad ve birimini seçilen dilde yazar. */
function label(l, lang) {
  let alloy = '', key = l.name;
  for (const tail of ['Oxide Thickness', 'Hydrogen Concentration'])
    if (l.name.endsWith(' ' + tail)) { alloy = l.name.slice(0, -tail.length).replace('(TM)', ''); key = tail; }
  const name = alloy + (NAMES[key] ?? [key, key])[lang === 'tr' ? 1 : 0];
  return l.unit === 'na' ? name : `${name} (${unitText(l.unit, lang)})`;
}
const unitText = (unit, lang) => unit === 'days' && lang === 'tr' ? 'gün' : UNITS[unit] ?? unit;

function num(s) {
  if (s.includes('*')) return NaN;  // Fortran alan taşması
  s = s.replace(/(\d)([+-]\d{3})$/, '$1E$2');  // 0.12345-100 -> E-100
  if (/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(s)) return Number(s);
  if (/^[+-]?nan$/i.test(s)) return NaN;
  if (/^[+-]?inf(inity)?$/i.test(s)) return s[0] === '-' ? -Infinity : Infinity;
  throw new Error(s);
}

/** Döndürür: ids (dosyadaki sıra), labels {no: {name, unit, us, si}}, data {no: Float64Array}, skipped.
 *  data düzdür: [adım], [adım][eksenel] ya da [adım][radyal][eksenel]. */
function parse(text, lang = 'tr') {
  const bad = () => new Error(TEXT[lang].not_plot);
  text = text.replace(/\r\n?/g, '\n');
  const [head, ...steps] = text.split(/^\s*===next time step.*$/m);
  // başlıktaki serbest "For Case" metni karışmasın: yalnız "data" satırından sonrası okunur
  const start = /^\s*data\s*$/m.exec(head);
  const body = start ? head.slice(start.index + start[0].length) : head;
  const end = body.indexOf('end data');
  const names = end < 0 ? body : body.slice(0, end), sizes = end < 0 ? '' : body.slice(end);
  const naxn = Number(/^\s*naxn=\s*(\d+)/m.exec(sizes)?.[1]), nmesh = Number(/^\s*nmesh=\s*(\d+)/m.exec(sizes)?.[1]);
  if (!steps.length || !naxn || !nmesh) throw bad();
  const isSI = /^\s*unit=\s*F/m.test(sizes);  // F: SI, T: İngiliz birimleri

  const labels = {}, ids = [];
  for (const line of names.split('\n')) {
    const p = /^\s*(\d+)\s+(\S+)\s+(\S+)\s+(\S.*?)\s*$/.exec(line);
    if (!p) continue;
    const i = Number(p[1]);
    if (!labels[i]) ids.push(i);
    labels[i] = { name: p[4], unit: isSI ? p[3] : p[2], us: p[2], si: p[3] };
  }
  if (!labels[1]) throw bad();

  const size = i => isTime(i) ? 1 : i < 200 ? naxn : nmesh * naxn;
  const data = Object.fromEntries(ids.map(i => [i, []]));
  let skipped = 0;
  steps.forEach((step, k) => {
    const rows = Object.fromEntries(ids.map(i => [i, []]));
    let broken = k === steps.length - 1 && !text.endsWith('\n');  // son sayı yarım yazılmış olabilir
    for (const line of step.split('\n')) {
      const p = line.replaceAll('*'.repeat(13), ' * ').trim().split(/\s+/);  // e13.5: yan yana taşan alanlar birleşik yazılır
      if (!/^\d+$/.test(p[0]) || !rows[Number(p[0])]) continue;
      try { rows[Number(p[0])].push(...p.slice(1).map(num)); } catch { broken = true; }
    }
    if (broken || ids.some(i => rows[i].length !== size(i))) skipped++;  // yarıda kesilmiş koşunun eksik son adımı
    else for (const i of ids) for (const v of rows[i]) data[i].push(v);
  });
  if (skipped === steps.length) throw new Error(TEXT[lang].no_step);
  for (const i of ids) data[i] = Float64Array.from(data[i]);
  return { ids, labels, data, naxn, nmesh, skipped };
}

/** Değeri unit biriminden want birimine çevirir; us ve si değişkenin İngiliz ve SI birimleri. */
function rescale(v, unit, want, us, si) {
  if (unit === want) return v;
  const [factor, shift] = CONVERT[`${us}|${si}`];
  v = unit === us ? (v + shift) * factor : unit === 'C' ? v + 273.15 : v;
  return want === us ? v / factor - shift : want === 'C' ? v - 273.15 : v;
}

/** system: 0 dosyadaki, 1 SI (K), 2 SI (°C), 3 İngiliz. Tanınmayan birim olduğu gibi kalır. */
function convert(run, system) {
  const labels = {}, data = {};
  for (const i of run.ids) {
    const l = run.labels[i], { unit, us, si } = l;
    const want = CONVERT[`${us}|${si}`] ? [unit, si, si === 'K' ? 'C' : si, us][system] : unit;
    labels[i] = { ...l, unit: want };
    data[i] = want === unit ? run.data[i] : run.data[i].map(v => rescale(v, unit, want, us, si));
  }
  return { ...run, labels, data };
}

/** xs artan dizisinde doğrusal enterpolasyon; aralık dışında değer uydurulmaz (NaN). */
function interp(x, xs, at) {
  const n = xs.length;
  if (!(x >= xs[0] && x <= xs[n - 1])) return NaN;
  let lo = 0, hi = n - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (xs[mid] <= x) lo = mid; else hi = mid - 1; }
  if (xs[lo] === x) return at(lo);
  return at(lo) + (at(lo + 1) - at(lo)) / (xs[lo + 1] - xs[lo]) * (x - xs[lo]);
}

/** Öteki koşuların ana koşudan farkı, ana koşunun günlerinde: {made, failed: farkı alınamayanların adları}. */
function differences(runs, mode, y, x) {
  const base = runs[0], made = [], failed = [];
  for (const run of runs.slice(1)) {
    if (!run.data[y] || mode && (run.naxn !== base.naxn || y >= 200 && run.nmesh !== base.nmesh)) { failed.push(run.name); continue; }
    const v = run.data[y], n = v.length / run.data[1].length, days = base.data[1];
    const diff = base.data[y].map((b, k) => interp(days[Math.floor(k / n)], run.data[1], s => v[s * n + k % n]) - b);
    made.push({ ...base, name: `${run.name} − ${base.name}`, data: { 1: days, [x]: base.data[x], [y]: diff } });
  }
  return { made, failed };
}

/** SUMMARY'deki her büyüklük için {id, kind, value, day, node: eksenel düğüm ya da null}. */
function summary(run) {
  const rows = [];
  for (const [id, kind] of SUMMARY) {
    const v = run.data[id];
    if (!v?.some(Number.isFinite)) continue;
    let at = v.length - 1;
    if (kind !== 'last') {
      let best = -Infinity;
      v.forEach((c, k) => { const s = kind === 'absmax' ? Math.abs(c) : c; if (Number.isFinite(c) && s > best) { best = s; at = k; } });
    }
    const n = isTime(id) ? 1 : run.naxn;
    rows.push({ id, kind, value: v[at], day: run.data[1][Math.floor(at / n)], node: isTime(id) ? null : at % n + 1 });
  }
  return rows;
}

/** Türkçe Excel ; ayraç ve ondalık virgül, İngilizce Excel / Python / MATLAB virgül ayraç ve nokta bekler. */
function toCsv(rows, lang, separator) {
  const [normal, point] = lang === 'tr' ? [';', ','] : [',', '.'];
  const sep = separator ?? normal;
  return rows.map(row => row.map(c => {
    const s = typeof c === 'number' ? String(c).replace('.', point) : String(c);
    return s.includes(sep) || /["\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
  }).join(sep) + '\r\n').join('');
}

/** Python'un %g biçimi. */
function g(v, digits = 6) {
  if (!Number.isFinite(v)) return Number.isNaN(v) ? 'nan' : v > 0 ? 'inf' : '-inf';
  if (v === 0) return '0';
  const [m, e] = v.toExponential(digits - 1).split('e');
  if (e < -4 || e >= digits) return `${Number(m)}e${e[0]}${e.slice(1).padStart(2, '0')}`;
  return String(Number(v.toPrecision(digits)));
}

const core = { TEXT, CONVERT, INFERNO, VIRIDIS, label, unitText, num, parse, rescale, convert, interp, differences, summary, toCsv, g };
if (typeof module === 'object') module.exports = core; else globalThis.core = core;
})();
