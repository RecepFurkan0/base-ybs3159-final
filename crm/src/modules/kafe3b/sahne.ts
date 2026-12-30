import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { BAR, BINA, birimAlani, birimMasasi, DUVARLAR, GIRIS, MASA, OFIS, ODA2, SAG, sandalyeler, WC, yol, type Nokta } from "../../domain/katOlculeri";
import type { BirimDurumu } from "../../domain/katPlani";

/* BASE'in canlı 3B maketi. React bilmez: Kafe3B.tsx her plan değişiminde `guncelle` çağırır.
   Görünen her kişi ve ışık bir rezervasyondan gelir; yalnız barista, bitki ve buhar dekordur. */

/** Sahnenin bir birimde göstereceği kayıt */
export interface Doluluk { alan: string; u: number; rez: string; durum: BirimDurumu; kisi: number; ogrenci: boolean }
export interface SahneOlaylari {
  tikla: (alan: string, u: number) => void;
  /** İmlecin altındaki birim ve kutudaki yeri; dışarıdayken null */
  uzerinde: (b: { alan: string; u: number; x: number; y: number } | null) => void;
  /** Etiketlerin ekrandaki yeri; kameranın arkasındaysa null */
  etiket: (ad: string, x: number, y: number, gorunur: boolean) => void;
}
export interface Sahne {
  guncelle: (l: readonly Doluluk[], saat: number) => void;
  /** Siteden yeni gelen rezervasyon: kamera kapıdan masaya kadar geleni izler */
  karsila: (rez: string) => void;
  bak: (hedef: string) => void;
  birimeBak: (alan: string, u: number) => void;
  don: (acik: boolean) => void;
  yakinlas: (carpan: number) => void;
  yokEt: () => void;
}

const OLCEK = 40;
const X = (x: number) => (x - 680) / OLCEK;
const Z = (y: number) => (y - 450) / OLCEK;
const DUVAR_BOY = 1.15;
const R = {
  zemin: "#dcc29a", kaide: "#4a3226", duvar: "#f4e8d4", dis: "#e9d8bd", kece: "#b9713f", mese: "#c08a55", koyuMese: "#8a5a35", terracotta: "#b65f3a",
  siyah: "#2b2320", yaprak: "#5f7a45", saksi: "#d8c7ad", ten: "#e6b48f", ogrenci: "#2f6f73", calisan: "#4a2f63", barista: "#2b2320", isik: "#ffb45c", bekleyen: "#e07b39", yeni: "#ffd166",
};
/** Günün ışığı: saat, gökyüzü, güneş rengi, güneş gücü, gök gücü, lamba gücü */
const GUN: readonly [number, string, string, number, number, number][] = [
  [0, "#1b1a2b", "#8fa3d8", 0.5, 0.45, 1], [5, "#2a2740", "#9aa6d6", 0.5, 0.5, 1], [7, "#f0b98d", "#ffb27a", 1.8, 1, 0.55], [10, "#f3e7d5", "#fff0d8", 2.9, 1.45, 0.22],
  [14, "#f5ead9", "#ffedcf", 3, 1.5, 0.2], [17, "#f3b27c", "#ff9a52", 2.4, 1.05, 0.5], [19, "#54365a", "#d98a8a", 0.9, 0.65, 0.9], [21, "#1f1d31", "#8fa3d8", 0.5, 0.45, 1], [24, "#1b1a2b", "#8fa3d8", 0.5, 0.45, 1],
];
/** Hazır bakışlar: hedef nokta (plan birimi), uzaklık, dönüş ve eğim (derece) */
const BAKIS: Record<string, { x: number; y: number; uzak: number; don: number; egim: number }> = {
  genel: { x: 700, y: 545, uzak: 41, don: 22, egim: 47 },
  kus: { x: 680, y: 450, uzak: 40, don: 0, egim: 2 },
  SP1: { x: 195, y: 490, uzak: 13, don: 38, egim: 48 },
  SP2: { x: 700, y: 430, uzak: 16, don: -14, egim: 52 },
  SP3: { x: 680, y: 130, uzak: 25, don: 8, egim: 44 },
  SP4: { x: 1170, y: 410, uzak: 14, don: -42, egim: 48 },
  SP5: { x: 360, y: 780, uzak: 12, don: 150, egim: 50 },
  SP6: { x: 1185, y: 640, uzak: 9.5, don: -38, egim: 46 },
  bar: { x: 930, y: 715, uzak: 9.5, don: -32, egim: 58 },
  giris: { x: GIRIS, y: 800, uzak: 12, don: 14, egim: 56 },
};
const ETIKET: readonly [string, number, number, number][] = [
  ["SP3", 680, 115, 2.3], ["SP1", 195, 480, 2.1], ["SP2", 700, 424, 2.4], ["SP4", 1185, 405, 2.1], ["SP6", 1185, 640, 2.1], ["SP5", 370, 795, 2], ["bar", 940, 715, 2.3], ["giris", GIRIS, 885, 0.2],
];
const ODALAR: readonly [string, number][] = [["SP1", 8], ["SP3", 8], ["SP4", 4], ["SP5", 4], ["SP6", 1]];
const KOLTUK = MASA.y.length * MASA.koltuk * 2;
const EN_COK_KISI = 420;

interface Kisi { ad: string; yol: THREE.Vector2[]; uz: number[]; boy: number; t: number; hedef: 0 | 1; sure: number; bekle: number; renk: THREE.Color; bak: number; masa: boolean; aci: number; beden: number }

