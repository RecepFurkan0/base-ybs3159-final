// Alanlar: ayrıntı penceresindeki 3D maket önizlemesi (Three.js, js/vendor/three-base.min.js).
// Yalnız pencere ilk açıldığında yüklenir. Maketler koddan kurulur: kat planındaki malzemeler
// (meşe, karamel keçe, siyah metal, cam) ve yaklaşık ölçüler (metre).
// Kullanım: const s = await sahneKur(kap, id); s.dondur(true|false); s.kapat();

import * as T from "./vendor/three-base.min.js";

// ---- Malzemeler ----
function doku(ciz, boy = 256) {
  const c = document.createElement("canvas");
  c.width = c.height = boy;
  ciz(c.getContext("2d"), boy);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}

// Meşe: tahta şeritleri ve ince damar
const mesDoku = doku((g, b) => {
  g.fillStyle = "#9c7550";
  g.fillRect(0, 0, b, b);
  for (let y = 0; y < b; y += 32) {
    g.fillStyle = `rgb(${138 + Math.random() * 22} ${102 + Math.random() * 16} ${70 + Math.random() * 12})`;
    g.fillRect(0, y, b, 30);
    g.strokeStyle = "rgb(90 60 35 / 0.25)";
    for (let i = 0; i < 6; i++) {
      g.beginPath();
      const yy = y + Math.random() * 30;
      g.moveTo(0, yy);
      g.bezierCurveTo(b * 0.3, yy + 3, b * 0.6, yy - 3, b, yy + 1);
      g.stroke();
    }
    g.fillStyle = "rgb(60 40 25 / 0.5)";
    g.fillRect(0, y + 30, b, 2);
  }
});

// Keçe: sık nokta gürültüsü
const keceDoku = doku((g, b) => {
  g.fillStyle = "#b7784a";
  g.fillRect(0, 0, b, b);
  for (let i = 0; i < 9000; i++) {
    const a = Math.random() * 0.18;
    g.fillStyle = Math.random() > 0.5 ? `rgb(255 220 190 / ${a})` : `rgb(80 40 20 / ${a})`;
    g.fillRect(Math.random() * b, Math.random() * b, 1.5, 1.5);
  }
});

// Kabin kaplaması: açık meşe, dikey ince damar
const kabinDoku = doku((g, b) => {
  g.fillStyle = "#c08d58";
  g.fillRect(0, 0, b, b);
  for (let i = 0; i < 170; i++) {
    const x = Math.random() * b;
    g.strokeStyle = Math.random() > 0.5 ? `rgb(120 76 38 / ${Math.random() * 0.22})` : `rgb(235 190 135 / ${Math.random() * 0.25})`;
    g.lineWidth = 0.5 + Math.random() * 1.5;
    g.beginPath();
    g.moveTo(x, 0);
    g.bezierCurveTo(x + 4, b * 0.3, x - 4, b * 0.7, x, b);
    g.stroke();
  }
});

