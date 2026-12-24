// Şifre kasası masaüstü uygulaması. Arayüz web/index.html; kasa verisi bu bilgisayarda
// %APPDATA%\SifreKasasi altında, ana şifreyle şifreli olarak durur.
// Arayüz internete hiç bağlanmaz. Ana süreç yalnızca GitHub Releases'tan güncelleme kontrolü yapar
// (electron-updater kendi oturumunu kullanır; kasa sayfasının ağ engeli bundan etkilenmez).
const { app, BrowserWindow, Menu, Tray, nativeImage, shell, session, dialog } = require('electron');
const { autoUpdater } = require('electron-updater');
const fs = require('fs');
const path = require('path');

app.setName('SifreKasasi');
if (!app.requestSingleInstanceLock()) app.quit();

let win = null, tray = null, quitting = false, told = false;
// Sessiz güncellemeden sonra yeniden başlarken pencere açılmasın, uygulama tepside dursun
const hiddenFlag = path.join(app.getPath('userData'), 'start-hidden');
let startHidden = process.argv.includes('--hidden');
try { if (fs.existsSync(hiddenFlag)) { fs.unlinkSync(hiddenFlag); startHidden = true; told = true; } } catch (e) {}
const icon = path.join(__dirname, 'web', 'icon-192.png');
function show() { if (!win) return; if (win.isMinimized()) win.restore(); win.show(); win.focus(); checkUpdates(false, true); }
function lockVault() { win?.webContents.executeJavaScript("document.getElementById('lockNow')?.click()").catch(() => {}); }
function quit() { quitting = true; app.quit(); }

// Çarpıya basınca pencere kapanmaz, saatin yanındaki simge alanına (sistem tepsisi) iner.
// Uygulamadan tamamen çıkmak için tepsi simgesine sağ tıklayıp "Çıkış" seçilir.
function createTray() {
  tray = new Tray(nativeImage.createFromPath(icon).resize({ width: 16, height: 16 }));
  tray.setToolTip('Şifre kasası');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Şifre kasasını aç', click: show },
    { label: 'Kasayı kilitle', click: lockVault },
    { type: 'separator' },
    { label: 'Güncellemeleri denetle', click: () => checkUpdates(true) },
    { type: 'separator' },
    { label: 'Çıkış', click: quit }
  ]));
  tray.on('click', show);
  tray.on('double-click', show);
}

function createWindow() {
  win = new BrowserWindow({
    width: 1100, height: 760, minWidth: 380, minHeight: 500,
    title: 'Şifre kasası', backgroundColor: '#1240e0',
    icon: path.join(__dirname, 'web', 'icon-512.png'),
    show: !startHidden,
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false, devTools: !app.isPackaged }
  });
  win.on('close', e => {
    if (quitting) return;
    e.preventDefault(); win.hide();
    if (ready) setTimeout(installNow, 1500);   // indirilmiş güncelleme varsa pencere kapanınca sessizce kurulur
    if (!told && process.platform === 'win32') { told = true; tray?.displayBalloon({ title: 'Şifre kasası arka planda çalışıyor', content: 'Açmak için saatin yanındaki simgeye tıkla. Tamamen kapatmak için simgeye sağ tıklayıp Çıkış seç.', iconType: 'info' }); }
  });
  win.loadFile(path.join(__dirname, 'web', 'index.html'));
  // Uygulama içinde başka sayfaya gidilmez; web adresleri varsayılan tarayıcıda açılır.
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:\/\//i.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file://')) { e.preventDefault(); if (/^https?:\/\//i.test(url)) shell.openExternal(url); } });
}

/* ---------- otomatik güncelleme ---------- */
let manualCheck = false, ready = false, lastCheck = 0;
function installNow() {
  if (!ready || quitting || (win && win.isVisible())) return;
  try { fs.writeFileSync(hiddenFlag, '1'); } catch (e) {}
  quitting = true;
  autoUpdater.quitAndInstall(true, true);   // sessiz kurulum, ardından uygulamayı yeniden başlat
}
function checkUpdates(manual, throttled) {
  if (!app.isPackaged) return;
  if (throttled && Date.now() - lastCheck < 15 * 60 * 1000) return;   // pencere her açıldığında en fazla 15 dakikada bir
  lastCheck = Date.now();
  manualCheck = manual;
  autoUpdater.checkForUpdates().catch(() => {
    if (manual) dialog.showMessageBox({ type: 'warning', title: 'Şifre kasası', message: 'Güncelleme denetlenemedi. İnternet bağlantını kontrol et.' });
  });
}
function setupUpdates() {
  if (!app.isPackaged) return;
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;   // "Çıkış" seçilince sessizce kurulur
  autoUpdater.on('update-not-available', () => {
    if (manualCheck) dialog.showMessageBox({ type: 'info', title: 'Şifre kasası', message: 'En güncel sürümü kullanıyorsun.' });
    manualCheck = false;
  });
  autoUpdater.on('error', () => { manualCheck = false; });
  // Soru sorulmaz: güncelleme arka planda iner; uygulama tepsideyken (pencere kapalıyken) sessizce kurulur
  // ve tekrar tepside başlar. Pencere açıkken kullanıcı rahatsız edilmez, pencereyi kapattığında kurulur.
  autoUpdater.on('update-downloaded', () => {
    ready = true;
    if (manualCheck && win?.isVisible()) dialog.showMessageBox({ type: 'info', title: 'Şifre kasası', message: 'Güncelleme indirildi. Pencereyi kapattığında arka planda kurulacak.' });
    manualCheck = false;
    installNow();
  });
  setTimeout(() => checkUpdates(false), 10 * 1000);
  setInterval(() => checkUpdates(false), 60 * 60 * 1000);   // arka planda saatte bir
}

app.on('second-instance', show);
app.on('before-quit', () => { quitting = true; });

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  const ses = session.defaultSession;
  // Ağ erişimi: yalnızca uygulamanın kendi dosyaları ve eşleme için GitHub API'si (api.github.com).
  ses.webRequest.onBeforeRequest((d, cb) => cb({ cancel: !(/^(file|devtools|data|blob):/i.test(d.url) || /^https:\/\/api\.github\.com\//i.test(d.url)) }));
  ses.webRequest.onHeadersReceived((d, cb) => cb({ responseHeaders: { ...d.responseHeaders,
    'Content-Security-Policy': ["default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src https://api.github.com; object-src 'none'; frame-src 'none'"] } }));
  ses.setPermissionRequestHandler((wc, perm, cb) => cb(perm === 'clipboard-sanitized-write'));
  createWindow();
  createTray();
  setupUpdates();
});
app.on('window-all-closed', () => { if (quitting) app.quit(); });
