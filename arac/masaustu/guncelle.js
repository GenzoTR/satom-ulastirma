// Ders dosyasının güncellenmesi: GitHub'dan (otomatik) ya da USB'den (elle)
const { app, session } = require('electron');
const fs = require('fs'), path = require('path'), crypto = require('crypto'), zlib = require('zlib');
const KAYNAK = !app.isPackaged && process.env.SATOM_KAYNAK ? [process.env.SATOM_KAYNAK] : [
  'https://raw.githubusercontent.com/GenzoTR/satom-ulastirma/main/',
  'https://cdn.jsdelivr.net/gh/GenzoTR/satom-ulastirma@main/'];
const PAKET = path.join(__dirname, 'app', 'index.html');
const klasor = () => { const k = path.join(app.getPath('userData'), 'dersler'); fs.mkdirSync(path.join(k, 'parca'), { recursive: true }); return k; };
const ozet = b => crypto.createHash('sha256').update(b).digest('hex');
const surumOku = b => +(/<meta name="satom-surum" content="(\d+)">/.exec(b.subarray(0, 4000).toString('utf8'))?.[1] || 0);
const etiketOku = b => /<meta name="satom-etiket" content="(\d+\.\d+\.\d+)">/.exec(b.subarray(0, 4000).toString('utf8'))?.[1] || String(surumOku(b));
const bas = f => { const h = fs.openSync(f, 'r'), b = Buffer.alloc(4000); fs.readSync(h, b, 0, 4000, 0); fs.closeSync(h); return b; };
const kayit = () => { try { return JSON.parse(fs.readFileSync(path.join(klasor(), 'kayit.json'), 'utf8')); } catch { return {}; } };
const yaz = (ad, v) => { const f = path.join(klasor(), ad), g = f + '.yeni'; fs.writeFileSync(g, v); fs.renameSync(g, f); };
const paketSurum = () => surumOku(bas(PAKET));
/* açılacak ders dosyası: indirilen sürüm yeni ve sağlamsa o, değilse kurulumla gelen */
function sec() {
  const p = paketSurum(), k = kayit();
  try {
    if (k.surum > p && k.bozuk !== k.surum) { const f = path.join(klasor(), k.dosya); if (ozet(fs.readFileSync(f)) === k.sha256) return { dosya: f, surum: k.surum, etiket: etiketOku(bas(f)) }; }
  } catch { /* kurulumla gelen sürüme dön */ }
  return { dosya: PAKET, surum: p, etiket: etiketOku(bas(PAKET)) };
}
function yerlestir(html, sha) {
  const surum = surumOku(html), eski = kayit(), dosya = `ders-${surum}.html`;
  yaz(dosya, html); yaz('kayit.json', JSON.stringify({ surum, dosya, sha256: sha, bozuk: eski.bozuk }));
  return { surum, etiket: etiketOku(html) };
}
/* açılışta eski sürümlerin dosyalarını temizle */
function temizle(acik) { const k = kayit(); for (const f of fs.readdirSync(klasor())) if (/^ders-\d+\.html(\.yeni)?$/.test(f) && f !== k.dosya && path.join(klasor(), f) !== acik) try { fs.unlinkSync(path.join(klasor(), f)); } catch {} }
async function getir(yol, enCok) {
  const s = session.fromPartition('guncelleme'); let hata;
  for (const k of KAYNAK) try {
    const r = await s.fetch(k + yol, { cache: 'no-cache', signal: AbortSignal.timeout(120000) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const b = Buffer.from(await r.arrayBuffer()); if (b.length > enCok) throw new Error('beklenenden büyük'); return b;
  } catch (e) { hata = e; }
  throw hata;
}
let suruyor = null;
/* dönen: {durum:'guncel'|'hazir', surum, not} */
const denetle = elle => suruyor ??= (async () => {
  const j = JSON.parse((await getir('surum.json', 1e6)).toString('utf8')), k = kayit(), var_ = Math.max(paketSurum(), k.surum || 0);
  if (!Number.isInteger(j.surum) || !Array.isArray(j.parcalar) || !j.parcalar.every(h => /^[0-9a-f]{64}$/.test(h)) || !(j.boyut < 4e8)) throw new Error('sürüm bilgisi okunamadı');
  if (j.surum <= var_) return { durum: k.surum > acikSurum && k.bozuk !== k.surum ? 'hazir' : 'guncel', surum: var_, etiket: k.surum > acikSurum ? etiketOku(bas(path.join(klasor(), k.dosya))) : '' };
  const pk = path.join(klasor(), 'parca'), al = async h => {
    const f = path.join(pk, h); try { const b = fs.readFileSync(f); if (ozet(b) === h) return b; } catch {}
    const b = zlib.gunzipSync(await getir(`parca/${h}.gz`, 6e7), { maxOutputLength: 6e7 }); if (ozet(b) !== h) throw new Error('parça bozuk indi');
    fs.writeFileSync(f, b); return b;
  };
  const L = []; for (const h of j.parcalar) L.push(await al(h));
  const html = Buffer.concat(L); if (html.length !== j.boyut || ozet(html) !== j.sha256 || surumOku(html) !== j.surum) throw new Error('indirilen dosya doğrulanamadı');
  yerlestir(html, j.sha256);
  for (const f of fs.readdirSync(pk)) if (!j.parcalar.includes(f)) fs.unlinkSync(path.join(pk, f));
  return { durum: 'hazir', surum: j.surum, etiket: etiketOku(html), not: String(j.not || '').replace(/^Sürüm [\d.]+: /, '') };
})().finally(() => { suruyor = null; });
/* kurulumla gelen dosyayı parçalara ayırıp önbelleğe koy: ilk güncellemede de yalnız değişen parçalar iner */
function onbellek() {
  const pk = path.join(klasor(), 'parca'), l = JSON.parse(fs.readFileSync(path.join(__dirname, 'app', 'parcalar.json'), 'utf8'));
  if (kayit().surum || fs.readdirSync(pk).length) return; const b = fs.readFileSync(PAKET); let i = 0;
  for (const [h, n] of l) { fs.writeFileSync(path.join(pk, h), b.subarray(i, i + n)); i += n; }
}
function dosyadan(f) {
  const b = fs.readFileSync(f), n = surumOku(b), son = b.subarray(-200).toString('utf8').trimEnd();
  if (!n || !b.includes('<title>SATOM Ulaştırma Hizmetleri</title>') || !son.endsWith('</html>')) throw new Error('Bu dosya bir SATOM ders dosyası değil.');
  const v = Math.max(paketSurum(), kayit().surum || 0); if (n <= v) throw new Error(`Seçtiğiniz dosya sürüm ${etiketOku(b)}. Bu bilgisayarda bu sürüm ya da daha yenisi zaten var.`);
  return yerlestir(b, ozet(b));
}
let acikSurum = 0;
module.exports = { sec, denetle, dosyadan, temizle, onbellek, bozuk: n => { const k = kayit(); if (k.surum === n) yaz('kayit.json', JSON.stringify({ ...k, bozuk: n })); }, ac: n => { acikSurum = n; } };