const M = {
  kabin: new T.MeshStandardMaterial({ map: kabinDoku, roughness: 0.6 }),
  mese: (tekrar = 1) => {
    const t = mesDoku.clone();
    t.repeat.set(tekrar, tekrar);
    t.needsUpdate = true;
    return new T.MeshStandardMaterial({ map: t, roughness: 0.55 });
  },
  kece: new T.MeshStandardMaterial({ map: keceDoku, roughness: 1 }),
  koltuk: new T.MeshStandardMaterial({ color: "#c08355", roughness: 0.85 }),
  metal: new T.MeshStandardMaterial({ color: "#1e1a18", roughness: 0.4, metalness: 0.6 }),
  duvar: new T.MeshStandardMaterial({ color: "#e9dcc8", roughness: 0.95 }),
  cam: new T.MeshPhysicalMaterial({ color: "#cfe3e0", roughness: 0.05, transparent: true, opacity: 0.16, depthWrite: false, side: T.DoubleSide }),
  ekran: new T.MeshStandardMaterial({ color: "#121212", roughness: 0.25, metalness: 0.3 }),
  ekranIsik: new T.MeshBasicMaterial({ color: "#e8a86b" }),
  beyaz: new T.MeshStandardMaterial({ color: "#f4f1ec", roughness: 0.6 }),
  bakir: new T.MeshStandardMaterial({ color: "#b4683f", roughness: 0.35, metalness: 0.8, side: T.DoubleSide }),
  lambaIc: new T.MeshBasicMaterial({ color: "#ffd9a0" }),
  yaprak: new T.MeshStandardMaterial({ color: "#4f6b3a", roughness: 0.8 }),
  saksi: new T.MeshStandardMaterial({ color: "#3a2a22", roughness: 0.7 }),
  mantar: new T.MeshStandardMaterial({ color: "#b08d5e", roughness: 1 }),
  tezgah: new T.MeshStandardMaterial({ color: "#2b2420", roughness: 0.35 }),
  krom: new T.MeshStandardMaterial({ color: "#c9c4bd", roughness: 0.2, metalness: 0.9 }),
  pasta: new T.MeshStandardMaterial({ color: "#d9a066", roughness: 0.7 }),
  kitaplar: ["#7a3b2e", "#3f4f5a", "#c9a46b", "#5b6b4a", "#8c5a3c", "#e2d3b8"].map((c) => new T.MeshStandardMaterial({ color: c, roughness: 0.8 })),
};

// ---- Yardımcılar ----
// Pakete alınmayan iki geometrinin silindirle karşılığı: ince disk ve açık koni (abajur)
const daire = (r) => new T.CylinderGeometry(r, r, 0.001, 24);
const koni = (r, h) => new T.CylinderGeometry(0.03, r, h, 32, 1, true);

function kutu(g, _, en, boy, der, x, y, z, mat) {
  const m = new T.Mesh(new T.BoxGeometry(en, boy, der), mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  return m;
}
const ekle = (g, geo, mat, x, y, z) => {
  const m = new T.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  return m;
};

function zemin(g, en, der) {
  const m = new T.Mesh(new T.PlaneGeometry(en, der), M.mese(Math.max(en, der) / 0.7));
  m.rotation.x = -Math.PI / 2;
  m.receiveShadow = true;
  g.add(m);
}

/** Masa: üst tabla meşe, siyah metal ayaklar */
function masa(g, en, der, x, z, yuk = 0.75) {
  const p = new T.Group();
  kutu(p, 0, en, 0.04, der, 0, yuk, 0, M.mese(1));
  for (const sx of [-1, 1]) {
    kutu(p, 0, 0.04, yuk - 0.02, 0.04, sx * (en / 2 - 0.06), (yuk - 0.02) / 2, -der / 2 + 0.06, M.metal);
    kutu(p, 0, 0.04, yuk - 0.02, 0.04, sx * (en / 2 - 0.06), (yuk - 0.02) / 2, der / 2 - 0.06, M.metal);
  }
  p.position.set(x, 0, z);
  g.add(p);
  return p;
}

/** Sandalye: karamel oturak ve sırt, siyah ayak; yon: radyan (0 = oturan -z yönüne bakar, sırt +z'de) */
function sandalye(g, x, z, yon = 0) {
  const p = new T.Group();
  kutu(p, 0, 0.46, 0.07, 0.44, 0, 0.47, 0, M.koltuk);
  kutu(p, 0, 0.44, 0.42, 0.06, 0, 0.74, 0.2, M.koltuk);
  ekle(p, new T.CylinderGeometry(0.025, 0.025, 0.4, 12), M.metal, 0, 0.24, 0);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const k = kutu(p, 0, 0.26, 0.025, 0.035, Math.cos(a) * 0.13, 0.04, Math.sin(a) * 0.13, M.metal);
    k.rotation.y = -a;
  }
  p.position.set(x, 0, z);
  p.rotation.y = yon;
  g.add(p);
  return p;
}

