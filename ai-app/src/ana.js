// BASE Asistan masaüstü uygulaması: sitedeki asistanı kendi penceresinde ve simgesiyle açar.
// Uygulamada API anahtarı yoktur; sorular sitenin sunucusuna gider. Site adresi src/ayar.json içindedir.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { app, BrowserWindow, Menu, shell } from "electron";

const yol = (ad) => fileURLToPath(new URL(ad, import.meta.url));
const { adres } = JSON.parse(readFileSync(yol("ayar.json"), "utf8"));
const SAYFA = new URL("/asistan.html?uygulama=1", adres).href;

let pencere = null;

function ac() {
  pencere = new BrowserWindow({
    width: 460,
    height: 760,
    minWidth: 340,
    minHeight: 480,
    title: "BASE Asistan",
    icon: yol("../simge/simge.png"),
    backgroundColor: "#2a1d17",
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false },
  });
  const w = pencere.webContents;

  // Yalnız asistan sayfası bu pencerede açılır; diğer bağlantılar tarayıcıya gider
  const disarida = (url) => {
    if (/^https?:/.test(url)) shell.openExternal(url);
  };
  w.on("will-navigate", (e) => {
    if (e.url === SAYFA) return;
    e.preventDefault();
    disarida(e.url);
  });
  w.setWindowOpenHandler(({ url }) => {
    disarida(url);
    return { action: "deny" };
  });
  w.session.setPermissionRequestHandler((_, __, yanit) => yanit(false));

  const ulasilamadi = () => pencere.loadFile(yol("baglanti-yok.html"), { query: { sayfa: SAYFA } });
  w.on("did-fail-load", (_, kod, __, url, anaCerceve) => {
    if (anaCerceve && kod !== -3 && url === SAYFA) ulasilamadi(); // -3: gezinme iptal edildi
  });
  w.on("did-navigate", (_, url, durum) => {
    if (url === SAYFA && durum >= 400) ulasilamadi();
  });
  pencere.loadURL(SAYFA).catch(() => {}); // hata did-fail-load ile ele alınır
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on("second-instance", () => {
    if (pencere?.isMinimized()) pencere.restore();
    pencere?.focus();
  });
  app.on("window-all-closed", () => app.quit());
  app.whenReady().then(() => {
    app.setAppUserModelId("tr.base.asistan");
    Menu.setApplicationMenu(null);
    ac();
  });
}