const yumusat = (t: number) => t * t * (3 - 2 * t);
const sonum = (hiz: number, dt: number) => 1 - Math.exp(-hiz * dt);
function karma(metin: string): number {
  let h = 2166136261;
  for (const c of metin) h = Math.imul(h ^ c.codePointAt(0)!, 16777619) >>> 0;
  return (h % 1000) / 1000;
}
function tuvalDoku(g: number, h: number, ciz: (c: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const t = document.createElement("canvas");
  t.width = g; t.height = h;
  ciz(t.getContext("2d")!);
  const d = new THREE.CanvasTexture(t);
  d.colorSpace = THREE.SRGBColorSpace;
  d.anisotropy = 4;
  return d;
}

/** WebGL açılamazsa hata fırlatır; çağıran 2B plana döner. */
export function kafeSahnesi(kap: HTMLElement, olay: SahneOlaylari, azHareket: boolean): Sahne {
  const cizici = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  cizici.setPixelRatio(Math.min(devicePixelRatio, 2));
  cizici.shadowMap.enabled = true;
  cizici.shadowMap.type = THREE.PCFShadowMap;
  cizici.shadowMap.autoUpdate = false;
  cizici.toneMapping = THREE.ACESFilmicToneMapping;
  cizici.toneMappingExposure = 1.02;
  cizici.domElement.setAttribute("aria-hidden", "true");
  kap.prepend(cizici.domElement);

  const sahne = new THREE.Scene();
  const gok = new THREE.Color(R.duvar);
  sahne.background = gok;
  const kamera = new THREE.PerspectiveCamera(34, 1, 0.5, 320);
  const kontrol = new OrbitControls(kamera, cizici.domElement);
  Object.assign(kontrol, { enableDamping: true, dampingFactor: 0.08, minDistance: 4, maxDistance: 120, maxPolarAngle: 1.36, autoRotateSpeed: 0.7, zoomSpeed: 0.8 });

  const copler: { dispose: () => void }[] = [];
  const sakla = <T extends { dispose: () => void }>(x: T): T => { copler.push(x); return x; };
  const mat = (renk: string, ek: THREE.MeshStandardMaterialParameters = {}) => sakla(new THREE.MeshStandardMaterial({ color: renk, roughness: 0.82, ...ek }));
  const M = {
    duvar: mat(R.duvar), dis: mat(R.dis), kece: mat(R.kece, { roughness: 1 }), mese: mat(R.mese, { roughness: 0.6 }), koyu: mat(R.koyuMese, { roughness: 0.7 }), siyah: mat(R.siyah, { roughness: 0.45, metalness: 0.3 }),
    kaide: mat(R.kaide), terracotta: mat(R.terracotta, { roughness: 0.9 }), yaprak: mat(R.yaprak, { flatShading: true }), saksi: mat(R.saksi), tezgah: mat("#efe6d8", { roughness: 0.35 }),
    cam: mat("#dfeef0", { transparent: true, opacity: 0.2, roughness: 0.08, depthWrite: false }),
  };
  const kutuG = sakla(new THREE.BoxGeometry(1, 1, 1));
  const sahte = new THREE.Object3D();
  type Kutu = readonly [x: number, y: number, z: number, g: number, h: number, d: number];
  const kutular = (m: THREE.Material, l: readonly Kutu[], golge = true) => {
    const im = sakla(new THREE.InstancedMesh(kutuG, m, l.length));
    l.forEach(([x, y, z, g, h, d], i) => { sahte.position.set(x, y, z); sahte.rotation.set(0, 0, 0); sahte.scale.set(g, h, d); sahte.updateMatrix(); im.setMatrixAt(i, sahte.matrix); });
    im.castShadow = golge; im.receiveShadow = true;
    sahne.add(im);
    return im;
  };

  /* ---- Zemin ve duvarlar ---- */
  const parke = sakla(tuvalDoku(512, 512, (c) => {
    c.fillStyle = R.zemin; c.fillRect(0, 0, 512, 512);
    for (let s = 0; s < 8; s++) for (let k = 0; k < 3; k++) {
      const x = k * 256 - (s % 2) * 128, t = karma(`${s}-${k % 2}`);
      c.fillStyle = `rgb(${120 + t * 60} ${75 + t * 40} ${35 + t * 25} / ${0.06 + t * 0.12})`; c.fillRect(x, s * 64, 256, 64);
      c.fillStyle = "rgb(90 60 35 / 0.28)"; c.fillRect(x, s * 64, 2, 64);
      c.fillRect(0, s * 64, 512, 1.5);
    }
  }));
  parke.wrapS = parke.wrapT = THREE.RepeatWrapping;
  parke.repeat.set(10, 8);
  const zeminM = sakla(new THREE.MeshStandardMaterial({ map: parke, roughness: 0.62 }));
  const zemin = new THREE.Mesh(sakla(new THREE.PlaneGeometry(BINA.g / OLCEK, BINA.h / OLCEK)), zeminM);
  zemin.rotation.x = -Math.PI / 2; zemin.receiveShadow = true;
  sahne.add(zemin);
  kutular(M.kaide, [[0, -0.32, 0, BINA.g / OLCEK + 1.4, 0.6, BINA.h / OLCEK + 1.4]]);
  kutular(M.saksi, [[0, -0.02, Z(840) + 0.55, 3.2, 0.06, 1]]);
  const yerM = sakla(new THREE.ShadowMaterial({ opacity: 0.22 }));
  const yer = new THREE.Mesh(sakla(new THREE.CircleGeometry(70, 48)), yerM);
  yer.rotation.x = -Math.PI / 2; yer.position.y = -0.63; yer.receiveShadow = true;
  sahne.add(yer);

  const duvarKutusu = (tur: string, kalin: number, boy: number, y0 = 0): Kutu[] => DUVARLAR.filter((d) => d.tur === tur).map((d) =>
    [X((d.x1 + d.x2) / 2), y0 + boy / 2, Z((d.y1 + d.y2) / 2), Math.abs(d.x2 - d.x1) / OLCEK + kalin, boy, Math.abs(d.y2 - d.y1) / OLCEK + kalin]);
  kutular(M.dis, duvarKutusu("dis", 0.26, DUVAR_BOY));
  kutular(M.koyu, duvarKutusu("dis", 0.32, 0.07, DUVAR_BOY));
  kutular(M.duvar, duvarKutusu("ic", 0.1, DUVAR_BOY));
  kutular(M.kece, duvarKutusu("kece", 0.12, DUVAR_BOY));
  kutular(M.cam, duvarKutusu("cam", 0.04, DUVAR_BOY), false);
  kutular(M.siyah, [...duvarKutusu("cam", 0.07, 0.05, DUVAR_BOY), ...duvarKutusu("cam", 0.07, 0.04)]);

  /* ---- Mobilya ---- */
  const masalar = [...ODALAR.flatMap(([id, n]) => Array.from({ length: n }, (_, u) => birimMasasi(id, u))), ...MASA.y.map((_, m) => birimMasasi("SP2", m * 20))];
  kutular(M.mese, masalar.map((d): Kutu => [X(d.x + d.g / 2), 0.46, Z(d.y + d.h / 2), d.g / OLCEK, 0.06, d.h / OLCEK]));
  kutular(M.siyah, masalar.flatMap((d) => [0.12, 0.88].map((k): Kutu => [X(d.x + (d.g >= d.h ? d.g * k : d.g / 2)), 0.22, Z(d.y + (d.g >= d.h ? d.h / 2 : d.h * k)), d.g >= d.h ? 0.05 : d.g / OLCEK - 0.1, 0.44, d.g >= d.h ? d.h / OLCEK - 0.1 : 0.05])));

  const koltuklar = [...ODALAR.flatMap(([id, n]) => Array.from({ length: n }, (_, u) => sandalyeler(id, u)).flat()), ...Array.from({ length: KOLTUK }, (_, u) => sandalyeler("SP2", u)[0]!)];
  const parca = (g: number, h: number, d: number, x: number, y: number, z: number) => { const k = new THREE.BoxGeometry(g, h, d); k.translate(x, y, z); return k; };
  const sandalyeG = sakla(mergeGeometries([parca(0.36, 0.07, 0.34, 0, 0.28, 0), parca(0.36, 0.3, 0.06, 0, 0.46, -0.17), parca(0.05, 0.26, 0.05, 0, 0.13, 0), parca(0.28, 0.03, 0.05, 0, 0.02, 0), parca(0.05, 0.03, 0.28, 0, 0.02, 0)]));
  const sandalyeIM = sakla(new THREE.InstancedMesh(sandalyeG, M.terracotta, koltuklar.length));
  koltuklar.forEach((s, i) => { sahte.position.set(X(s.x), 0, Z(s.y)); sahte.rotation.set(0, Math.atan2(s.bak[0], s.bak[1]), 0); sahte.scale.setScalar(1); sahte.updateMatrix(); sandalyeIM.setMatrixAt(i, sahte.matrix); });
  sandalyeIM.castShadow = sandalyeIM.receiveShadow = true;
  sahne.add(sandalyeIM);

  // REFRESH barı: L tezgâh, kahve makinesi, vitrin, tabureler
  const bx = X(BAR.x), bz = Z(BAR.y), bg = BAR.g / OLCEK, bh = BAR.h / OLCEK;
  kutular(M.koyu, [[bx + bg / 2, 0.38, bz, bg + 0.6, 0.76, 0.55], [bx, 0.38, bz + bh / 2 + 0.2, 0.55, 0.76, bh + 0.3]]);
  kutular(M.tezgah, [[bx + bg / 2, 0.79, bz, bg + 0.75, 0.06, 0.7], [bx, 0.79, bz + bh / 2 + 0.2, 0.7, 0.06, bh + 0.45]]);
  kutular(M.siyah, [[bx + 1.9, 1.0, bz, 0.8, 0.36, 0.4], [bx + 3, 0.98, bz, 0.25, 0.32, 0.28]]);
  kutular(M.cam, [[bx, 1.0, bz + 1.6, 0.5, 0.36, 1]], false);
  kutular(M.kece, [0, 1, 2, 3, 4].map((i): Kutu => [bx, 0.88, bz + 1.25 + i * 0.18, 0.22, 0.09, 0.11]));
  const tabure = sakla(mergeGeometries([new THREE.CylinderGeometry(0.17, 0.17, 0.06, 16).translate(0, 0.52, 0), new THREE.CylinderGeometry(0.03, 0.03, 0.5, 8).translate(0, 0.26, 0), new THREE.CylinderGeometry(0.15, 0.15, 0.03, 16).translate(0, 0.02, 0)]));
  for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(tabure, M.mese); t.position.set(X(BAR.x - 32), 0, Z(BAR.y + 18 + i * 32)); t.castShadow = true; sahne.add(t); }
  // Ofis ve depo rafları, tuvaletler
  kutular(M.koyu, [[X(SAG.x + 150), 0.45, Z(OFIS.y + 20), 1.6, 0.9, 0.35], [X(1264), 0.45, Z(OFIS.y + 85), 0.35, 0.9, 2], [X(SAG.x + 85), 0.43, Z(OFIS.y + 95), 1.4, 0.06, 0.7]]);
  kutular(M.tezgah, [0, 1].map((i): Kutu => [X(WC.x + i * WC.g + 27), 0.2, Z(ODA2.y + 78), 0.4, 0.4, 0.5]));

  // Bitkiler
  const yaprakG = sakla(mergeGeometries([[0, 0.75, 0, 0.36], [0.2, 0.55, 0.1, 0.26], [-0.18, 0.58, -0.08, 0.27], [0.02, 1.02, -0.05, 0.24]].map(([x, y, z, r]) => new THREE.IcosahedronGeometry(r, 0).translate(x!, y!, z!))));
  const saksiG = sakla(new THREE.CylinderGeometry(0.22, 0.16, 0.36, 14));
  for (const [x, y, o] of [[590, 812, 1.1], [770, 812, 1.1], [352, 640, 0.9], [352, 345, 0.9], [100, 245, 1], [1065, 250, 0.9], [1000, 245, 0.8], [100, 690, 1.1], [1055, 820, 1], [405, 250, 0.8]] as const) {
    const a = new THREE.Mesh(yaprakG, M.yaprak), b = new THREE.Mesh(saksiG, M.saksi);
    a.position.set(X(x), 0.1, Z(y)); a.rotation.y = x; a.scale.setScalar(o); b.position.set(X(x), 0.18 * o, Z(y)); b.scale.setScalar(o);
    a.castShadow = b.castShadow = true; sahne.add(a, b);
  }
  // Giriş tabelası
  const tabelaD = sakla(tuvalDoku(512, 128, (c) => { c.fillStyle = R.kaide; c.fillRect(0, 0, 512, 128); c.fillStyle = "#fff4e2"; c.font = "800 92px 'Bricolage Grotesque', sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("BASE", 256, 70); }));
  const tabelaM = sakla(new THREE.MeshStandardMaterial({ map: tabelaD, emissiveMap: tabelaD, emissive: "#ffffff", emissiveIntensity: 0.4 }));
  const tabela = new THREE.Mesh(sakla(new THREE.BoxGeometry(2.4, 0.6, 0.12)), [M.siyah, M.siyah, M.siyah, M.siyah, tabelaM, tabelaM]);
  tabela.position.set(X(GIRIS), 1.75, Z(840)); tabela.castShadow = true;
  sahne.add(tabela);
  kutular(M.siyah, [-1, 1].map((i): Kutu => [X(GIRIS) + i * 0.98, 0.95, Z(840), 0.09, 1.9, 0.09]));

  /* ---- Işıklar ---- */
  const gunes = new THREE.DirectionalLight("#ffffff", 3);
  gunes.castShadow = true;
  gunes.shadow.mapSize.set(2048, 2048);
  Object.assign(gunes.shadow.camera, { left: -19, right: 19, top: 15, bottom: -15, near: 1, far: 70 });
  gunes.shadow.bias = -0.0006; gunes.shadow.normalBias = 0.03;
  const gokIsigi = new THREE.HemisphereLight("#fff6e8", "#b08a63", 1.4);
  sahne.add(gunes, gokIsigi);
  const bolgeIsigi = new Map(([["SP1", 195, 490], ["SP2", 700, 424], ["SP3", 680, 115], ["SP4", 1185, 405], ["SP5", 370, 795], ["SP6", 1185, 640]] as const).map(([id, x, y]) => {
    const l = new THREE.PointLight(R.isik, 0, 13, 1.4); l.position.set(X(x), 2.4, Z(y)); sahne.add(l); return [id as string, l];
  }));
  const barIsigi = new THREE.PointLight(R.isik, 0, 8, 1.5); barIsigi.position.set(bx + 1.6, 2, bz + 1.2); sahne.add(barIsigi);

  /* ---- Birimler: zemin ışığı, lamba, huzme ---- */
  const taramaD = sakla(tuvalDoku(64, 64, (c) => { c.fillStyle = "#ffffff"; c.fillRect(0, 0, 64, 64); c.strokeStyle = "#6d3a1a"; c.lineWidth = 11; for (let i = -64; i < 128; i += 32) { c.beginPath(); c.moveTo(i, 70); c.lineTo(i + 76, -6); c.stroke(); } }));
  taramaD.wrapS = taramaD.wrapT = THREE.RepeatWrapping;
  const isimaD = sakla(tuvalDoku(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, "rgb(255 255 255 / 1)"); g.addColorStop(0.45, "rgb(255 255 255 / 0.35)"); g.addColorStop(1, "rgb(255 255 255 / 0)"); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }));
  const huzmeD = sakla(tuvalDoku(4, 128, (c) => { const g = c.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, "rgb(255 255 255 / 0.75)"); g.addColorStop(1, "rgb(255 255 255 / 0)"); c.fillStyle = g; c.fillRect(0, 0, 4, 128); }));
  const duzlemG = sakla(new THREE.PlaneGeometry(1, 1)), huzmeG = sakla(new THREE.CylinderGeometry(0.16, 0.95, 1.65, 24, 1, true)), kubbeG = sakla(new THREE.SphereGeometry(0.24, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2)), ampulG = sakla(new THREE.SphereGeometry(0.09, 10, 8));
  const isikli = (map: THREE.Texture) => sakla(new THREE.MeshBasicMaterial({ map, color: R.isik, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  const kubbeM = mat(R.siyah, { side: THREE.DoubleSide, roughness: 0.4, metalness: 0.4 });
  interface Lamba { guc: number; hedef: number; ampul: THREE.MeshStandardMaterial; huzme: THREE.MeshBasicMaterial; yerde: THREE.MeshBasicMaterial }
  const lambaKur = (x: number, z: number, g: number, d: number): Lamba => {
    const ampul = mat("#fff1d6", { emissive: R.isik, emissiveIntensity: 0 }), huzme = isikli(huzmeD), yerde = isikli(isimaD);
    const k = new THREE.Mesh(kubbeG, kubbeM), a = new THREE.Mesh(ampulG, ampul), h = new THREE.Mesh(huzmeG, huzme), y = new THREE.Mesh(duzlemG, yerde);
    k.position.set(x, 1.78, z); a.position.set(x, 1.78, z); h.position.set(x, 0.95, z); y.position.set(x, 0.04, z); y.rotation.x = -Math.PI / 2; y.scale.set(g, d, 1);
    h.renderOrder = 3; y.renderOrder = 2;
    sahne.add(k, a, h, y);
    return { guc: 0, hedef: 0, ampul, huzme, yerde };
  };
  interface Birim { alan: string; u: number; durum: BirimDurumu | null; rez: string | null; zemin: THREE.MeshStandardMaterial | null; merkez: THREE.Vector3; lamba: Lamba | null; isaret: THREE.Mesh }
  const birimler = new Map<string, Birim>();
  const vurulacak: THREE.Object3D[] = [];
  const isaretG = sakla(new THREE.OctahedronGeometry(0.17)), isaretM = mat(R.bekleyen, { emissive: R.bekleyen, emissiveIntensity: 0.55, flatShading: true }), gorunmez = sakla(new THREE.MeshBasicMaterial({ visible: false }));
  const birimKur = (alan: string, u: number) => {
    const d = birimAlani(alan, u), koltuk = alan === "SP2";
    const merkez = new THREE.Vector3(X(d.x + d.g / 2), 0, Z(d.y + d.h / 2));
    const isaret = new THREE.Mesh(isaretG, isaretM);
    isaret.position.set(merkez.x, koltuk ? 1.25 : 2.35, merkez.z); isaret.scale.set(koltuk ? 0.6 : 1, koltuk ? 0.9 : 1.5, koltuk ? 0.6 : 1); isaret.visible = false;
    sahne.add(isaret);
    let zm: THREE.MeshStandardMaterial | null = null;
    if (!koltuk) {
      zm = mat("#efe0c6", { emissive: R.isik, emissiveIntensity: 0, roughness: 0.75 });
      const z = new THREE.Mesh(duzlemG, zm);
      z.rotation.x = -Math.PI / 2; z.position.set(merkez.x, 0.015, merkez.z); z.scale.set(d.g / OLCEK - 0.06, d.h / OLCEK - 0.06, 1); z.receiveShadow = true;
      sahne.add(z);
    }
    const kutu = new THREE.Mesh(kutuG, gorunmez);
    kutu.position.set(merkez.x, koltuk ? 0.45 : DUVAR_BOY / 2, merkez.z); kutu.scale.set(d.g / OLCEK, koltuk ? 0.9 : DUVAR_BOY, d.h / OLCEK); kutu.userData = { alan, u };
    sahne.add(kutu); vurulacak.push(kutu);
    const lamba = koltuk ? null : lambaKur(merkez.x + (alan === "SP4" ? 0.25 : 0), merkez.z, d.g / OLCEK, d.h / OLCEK);
    birimler.set(`${alan}-${u}`, { alan, u, durum: null, rez: null, zemin: zm, merkez, lamba, isaret });
  };
  for (const [id, n] of ODALAR) for (let u = 0; u < n; u++) birimKur(id, u);
  for (let u = 0; u < KOLTUK; u++) birimKur("SP2", u);
  // FOCUS lambaları: her masanın üstünde üç; masada biri varsa yanar
  const masaLambalari = MASA.y.map((y) => [0.18, 0.5, 0.82].map((k) => lambaKur(X(MASA.x + MASA.g * k), Z(y), 3.8, 1.9)));
  const barLambalari = [0.8, 1.9, 3].map((k) => lambaKur(bx + k, bz + 0.1, 2, 2));
  for (const l of barLambalari) l.hedef = 1;

  const secimM = sakla(new THREE.LineBasicMaterial({ color: R.yeni }));
  const secimKutusu = new THREE.LineSegments(sakla(new THREE.EdgesGeometry(kutuG)), secimM);
  secimKutusu.visible = false;
  sahne.add(secimKutusu);

  /* ---- Kişiler ---- */
  const bedenG = sakla(mergeGeometries([new THREE.CapsuleGeometry(0.135, 0.3, 4, 12).translate(0, 0.36, 0), new THREE.CapsuleGeometry(0.045, 0.2, 3, 8).rotateX(-0.75).translate(0.15, 0.42, 0.08), new THREE.CapsuleGeometry(0.045, 0.2, 3, 8).rotateX(-0.75).translate(-0.15, 0.42, 0.08)]));
  const basG = sakla(new THREE.SphereGeometry(0.115, 16, 12).translate(0, 0.76, 0));
  const sacG = sakla(new THREE.SphereGeometry(0.125, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52).rotateX(-0.35).translate(0, 0.775, -0.008));
  const beyaz = mat("#ffffff", { roughness: 0.85 });
  const ornek = (g: THREE.BufferGeometry, m: THREE.Material, golge: boolean) => { const im = sakla(new THREE.InstancedMesh(g, m, EN_COK_KISI)); im.count = 0; im.castShadow = golge; im.frustumCulled = false; sahne.add(im); return im; };
  const bedenIM = ornek(bedenG, beyaz, true), basIM = ornek(basG, beyaz, true), sacIM = ornek(sacG, beyaz, false);
  const laptopG = sakla(mergeGeometries([parca(0.24, 0.015, 0.16, 0, 0.5, 0), parca(0.24, 0.16, 0.015, 0, 0.58, 0.085)]));
  const ekranM = sakla(new THREE.MeshStandardMaterial({ color: "#cfd8dc", emissive: "#bfe3ff", emissiveIntensity: 0.3, roughness: 0.4 }));
  const laptopIM = ornek(laptopG, ekranM, false);
  const kisiler = new Map<string, Kisi>();
  const SAC = ["#2b1d16", "#4a2f1e", "#7a4d2e", "#1f1612", "#a8693d"].map((r) => new THREE.Color(r)), TEN = ["#e9bd9a", "#d9a27a", "#c98d63", "#f0cbb0"].map((r) => new THREE.Color(r));
  const ogrenciR = new THREE.Color(R.ogrenci), calisanR = new THREE.Color(R.calisan), acik = new THREE.Color("#ffffff");
  // Barista her zaman tezgâhta
  const barista = new THREE.Group();
  for (const [g, r] of [[bedenG, R.barista], [basG, R.ten], [sacG, "#2b1d16"]] as const) { const m = new THREE.Mesh(g, mat(r)); m.castShadow = true; barista.add(m); }
  barista.position.set(bx + 1.5, 0.05, bz + 0.65); barista.rotation.y = Math.PI; barista.scale.setScalar(1.05);
  sahne.add(barista);

  const buharM = Array.from({ length: 6 }, () => sakla(new THREE.SpriteMaterial({ map: isimaD, color: "#ffffff", transparent: true, opacity: 0, depthWrite: false })));
  const buhar = buharM.map((m) => { const s = new THREE.Sprite(m); sahne.add(s); return s; });

  /* ---- Yeni rezervasyon efekti ---- */
  const halkaG = sakla(new THREE.RingGeometry(0.86, 1, 64));
  const halkalar = [0, 1, 2].map(() => { const m = sakla(new THREE.MeshBasicMaterial({ color: R.yeni, transparent: true, opacity: 0, depthWrite: false, depthTest: false, side: THREE.DoubleSide })); const h = new THREE.Mesh(halkaG, m); h.rotation.x = -Math.PI / 2; h.renderOrder = 5; h.visible = false; sahne.add(h); return { h, m }; });
  const sutunM = isikli(huzmeD); sutunM.color.set(R.yeni);
  const sutun = new THREE.Mesh(sakla(new THREE.CylinderGeometry(0.5, 0.5, 9, 32, 1, true).rotateX(Math.PI)), sutunM);
  sutun.visible = false; sutun.renderOrder = 4; sahne.add(sutun);
  let vurgu: { b: Birim; gecen: number; kisi: string } | null = null;

  /* ---- Kamera ---- */
  const bakis = { poz: new THREE.Vector3(), hedef: new THREE.Vector3(), etkin: false };
  const uclu = new THREE.Vector3();
  let sonBakis = "genel";
  /** Dar ekranda aynı kareyi sığdırmak için uzaklaşır */
  const dik = () => kamera.aspect < 0.85;
  const oranPayi = () => Math.max(1, (dik() ? 1.12 : 1.62) / kamera.aspect);
  const git = (hx: number, hz: number, uzak: number, don: number, egim: number, aninda = false) => {
    const a = THREE.MathUtils.degToRad(don), e = THREE.MathUtils.degToRad(egim), u = uzak * oranPayi();
    bakis.hedef.set(hx, 0.3, hz);
    bakis.poz.set(hx + Math.sin(a) * Math.sin(e) * u, 0.3 + Math.cos(e) * u, hz + Math.cos(a) * Math.sin(e) * u);
    bakis.etkin = true;
    if (aninda || azHareket) { kamera.position.copy(bakis.poz); kontrol.target.copy(bakis.hedef); bakis.etkin = false; kontrol.update(); }
  };
  const bak = (ad: string) => { const b = BAKIS[ad] ?? BAKIS.genel!; sonBakis = ad; vurgu = vurgu && vurgu.gecen > 6 ? null : vurgu; git(X(b.x), Z(b.y), b.uzak, b.don + (dik() && (ad === "genel" || ad === "kus") ? 68 : 0), b.egim); };
  const birimeBak = (alan: string, u: number) => {
    const b = birimler.get(`${alan}-${u}`);
    if (!b) return;
    const v = BAKIS[alan]!, uzak = alan === "SP2" ? 6.5 : 8.5, a = THREE.MathUtils.degToRad(v.don);
    // Ayrıntı paneli sağda açılır: birim görüntünün soluna kayar
    const kay = innerWidth > 900 ? uzak * 0.16 : 0;
    git(b.merkez.x + Math.cos(a) * kay, b.merkez.z - Math.sin(a) * kay, uzak, v.don, 46);
  };
  const birak = () => { bakis.etkin = false; if (vurgu) vurgu.kisi = ""; };
  kontrol.addEventListener("start", birak);

  /* ---- Etkileşim ---- */
  const isin = new THREE.Raycaster(), fare = new THREE.Vector2();
  const bul = (e: PointerEvent | MouseEvent): Birim | null => {
    const k = cizici.domElement.getBoundingClientRect();
    fare.set(((e.clientX - k.left) / k.width) * 2 - 1, -((e.clientY - k.top) / k.height) * 2 + 1);
    isin.setFromCamera(fare, kamera);
    const o = isin.intersectObjects(vurulacak, false)[0];
    return o ? birimler.get(`${o.object.userData.alan}-${o.object.userData.u}`)! : null;
  };
  let bas: [number, number] | null = null;
  const tuval = cizici.domElement;
  const asagi = (e: PointerEvent) => { bas = [e.clientX, e.clientY]; };
  const yukari = (e: PointerEvent) => {
    if (bas && Math.hypot(e.clientX - bas[0], e.clientY - bas[1]) < 6) { const b = bul(e); if (b) olay.tikla(b.alan, b.u); }
    bas = null;
  };
  const hareket = (e: PointerEvent) => {
    if (e.buttons || e.pointerType === "touch") { olay.uzerinde(null); secimKutusu.visible = false; return; }
    const b = bul(e), k = tuval.getBoundingClientRect();
    tuval.style.cursor = b ? "pointer" : "grab";
    secimKutusu.visible = b !== null;
    if (b) { const d = birimAlani(b.alan, b.u), h = b.alan === "SP2" ? 0.95 : DUVAR_BOY + 0.04; secimKutusu.position.set(b.merkez.x, h / 2, b.merkez.z); secimKutusu.scale.set(d.g / OLCEK, h, d.h / OLCEK); }
    olay.uzerinde(b && { alan: b.alan, u: b.u, x: e.clientX - k.left, y: e.clientY - k.top });
  };
  const cik = () => { olay.uzerinde(null); secimKutusu.visible = false; };
  // Sayfa kaydırması sahnede takılmasın: tekerlek yalnız tam ekranda ya da Ctrl ile yakınlaştırır
  const tekerlek = (e: WheelEvent) => { kontrol.enableZoom = e.ctrlKey || kap.closest(".kat--tam") !== null; };
  tuval.addEventListener("pointerdown", asagi); tuval.addEventListener("pointerup", yukari); tuval.addEventListener("pointermove", hareket); tuval.addEventListener("pointerleave", cik);
  kap.addEventListener("wheel", tekerlek, { capture: true, passive: true });

  /* ---- Güncelleme ---- */
  let saatHedef = 12, saatSimdi = 12, ilk = true;
  const kisiYolu = (alan: string, u: number, k: number) => {
    const n = yol(alan, u, k).map(([x, y]: Nokta) => new THREE.Vector2(X(x), Z(y))), uz = [0];
    for (let i = 1; i < n.length; i++) uz.push(uz[i - 1]! + n[i]!.distanceTo(n[i - 1]!));
    return { n, uz };
  };
  const guncelle = (l: readonly Doluluk[], saat: number) => {
    saatHedef = saat;
    const gelen = new Set<string>(), dolu = new Map<string, Doluluk>();
    for (const x of l) {
      dolu.set(`${x.alan}-${x.u}`, x);
      const s = sandalyeler(x.alan, x.u);
      for (let k = 0; k < Math.min(x.kisi, s.length); k++) {
        const ad = `${x.rez}|${x.alan}-${x.u}-${k}`, t = karma(ad);
        gelen.add(ad);
        const v = kisiler.get(ad);
        const renk = (x.ogrenci ? ogrenciR : calisanR).clone().lerp(acik, x.durum === "bekliyor" ? 0.3 : t * 0.22);
        if (v) { v.hedef = 1; v.renk = renk; continue; }
        const { n, uz } = kisiYolu(x.alan, x.u, k), bakma = s[k]!.bak;
        kisiler.set(ad, { ad, yol: n, uz, boy: uz.at(-1)!, t: azHareket ? 1 : 0, hedef: 1, sure: THREE.MathUtils.clamp(uz.at(-1)! / 14, 0.9, 2), bekle: (ilk ? 0.9 : 0) + t * (ilk ? 2.2 : 0.5), renk, bak: Math.atan2(bakma[0], bakma[1]), masa: true, aci: Math.PI, beden: 0.94 + karma(ad + "b") * 0.16 });
      }
    }
    for (const [ad, k] of kisiler) if (!gelen.has(ad)) { k.hedef = 0; k.bekle = karma(ad) * 0.3; if (azHareket) kisiler.delete(ad); }
    const sayi = new Map<string, number>(), toplam = new Map<string, number>();
    for (const [ad, b] of birimler) {
      const x = dolu.get(ad);
      toplam.set(b.alan, (toplam.get(b.alan) ?? 0) + 1);
      if (x) sayi.set(b.alan, (sayi.get(b.alan) ?? 0) + 1);
      b.durum = x?.durum ?? null; b.rez = x?.rez ?? null;
      b.isaret.visible = b.durum === "bekliyor";
      if (b.lamba) b.lamba.hedef = b.durum === "dolu" ? 1 : b.durum === "bekliyor" ? 0.45 : 0;
      if (b.zemin) { const h = b.durum === "bekliyor" ? taramaD : null; if (b.zemin.map !== h) { b.zemin.map = h; b.zemin.needsUpdate = true; } }
    }
    masaLambalari.forEach((ll, m) => { for (const [i, lm] of ll.entries()) lm.hedef = Array.from({ length: 20 }, (_, k) => k).some((k) => Math.floor((k % 10) / 3.34) === i && dolu.has(`SP2-${m * 20 + k}`)) ? 1 : 0; });
    for (const [id, p] of bolgeIsigi) p.userData.hedef = (sayi.get(id) ?? 0) / (toplam.get(id) ?? 1);
    ilk = false;
  };
  const karsila = (rez: string) => {
    const b = [...birimler.values()].find((x) => x.rez === rez);
    if (!b) return;
    const ad = [...kisiler.keys()].find((k) => k.startsWith(`${rez}|${b.alan}-${b.u}-`));
    for (const k of kisiler.values()) if (k.ad.startsWith(`${rez}|`)) { k.t = azHareket ? 1 : 0; k.bekle = 1.5 + karma(k.ad) * 0.6; k.sure = THREE.MathUtils.clamp(k.boy / 5, 3, 5.5); }
    vurgu = { b, gecen: 0, kisi: ad ?? "" };
    if (azHareket) birimeBak(b.alan, b.u); else git(X(GIRIS), Z(800), 11, 20, 52);
  };

  /* ---- Çizim döngüsü ---- */
  const renkA = new THREE.Color(), renkB = new THREE.Color();
  let lambaGucu = 0.3;
  const isikAyarla = (h: number) => {
    const i = GUN.findIndex((g) => g[0] >= h), b = GUN[Math.max(1, i)]!, a = GUN[Math.max(1, i) - 1]!, t = (h - a[0]) / (b[0] - a[0]);
    const ara = (x: number, y: number) => x + (y - x) * t;
    gok.copy(renkA.set(a[1])).lerp(renkB.set(b[1]), t);
    gunes.color.copy(renkA.set(a[2])).lerp(renkB.set(b[2]), t);
    gunes.intensity = ara(a[3], b[3]); gokIsigi.intensity = ara(a[4], b[4]); lambaGucu = ara(a[5], b[5]);
    // Güneş doğudan (sağ) doğar, batıda (sol) batar; gece ay ışığı tepede durur
    const g = (h - 6) / 12, gunduz = g > 0 && g < 1;
    const aci = gunduz ? THREE.MathUtils.clamp(g, 0.1, 0.9) * Math.PI : Math.PI * 0.36;
    gunes.position.lerp(uclu.set(Math.cos(aci) * 24, 7 + Math.sin(aci) * 19, 13), 0.12);
    yerM.opacity = 0.14 + 0.14 * Math.min(1, gunes.intensity / 3);
  };
  const boyutla = () => {
    const g = kap.clientWidth, h = kap.clientHeight;
    if (g === 0 || h === 0) return;
    const eski = kamera.aspect;
    cizici.setSize(g, h); kamera.aspect = g / h; kamera.updateProjectionMatrix();
    if (Math.abs(eski - kamera.aspect) > 0.05 && !vurgu) bak(sonBakis);
  };
  const gozcu = new ResizeObserver(boyutla);
  gozcu.observe(kap);

  const matris = new THREE.Matrix4(), dorduzey = new THREE.Quaternion(), yukariV = new THREE.Vector3(0, 1, 0), olcek = new THREE.Vector3(), yerV = new THREE.Vector3();
  /** Biri yürüyorsa true: gölge haritası yalnız gerektiğinde yenilenir */
  const yurut = (dt: number, gecen: number): boolean => {
    let n = 0, l = 0, yuruyen = false;
    for (const [ad, k] of kisiler) {
      if (k.bekle > 0) k.bekle -= dt;
      else if (k.t !== k.hedef) k.t = THREE.MathUtils.clamp(k.t + (k.hedef ? dt : -dt) / k.sure, 0, 1);
      if (k.t !== k.hedef) yuruyen = true;
      if (k.t === 0 && k.hedef === 0) { kisiler.delete(ad); continue; }
      if (n >= EN_COK_KISI || k.t === 0) continue;
      const m = yumusat(k.t) * k.boy;
      let i = 1;
      while (i < k.uz.length - 1 && k.uz[i]! < m) i++;
      const a = k.yol[i - 1]!, b = k.yol[i]!, o = (m - k.uz[i - 1]!) / Math.max(0.001, k.uz[i]! - k.uz[i - 1]!);
      const oturdu = k.t === 1, otur = oturdu ? 1 : THREE.MathUtils.smoothstep(k.t, 0.94, 1);
      const yon = oturdu ? k.bak : Math.atan2(b.x - a.x, b.y - a.y) + (k.hedef ? 0 : Math.PI);
      let fark = ((yon - k.aci + Math.PI) % (Math.PI * 2)) - Math.PI;
      if (fark < -Math.PI) fark += Math.PI * 2;
      k.aci += fark * sonum(14, dt);
      const zipla = oturdu ? 0 : Math.abs(Math.sin(gecen * 11 + k.bak * 3)) * 0.05, boy = k.beden * Math.min(1, k.t * 12);
      yerV.set(a.x + (b.x - a.x) * o, zipla + otur * 0.13, a.y + (b.y - a.y) * o);
      dorduzey.setFromAxisAngle(yukariV, k.aci);
      matris.compose(yerV, dorduzey, olcek.set(boy, boy * (1 - otur * 0.08), boy));
      const t = karma(ad);
      bedenIM.setMatrixAt(n, matris); bedenIM.setColorAt(n, k.renk);
      basIM.setMatrixAt(n, matris); basIM.setColorAt(n, TEN[Math.floor(t * TEN.length)]!);
      sacIM.setMatrixAt(n, matris); sacIM.setColorAt(n, SAC[Math.floor(((t * 7) % 1) * SAC.length)]!);
      n++;
      if (oturdu) { yerV.set(b.x + Math.sin(k.bak) * 0.36, 0, b.y + Math.cos(k.bak) * 0.36); dorduzey.setFromAxisAngle(yukariV, k.bak); matris.compose(yerV, dorduzey, olcek.setScalar(1)); laptopIM.setMatrixAt(l++, matris); }
      if (vurgu?.kisi === ad && vurgu.gecen > 1.4) {
        // Kamera kapıdan masaya kadar geleni izler
        const kalan = 1 - k.t;
        bakis.hedef.set(a.x + (b.x - a.x) * o, 0.5, a.y + (b.y - a.y) * o);
        bakis.poz.set(bakis.hedef.x + 3 - kalan, 6.5 + kalan * 2, bakis.hedef.z + 6.5);
        bakis.etkin = true;
      }
    }
    for (const im of [bedenIM, basIM, sacIM]) { im.count = n; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
    laptopIM.count = l; laptopIM.instanceMatrix.needsUpdate = true;
    return yuruyen;
  };
  const lambaCiz = (l: Lamba, dt: number) => {
    l.guc += (l.hedef - l.guc) * (azHareket ? 1 : sonum(5, dt));
    l.ampul.emissiveIntensity = l.guc * 3; l.huzme.opacity = l.guc * (0.06 + lambaGucu * 0.3); l.yerde.opacity = l.guc * (0.16 + lambaGucu * 0.5);
  };

  let son = performance.now(), gecen = 0, olu = false, ornekSayisi = 0, ornekSure = 0, kademe = 0, kare = 0;
  const ciz = (an: number) => {
    if (olu) return;
    cerceve = requestAnimationFrame(ciz);
    const ham = (an - son) / 1000, dt = Math.min(0.05, ham);
    son = an; gecen += dt;
    if (kap.clientWidth === 0) return;
    // Yavaş bilgisayarda önce çözünürlük, sonra gölge düşer
    if (ham < 0.5 && gecen > 2 && kademe < 2 && ++ornekSayisi) {
      ornekSure += ham;
      if (ornekSayisi === 60) { if (ornekSure / 60 > 0.034) { kademe++; if (kademe === 1) cizici.setPixelRatio(1); else { gunes.castShadow = false; } } ornekSayisi = 0; ornekSure = 0; }
    }
    // Güneş hep ileri döner: 23'ten 0'a geçince geri sarmaz
    let fark = saatHedef - saatSimdi;
    if (fark < -12) fark += 24; else if (fark > 12) fark -= 24;
    saatSimdi = (saatSimdi + fark * (azHareket ? 1 : sonum(2.6, dt)) + 24) % 24;
    isikAyarla(saatSimdi);
    const yuruyen = yurut(dt, gecen);
    if (yuruyen || Math.abs(fark) > 0.01 || ++kare % 4 === 0) cizici.shadowMap.needsUpdate = true;

    for (const b of birimler.values()) {
      if (b.lamba) lambaCiz(b.lamba, dt);
      if (b.zemin) b.zemin.emissiveIntensity = (b.lamba?.guc ?? 0) * (0.28 + lambaGucu * 0.35);
      if (b.isaret.visible && !azHareket) { b.isaret.rotation.y = gecen * 1.6; b.isaret.position.y = (b.alan === "SP2" ? 1.25 : 2.35) + Math.sin(gecen * 2.4 + b.u) * 0.08; }
    }
    for (const l of [...masaLambalari.flat(), ...barLambalari]) lambaCiz(l, dt);
    for (const p of bolgeIsigi.values()) p.intensity += ((p.userData.hedef > 0 ? 6 + p.userData.hedef * 22 : 0) * lambaGucu - p.intensity) * sonum(4, dt);
    barIsigi.intensity = 12 * lambaGucu; tabelaM.emissiveIntensity = 0.15 + lambaGucu * 0.9; ekranM.emissiveIntensity = 0.15 + lambaGucu * 0.9;
    if (!azHareket) {
      buhar.forEach((s, i) => { const t = (gecen * 0.32 + i / 6) % 1; s.position.set(bx + 1.9 + Math.sin(t * 5 + i) * 0.12, 1.25 + t * 1.3, bz); s.scale.setScalar(0.18 + t * 0.5); buharM[i]!.opacity = Math.sin(t * Math.PI) * 0.34; });
      barista.position.x = bx + 1.7 + Math.sin(gecen * 0.5) * 0.55;
    }

    if (vurgu) {
      vurgu.gecen += dt;
      const m = vurgu.b.merkez, sonuk = THREE.MathUtils.clamp((14 - vurgu.gecen) / 2, 0, 1), buyuk = vurgu.b.alan === "SP2" ? 1.1 : 2.4;
      halkalar.forEach(({ h, m: hm }, i) => { const t = (vurgu!.gecen * 0.55 + i / 3) % 1; h.visible = true; h.position.set(m.x, 0.07, m.z); h.scale.setScalar(0.3 + t * buyuk); hm.opacity = (1 - t) * 0.9 * sonuk; });
      sutun.visible = true; sutun.position.set(m.x, 4.5, m.z); sutunM.opacity = (0.16 + lambaGucu * 0.3 + Math.sin(vurgu.gecen * 4) * 0.05) * sonuk;
      if (vurgu.gecen > 14) { vurgu = null; sutun.visible = false; for (const { h } of halkalar) h.visible = false; }
    }

    if (bakis.etkin) {
      const s = sonum(vurgu ? 2.6 : 3.2, dt);
      kamera.position.lerp(bakis.poz, s); kontrol.target.lerp(bakis.hedef, s);
      if (kamera.position.distanceTo(bakis.poz) < 0.02) bakis.etkin = false;
    }
    kontrol.update();
    cizici.render(sahne, kamera);

    const g = kap.clientWidth, y = kap.clientHeight;
    for (const [ad, ex, ey, ez] of ETIKET) { uclu.set(X(ex), ez, Z(ey)).project(kamera); olay.etiket(ad, ((uclu.x + 1) / 2) * g, ((1 - uclu.y) / 2) * y, uclu.z < 1 && Math.abs(uclu.x) < 0.97 && Math.abs(uclu.y) < 0.95); }
  };
  // Açılış: kuşbakışı plandan makete iner
  kamera.aspect = Math.max(0.3, kap.clientWidth / Math.max(1, kap.clientHeight));
  boyutla();
  { const b = BAKIS.kus!; git(X(b.x), Z(b.y), b.uzak * 1.25, 0, 1, true); }
  bak("genel");
  let cerceve = requestAnimationFrame(ciz);

  return {
    guncelle, karsila, bak, birimeBak,
    don: (a) => { kontrol.autoRotate = a; if (a) bakis.etkin = false; },
    yakinlas: (c) => { bakis.hedef.copy(kontrol.target); bakis.poz.copy(kamera.position).sub(kontrol.target); bakis.poz.setLength(THREE.MathUtils.clamp(bakis.poz.length() * c, 4, 120)).add(kontrol.target); bakis.etkin = true; },
    yokEt: () => {
      olu = true; cancelAnimationFrame(cerceve); gozcu.disconnect(); kontrol.dispose();
      tuval.removeEventListener("pointerdown", asagi); tuval.removeEventListener("pointerup", yukari); tuval.removeEventListener("pointermove", hareket); tuval.removeEventListener("pointerleave", cik);
      kap.removeEventListener("wheel", tekerlek, { capture: true });
      for (const c of copler) c.dispose();
      gunes.dispose(); cizici.dispose(); tuval.remove();
    },
  };
}