/** Siyah kubbe masa lambası, sıcak ışıklı */
function masaLambasi(g, x, y, z, isikEkle = true) {
  const p = new T.Group();
  ekle(p, new T.CylinderGeometry(0.07, 0.08, 0.02, 24), M.metal, 0, 0.01, 0);
  ekle(p, new T.CylinderGeometry(0.01, 0.01, 0.36, 8), M.metal, 0, 0.19, 0);
  const kubbe = ekle(p, new T.SphereGeometry(0.11, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.metal, 0, 0.36, 0);
  kubbe.material = M.metal;
  ekle(p, daire(0.1), M.lambaIc, 0, 0.355, 0);
  if (isikEkle) {
    const l = new T.PointLight("#ffb36b", 2.2, 2.4, 1.6);
    l.position.set(0, 0.3, 0);
    p.add(l);
  }
  p.position.set(x, y, z);
  g.add(p);
}

/** Laptop: açık ekran sıcak görüntülü */
function laptop(g, x, y, z) {
  const p = new T.Group();
  kutu(p, 0, 0.32, 0.015, 0.22, 0, 0.008, 0, M.metal);
  const kapak = new T.Group();
  kutu(kapak, 0, 0.32, 0.21, 0.01, 0, 0.105, 0, M.metal);
  kutu(kapak, 0, 0.29, 0.18, 0.002, 0, 0.105, 0.006, M.ekranIsik);
  kapak.position.set(0, 0.015, -0.11);
  kapak.rotation.x = -0.25;
  p.add(kapak);
  p.position.set(x, y, z);
  g.add(p);
}

function fincan(g, x, y, z) {
  ekle(g, new T.CylinderGeometry(0.045, 0.035, 0.1, 20), M.beyaz, x, y + 0.05, z);
  ekle(g, new T.CylinderGeometry(0.075, 0.075, 0.008, 24), M.beyaz, x, y + 0.004, z);
}

function defter(g, x, y, z) {
  const d = kutu(g, 0, 0.3, 0.012, 0.21, x, y + 0.006, z, M.beyaz);
  d.rotation.y = 0.15;
}

/** Cam duvar: siyah metal çerçeve, 0.9 m'de bir dikme; donuk = y ekseni dönüşü */
function camDuvar(g, uzun, yuk, x, z, donuk) {
  const p = new T.Group();
  kutu(p, 0, uzun, yuk, 0.012, 0, yuk / 2, 0, M.cam);
  const parca = Math.max(1, Math.round(uzun / 0.9));
  for (let i = 0; i <= parca; i++) kutu(p, 0, 0.04, yuk, 0.05, -uzun / 2 + (i * uzun) / parca, yuk / 2, 0, M.metal);
  kutu(p, 0, uzun, 0.05, 0.05, 0, yuk, 0, M.metal);
  kutu(p, 0, uzun, 0.05, 0.05, 0, 0.025, 0, M.metal);
  p.position.set(x, 0, z);
  p.rotation.y = donuk;
  g.add(p);
}

/** Bakır sarkıt lamba, gölgeli sıcak ışıkla */
function sarkit(g, x, y, z, guc = 6, golge = true) {
  ekle(g, new T.CylinderGeometry(0.006, 0.006, 0.8, 6), M.metal, x, y + 0.5, z);
  ekle(g, koni(0.26, 0.2), M.bakir, x, y, z);
  const l = new T.PointLight("#ffb36b", guc, 5, 1.4);
  l.position.set(x, y - 0.1, z);
  if (golge) {
    l.castShadow = true;
    l.shadow.mapSize.set(1024, 1024);
  }
  g.add(l);
}

/** Saksı bitkisi: koyu saksı, üst üste yaprak kümeleri */
function bitki(g, x, z, boy = 1) {
  ekle(g, new T.CylinderGeometry(0.2 * boy, 0.15 * boy, 0.4 * boy, 20), M.saksi, x, 0.2 * boy, z);
  for (let i = 0; i < 5; i++) {
    const a = i * 1.3;
    ekle(g, new T.SphereGeometry((0.22 - i * 0.02) * boy, 14, 10), M.yaprak, x + Math.cos(a) * 0.1 * boy, (0.55 + i * 0.16) * boy, z + Math.sin(a) * 0.1 * boy);
  }
}

/** Berjer: karamel döşemeli alçak koltuk */
function berjer(g, x, z, yon = 0) {
  const p = new T.Group();
  kutu(p, 0, 0.75, 0.2, 0.7, 0, 0.3, 0, M.koltuk);
  kutu(p, 0, 0.75, 0.5, 0.14, 0, 0.6, 0.28, M.koltuk);
  for (const sx of [-1, 1]) kutu(p, 0, 0.12, 0.28, 0.7, sx * 0.37, 0.5, 0, M.koltuk);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) kutu(p, 0, 0.04, 0.2, 0.04, sx * 0.32, 0.1, sz * 0.28, M.metal);
  p.position.set(x, 0, z);
  p.rotation.y = yon;
  g.add(p);
}

