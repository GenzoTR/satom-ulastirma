// SATOM Ulaştırma Hizmetleri masaüstü uygulaması
const { app, BrowserWindow, Menu, session, dialog } = require('electron');
const path = require('path');
app.setPath('userData', process.env.SATOM_VERI && !app.isPackaged ? process.env.SATOM_VERI : path.join(app.getPath('appData'), 'SATOM-Ulastirma'));
const G = require('./guncelle.js');
const BULUT = 'https://satom-ulastirma-default-rtdb.europe-west1.firebasedatabase.app/';
let win, acik;
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(baslat);
}
app.on('window-all-closed', () => app.quit());

function baslat() {
  Menu.setApplicationMenu(null);
  const ses = session.defaultSession;
  // ders sayfası yalnız çalışma kayıtlarının tutulduğu adrese bağlanabilir; güncellemeyi yalnız guncelle.js ayrı oturumda indirir
  ses.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*'] }, (d, cb) => cb({ cancel: !d.url.startsWith(BULUT) }));
  ses.setPermissionRequestHandler((wc, izin, cb) => cb(['fullscreen', 'pointerLock'].includes(izin)));
  win = new BrowserWindow({
    width: 1366, height: 768, minWidth: 800, minHeight: 560, show: false, backgroundColor: '#12323c',
    title: 'SATOM Ulaştırma Hizmetleri', icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false, autoplayPolicy: 'no-user-gesture-required' }
  });
  win.maximize(); win.show();
  const wc = win.webContents;
  wc.setUserAgent(wc.getUserAgent() + ' SatomBulut/1'); // sayfa, bu programın internet kaydına izin verdiğini buradan anlar
  wc.setWindowOpenHandler(() => ({ action: 'deny' }));
  wc.on('will-navigate', (e, u) => { e.preventDefault(); if (u === 'satom-islem:guncelle') pencere(); if (u === 'satom-islem:yenile') yukle(); });
  wc.on('before-input-event', (e, i) => {
    if (i.type !== 'keyDown') return;
    if (i.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
    const z = i.control && { '+': .5, '=': .5, '-': -.5, '0': 0 }[i.key];
    if (z !== undefined && z !== false) { wc.setZoomLevel(z ? Math.max(-3, Math.min(3, wc.getZoomLevel() + z)) : 0); e.preventDefault(); }
  });
  wc.on('did-finish-load', saglik);
  yukle();
  setTimeout(() => { try { G.onbellek(); } catch {} otomatik(); }, 12000);
  setInterval(otomatik, 4 * 3600e3);
}
function yukle() { acik = G.sec(); G.ac(acik.surum); G.temizle(acik.dosya); win.loadFile(acik.dosya); }
/* yeni sürüm açılamazsa kurulumla gelen sürüme dönülür */
async function saglik() {
  const iyi = await win.webContents.executeJavaScript('typeof giris=="function"&&typeof ders=="function"&&!!document.getElementById("login")').catch(() => false);
  if (!iyi) { if (acik.dosya.includes('dersler')) { G.bozuk(acik.surum); yukle(); } return; }
  win.webContents.executeJavaScript(`(()=>{const b=document.createElement('button');b.type='button';b.className='ts-ac satom-surum';b.textContent='🔄 Sürüm ${acik.etiket}';b.title='Güncelleme';b.onclick=()=>location.href='satom-islem:guncelle';document.querySelector('#portal .brand .ts-ac')?.before(b);
  const s=document.createElement('style');s.textContent='#portal .brand .satom-surum+.ts-ac{margin-left:0}#satom-haber{position:fixed;right:1em;bottom:1em;z-index:95;background:#fff;color:#14212b;border-left:.4em solid #157347;border-radius:.7em;box-shadow:0 .4em 1.6em #0006;padding:.8em 1em;max-width:24em}#satom-haber button{margin:.5em .4em 0 0;background:#fff;color:#14212b;border:1px solid #9fb0b8}#satom-haber button.y{background:#157347;color:#fff}';document.head.append(s)})()`).catch(() => {});
}
function haber(r) {
  const v = JSON.stringify({ s: r.etiket || r.surum, n: r.not || '' });
  win.webContents.executeJavaScript(`(()=>{document.getElementById('satom-haber')?.remove();const v=${v},d=document.createElement('div');d.id='satom-haber';d.setAttribute('role','status');const b=document.createElement('b');b.textContent='✔ Sürüm '+v.s+' indirildi';const p=document.createElement('div');p.textContent=(v.n?v.n+' ':'')+'Bir sonraki açılışta kendiliğinden kullanılacak.';const y=document.createElement('button');y.className='y';y.textContent='Şimdi aç';y.onclick=()=>location.href='satom-islem:yenile';const k=document.createElement('button');k.textContent='Sonra';k.onclick=()=>d.remove();d.append(b,p,y,k);document.body.append(d);setTimeout(()=>d.remove(),25000)})()`).catch(() => {});
}
async function otomatik() { try { const r = await G.denetle(); if (r.durum === 'hazir') haber(r); } catch { /* internet yoksa sessizce geç */ } }
async function pencere() {
  const { response } = await dialog.showMessageBox(win, { type: 'info', title: 'Güncelleme', message: `Kullandığınız sürüm: ${acik.etiket}`, detail: 'Uygulama, internet varken yeni sürümü kendiliğinden indirir. İnternet yoksa yeni ders dosyasını (HTML) USB bellekten seçebilirsiniz.', buttons: ['İnternetten denetle', 'Dosyadan güncelle', 'Kapat'], defaultId: 0, cancelId: 2, noLink: true });
  try {
    if (response === 0) { const r = await G.denetle(); if (r.durum === 'hazir') haber(r); else dialog.showMessageBox(win, { type: 'info', title: 'Güncelleme', message: 'En yeni sürümü kullanıyorsunuz.' }); }
    if (response === 1) {
      const s = await dialog.showOpenDialog(win, { title: 'Yeni ders dosyasını seçin', filters: [{ name: 'SATOM ders dosyası', extensions: ['html'] }], properties: ['openFile'] });
      if (!s.canceled) haber(G.dosyadan(s.filePaths[0]));
    }
  } catch (e) { dialog.showMessageBox(win, { type: 'warning', title: 'Güncelleme', message: response === 1 ? e.message : 'Güncelleme indirilemedi.', detail: response === 1 ? '' : 'İnternet bağlantısını denetleyin. Okul ağı GitHub adresini engelliyor olabilir. (' + e.message + ')' }); }
}