/** Bar taburesi */
function tabure(g, x, z) {
  ekle(g, new T.CylinderGeometry(0.18, 0.18, 0.06, 24), M.koltuk, x, 0.76, z);
  ekle(g, new T.CylinderGeometry(0.025, 0.025, 0.74, 10), M.metal, x, 0.37, z);
  ekle(g, new T.CylinderGeometry(0.2, 0.2, 0.02, 24), M.metal, x, 0.01, z);
  ekle(g, new T.TorusGeometry(0.15, 0.012, 8, 24), M.metal, x, 0.3, z).rotation.x = Math.PI / 2;
}

/** Ortak sıra: masa uzunluğunca yan yana kişiler, aralarında keçe paravan */
function paravanliSira(g, kisi, z, yon) {
  const ara = 0.8;
  const en = kisi * ara;
  const der = 0.7;
  masa(g, en, der, 0, z);
  const on = yon === 0 ? 1 : -1;
  kutu(g, 0, en, 0.5, 0.04, 0, 1.0, z - on * (der / 2 - 0.02), M.kece);
  for (let i = 0; i <= kisi; i++) kutu(g, 0, 0.04, 0.45, der - 0.05, -en / 2 + i * ara, 0.99, z, M.kece);
  for (let i = 0; i < kisi; i++) {
    const x = -en / 2 + ara / 2 + i * ara;
    sandalye(g, x, z + on * 0.62, yon);
    if (i % 2 === 0) laptop(g, x, 0.77, z + on * 0.05);
    else defter(g, x - 0.05, 0.77, z + on * 0.08);
    if (i % 3 === 1) fincan(g, x + 0.25, 0.77, z + on * 0.15);
    masaLambasi(g, x + 0.28, 0.77, z - on * 0.22, i % 2 === 0);
  }
}

/** Cam duvarlı oda: arka duvar dolu krem (ekranlı), üç yan cam */
function camOda(g, en, der, yuk = 2.6) {
  zemin(g, en + 0.6, der + 0.6);
  kutu(g, 0, en, yuk, 0.08, 0, yuk / 2, -der / 2, M.duvar);
  camDuvar(g, der, yuk, -en / 2, 0, Math.PI / 2);
  camDuvar(g, der, yuk, en / 2, 0, Math.PI / 2);
  camDuvar(g, en, yuk, 0, der / 2, 0);
}

/** PODS kabini: köşeleri yuvarlak meşe gövde, içi keçe kaplı, siyah çerçeveli cam kapı (+z yönünde) */
function kabin(g, x, ayrintili) {
  const p = new T.Group();
  const en = 1.3;
  const der = 1.25;
  const yuk = 2.25;
  const r = 0.07; // köşe yarıçapı
  const kal = 0.1; // duvar kalınlığı
  const ic = en - 2 * kal;
  // Taban ve tavan: köşeleri silindirle yuvarlanan levhalar
  for (const [y, h] of [[0.04, 0.08], [yuk - 0.05, 0.1]]) {
    kutu(p, 0, en - 2 * r, h, der, 0, y, 0, M.kabin);
    for (const sx of [-1, 1]) kutu(p, 0, r, h, der - 2 * r, sx * (en / 2 - r / 2), y, 0, M.kabin);
  }
  // Köşe dikmeleri, yan duvarlar, arka duvar ve kapı kasası
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) ekle(p, new T.CylinderGeometry(r, r, yuk, 20), M.kabin, sx * (en / 2 - r), yuk / 2, sz * (der / 2 - r));
    kutu(p, 0, kal, yuk - 0.18, der - 2 * r, sx * (en / 2 - kal / 2), yuk / 2 - 0.01, 0, M.kabin);
    kutu(p, 0, kal - r, yuk - 0.18, r, sx * (en / 2 - r - (kal - r) / 2), yuk / 2 - 0.01, der / 2 - r / 2, M.kabin);
    // İç yüz keçe
    kutu(p, 0, 0.015, yuk - 0.2, der - 0.2, sx * (ic / 2 - 0.008), yuk / 2 - 0.01, 0, M.kece);
  }
  kutu(p, 0, en - 2 * r, yuk - 0.18, kal, 0, yuk / 2 - 0.01, -der / 2 + kal / 2, M.kabin);
  kutu(p, 0, ic, yuk - 0.2, 0.015, 0, yuk / 2 - 0.01, -der / 2 + kal + 0.008, M.kece);

  // Cam kapı: siyah çerçeve, solda kol ve kilit, sağda iki menteşe
  const kz = der / 2 - 0.03;
  const kb = 0.09;
  const kh = yuk - 0.19;
  const cam = kutu(p, 0, ic - 0.08, kh - 0.08, 0.012, 0, kb + kh / 2, kz, M.cam);
  cam.castShadow = false;
  for (const sx of [-1, 1]) kutu(p, 0, 0.045, kh, 0.05, sx * (ic / 2 - 0.022), kb + kh / 2, kz, M.metal);
  for (const y of [kb + 0.022, kb + kh - 0.022]) kutu(p, 0, ic, 0.045, 0.05, 0, y, kz, M.metal);
  kutu(p, 0, 0.08, 0.2, 0.03, -ic / 2 + 0.05, 1.06, kz + 0.03, M.metal);
  kutu(p, 0, 0.17, 0.022, 0.022, -ic / 2 + 0.12, 1.09, kz + 0.07, M.metal);
  for (const y of [0.42, 1.85]) kutu(p, 0, 0.06, 0.11, 0.04, ic / 2 - 0.02, y, kz + 0.03, M.metal);

  // Tavanda havalandırma ızgarası ve gömme spot
  const ty = yuk - 0.105;
  for (let i = 0; i < 5; i++) kutu(p, 0, 0.26, 0.008, 0.014, 0.08, ty, -0.12 + i * 0.026, M.metal);
  ekle(p, daire(0.04), M.lambaIc, 0, ty, 0.2);

  // Duvara asılı masa, laptop, lamba, defter, fincan ve sandalye
  const mz = -der / 2 + kal + 0.24;
  kutu(p, 0, ic - 0.03, 0.045, 0.46, 0, 0.83, mz, M.kabin);
  laptop(p, 0, 0.855, mz + 0.05);
  masaLambasi(p, 0.36, 0.855, mz - 0.06, ayrintili);
  if (ayrintili) {
    defter(p, -0.34, 0.855, mz + 0.08);
    fincan(p, 0.4, 0.855, mz + 0.14);
  }
  sandalye(p, 0, 0.16, 0).position.y = 0.08; // kabin tabanının üstünde

  // Tavan spotu: gövde güneşi kestiği için içeriyi aydınlatır
  const l = new T.PointLight("#ffc48a", 2.6, 2.6, 1.5);
  l.position.set(0, yuk - 0.35, 0.15);
  p.add(l);

  p.position.set(x, 0, 0);
  g.add(p);
}

// ---- Maketler ----
const MAKETLER = {
  // PODS görüşme kabini: kapalı, meşe kaplı, cam kapılı tek kişilik kabin; yanında iki komşusu
  g01(g) {
    const ara = 1.5;
    zemin(g, 5.4, 3.4);
    for (let i = 0; i < 3; i++) kabin(g, (i - 1) * ara, i === 0);
    return { hedef: new T.Vector3(-0.15, 1.05, 0), uzaklik: 5.3, bakis: [-0.42, 0.16, 0.9] };
  },

  // 4 kişilik MEET odası: cam duvarlı küçük oda, meşe masa, bakır sarkıt lamba, duvar ekranı
  g05(g) {
    const der = 2.6;
    camOda(g, 3.2, der);
    kutu(g, 0, 1.3, 0.75, 0.05, -0.45, 1.45, -der / 2 + 0.07, M.ekran);
    kutu(g, 0, 0.9, 0.6, 0.02, 1.05, 1.35, -der / 2 + 0.05, M.beyaz);
    masa(g, 1.6, 0.9, 0, 0.05);
    sandalye(g, -0.4, -0.6, Math.PI);
    sandalye(g, 0.4, -0.6, Math.PI);
    sandalye(g, -0.4, 0.7, 0);
    sandalye(g, 0.4, 0.7, 0);
    laptop(g, -0.35, 0.77, 0.2);
    defter(g, 0.3, 0.77, -0.1);
    fincan(g, 0.6, 0.77, 0.25);
    fincan(g, -0.65, 0.77, -0.2);
    sarkit(g, 0, 1.7, 0.05);
    return { hedef: new T.Vector3(0, 0.8, 0), uzaklik: 4.6 };
  },

  // FOCUS masaları: birleşik uzun masa, her yer keçe paravanla ayrılmış, karşılıklı iki sıra
  g02(g) {
    zemin(g, 5.2, 4);
    paravanliSira(g, 5, -0.45, Math.PI);
    paravanliSira(g, 5, 0.45, 0);
    return { hedef: new T.Vector3(0, 0.75, 0), uzaklik: 4.6 };
  },


  // 2 kişilik MEET odası: kapalı küçük cam oda, karşılıklı iki kişi, arka duvarda keçe paneller
  g04(g) {
    const der = 2.2;
    camOda(g, 2.6, der);
    for (const x of [-0.72, 0, 0.72]) kutu(g, 0, 0.7, 1.3, 0.04, x, 1.45, -der / 2 + 0.06, M.kece);
    masa(g, 1.0, 0.75, 0, 0);
    sandalye(g, -0.75, 0, -Math.PI / 2);
    sandalye(g, 0.75, 0, Math.PI / 2);
    laptop(g, -0.2, 0.77, 0.18);
    defter(g, 0.25, 0.77, 0.2);
    fincan(g, -0.25, 0.77, -0.2);
    fincan(g, 0.25, 0.77, -0.2);
    sarkit(g, 0, 1.7, 0);
    return { hedef: new T.Vector3(0, 0.8, 0), uzaklik: 4.1 };
  },

  // Sunum hazırlık alanı: 8 kişilik cam oda, uzun masa, büyük ekran
  g06(g) {
    const der = 3.4;
    camOda(g, 4.4, der);
    kutu(g, 0, 2.0, 1.1, 0.05, 0, 1.5, -der / 2 + 0.07, M.ekran);
    masa(g, 2.6, 1.0, 0, 0.25);
    for (const x of [-0.85, 0, 0.85]) {
      sandalye(g, x, -0.4, Math.PI);
      sandalye(g, x, 0.9, 0);
    }
    sandalye(g, -1.6, 0.25, -Math.PI / 2);
    sandalye(g, 1.6, 0.25, Math.PI / 2);
    laptop(g, -0.85, 0.77, 0.05);
    laptop(g, 0.85, 0.77, 0.45);
    defter(g, 0, 0.77, 0.5);
    fincan(g, 0.3, 0.77, 0.0);
    fincan(g, -0.4, 0.77, 0.55);
    sarkit(g, -0.65, 1.7, 0.25, 4, false);
    sarkit(g, 0.65, 1.7, 0.25, 4);
    return { hedef: new T.Vector3(0, 0.8, 0), uzaklik: 5.6 };
  },

  // Kahve barı: kavisli meşe tezgâh, espresso makinesi, öğütücü, pasta vitrini, tabureler
  g07(g) {
    zemin(g, 4.4, 3.6);
    kutu(g, 0, 4.2, 2.6, 0.08, 0, 1.3, -1.6, M.duvar);
    // Arka raflar ve fincanlar
    for (let k = 0; k < 2; k++) {
      kutu(g, 0, 2.4, 0.04, 0.3, 0, 1.45 + k * 0.45, -1.42, M.mese(1));
      for (let i = 0; i < 8; i++) fincan(g, -1.0 + i * 0.28, 1.47 + k * 0.45, -1.42);
    }
    kutu(g, 0, 2.6, 0.9, 0.6, 0, 0.45, -1.2, M.mese(1));
    kutu(g, 0, 2.7, 0.04, 0.66, 0, 0.92, -1.2, M.tezgah);
    // Kavisli ön tezgâh
    const yay = new T.CylinderGeometry(2.2, 2.2, 1.05, 48, 1, true, -0.62, 1.24);
    const on = ekle(g, yay, M.mese(2), 0, 0.525, -1.9);
    on.material.side = T.DoubleSide;
    ekle(g, new T.CylinderGeometry(2.3, 2.3, 0.05, 48, 1, false, -0.62, 1.24), M.tezgah, 0, 1.07, -1.9);
    // Espresso makinesi ve öğütücü (arka tezgâhta)
    kutu(g, 0, 0.7, 0.42, 0.45, -0.5, 1.15, -1.2, M.krom);
    kutu(g, 0, 0.66, 0.06, 0.4, -0.5, 1.39, -1.2, M.metal);
    for (const x of [-0.68, -0.32]) ekle(g, new T.CylinderGeometry(0.035, 0.035, 0.08, 12), M.metal, x, 1.0, -0.98);
    ekle(g, new T.CylinderGeometry(0.09, 0.09, 0.3, 16), M.metal, 0.2, 1.09, -1.2);
    ekle(g, new T.CylinderGeometry(0.11, 0.06, 0.2, 16, 1, true), M.cam, 0.2, 1.34, -1.2);
    // Pasta vitrini (ön tezgâhta)
    kutu(g, 0, 0.7, 0.35, 0.4, 0.75, 1.27, 0.15, M.cam);
    for (let i = 0; i < 4; i++) ekle(g, new T.CylinderGeometry(0.06, 0.06, 0.06, 16), M.pasta, 0.5 + i * 0.16, 1.15, 0.15);
    fincan(g, -0.3, 1.1, 0.28);
    for (const x of [-1.0, -0.35, 0.3]) tabure(g, x, 0.75);
    for (const x of [-1.2, 0, 1.2]) sarkit(g, x, 2.0, 0.0, 3, x === 0);
    bitki(g, 1.8, -1.2, 1);
    return { hedef: new T.Vector3(0, 0.9, -0.4), uzaklik: 4.8 };
  },

  // Ortak mola alanı: uzun ortak masa, bank ve sandalyeler, bitkiler, kahve ve pastalar
  g08(g) {
    zemin(g, 4.6, 3.6);
    masa(g, 2.6, 0.9, 0, 0);
    kutu(g, 0, 2.4, 0.08, 0.38, 0, 0.45, -0.75, M.mese(1));
    for (const x of [-1.05, 1.05]) kutu(g, 0, 0.06, 0.42, 0.3, x, 0.21, -0.75, M.metal);
    for (const x of [-0.9, 0, 0.9]) sandalye(g, x, 0.65, 0);
    for (const x of [-0.95, -0.15, 0.6]) fincan(g, x, 0.77, x > 0 ? 0.15 : -0.1);
    ekle(g, new T.CylinderGeometry(0.17, 0.17, 0.015, 28), M.beyaz, 0.15, 0.775, -0.05);
    for (let i = 0; i < 3; i++) ekle(g, new T.CylinderGeometry(0.05, 0.05, 0.05, 14), M.pasta, 0.08 + i * 0.07, 0.81, -0.05 + (i % 2) * 0.05);
    defter(g, -0.5, 0.77, 0.12);
    bitki(g, -1.9, -1.2, 1.3);
    bitki(g, 1.9, -1.1, 1.1);
    bitki(g, 1.8, 1.2, 0.8);
    sarkit(g, -0.6, 2.0, 0, 3, false);
    sarkit(g, 0.6, 2.0, 0, 3);
    return { hedef: new T.Vector3(0, 0.6, 0), uzaklik: 4.4 };
  },
};

export const MODEL_VAR = new Set(Object.keys(MAKETLER));

export function webglVar() {
  try {
    const c = document.createElement("canvas");
    return !!(window.WebGL2RenderingContext && c.getContext("webgl2"));
  } catch {
    return false;
  }
}

export function sahneKur(kap, id, { donsun = true } = {}) {
  const kur = MAKETLER[id];
  if (!kur) return null;

  const renderer = new T.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  kap.append(renderer.domElement);

  const sahne = new T.Scene();
  sahne.background = new T.Color("#1a1210");
  sahne.fog = new T.Fog("#1a1210", 7, 16);

  // Altın saat ışığı: sıcak güneş + yumuşak ortam
  sahne.add(new T.HemisphereLight("#fff1de", "#2a1c14", 1.0));
  const gunes = new T.DirectionalLight("#ffd8ac", 1.8);
  gunes.position.set(3.5, 5, 2.5);
  gunes.castShadow = true;
  gunes.shadow.mapSize.set(2048, 2048);
  gunes.shadow.camera.left = gunes.shadow.camera.bottom = -4;
  gunes.shadow.camera.right = gunes.shadow.camera.top = 4;
  gunes.shadow.bias = -0.0005;
  gunes.shadow.radius = 4;
  sahne.add(gunes);

  const maket = new T.Group();
  const { hedef, uzaklik, bakis = [0.75, 0.55, 0.7] } = kur(maket);
  sahne.add(maket);

  const kamera = new T.PerspectiveCamera(40, 4 / 3, 0.05, 50);
  kamera.position.set(hedef.x + uzaklik * bakis[0], hedef.y + uzaklik * bakis[1], hedef.z + uzaklik * bakis[2]);

  const kontrol = new T.OrbitControls(kamera, renderer.domElement);
  kontrol.target.copy(hedef);
  kontrol.enableDamping = true;
  kontrol.dampingFactor = 0.08;
  kontrol.enablePan = false;
  kontrol.minDistance = uzaklik * 0.5;
  kontrol.maxDistance = uzaklik * 1.6;
  kontrol.maxPolarAngle = Math.PI * 0.47; // zeminin altına inmez
  kontrol.autoRotate = donsun;
  kontrol.autoRotateSpeed = 1.2;
  kontrol.update();

  function boyutla() {
    const { clientWidth: g, clientHeight: y } = kap;
    if (!g || !y) return;
    renderer.setSize(g, y, false);
    kamera.aspect = g / y;
    kamera.updateProjectionMatrix();
  }
  const gozcu = new ResizeObserver(boyutla);
  gozcu.observe(kap);
  boyutla();

  let calisiyor = true;
  renderer.setAnimationLoop(() => {
    if (!calisiyor) return;
    kontrol.update();
    renderer.render(sahne, kamera);
  });

  return {
    dondur(acik) {
      kontrol.autoRotate = acik;
    },
    kapat() {
      calisiyor = false;
      renderer.setAnimationLoop(null);
      gozcu.disconnect();
      kontrol.dispose();
      sahne.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
      });
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
