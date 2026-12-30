// Kaydırmaya bağlı film: bir kare dizisini ilerleme değerine (p) göre canvas'a çizer.
// Kullanan: js/dron.js, js/kahve.js. Sahne kabında data-film (klasör, "/" ile biter) ve
// data-film-kare (kare sayısı) bulunur; klasörde masa/ (geniş ekran) ve mobil/ (dikey) alt
// klasörleri, içinde 000.webp, 001.webp ... vardır.
//
// BASE_FILM.kur(sahne, secenek) -> { ciz(p), sifirla() }
//   secenek.sonP     son kare bu ilerlemede gelir, kalan kaydırmada son kare durur (varsayılan 1)
//   secenek.odakX    geniş ekranda yatay odak (0..1); cover kırpımı bu noktayı ortada tutar (0,5)
//   secenek.odakY    geniş ekranda dikey kırpım (0 = üst kenar görünür, 0,5 = ortadan; varsayılan 0,5)
//   secenek.ustPay   () => px: dikey ekranda kare bu kadar aşağıdan başlar (şeffaf header'ın altı)
//   secenek.nefes    { genlik, kayma, sure, bitisP, odakX, odakY }: kaydırılmadan dururken açılış
//                    karesi yavaşça yakınlaşıp uzaklaşır (genlik: en çok ölçek artışı, kayma: genişliğin
//                    payı kadar yatay salınım, sure: bir tur ms); p bitisP'ye gelince yumuşakça durur.
//   secenek.mobilHedef   dikey ekranda karenin görünecek genişlik payı (0..1; 0 = yalnız cover)
//   secenek.mobilKarisim t => 0..1: t (0..1, karenin dizideki yeri) için cover'dan hedefe geçiş
// İlk kare yüklenince sahneye sahne--film eklenir; CSS sabit görselleri gizler. Veri tasarrufunda,
// hareket azaltmada (sahne--canli yok) ya da data-film yoksa hiçbir şey yüklenmez.

(() => {
  const sinirla = (v) => Math.min(1, Math.max(0, v));
  const yumusak = (t) => t * t * (3 - 2 * t);
  const ZEMIN = "rgb(18 12 10)"; // sitenin okunurluk örtüleriyle aynı koyu ton
  const tasarruf = navigator.connection?.saveData === true;
  const genis = window.matchMedia("(min-aspect-ratio: 1/1)");

  function kur(sahne, secenek = {}) {
    const sonP = secenek.sonP ?? 1;
    const odakX = secenek.odakX ?? 0.5;
    const odakY = secenek.odakY ?? 0.5;
    const ustPay = secenek.ustPay ?? (() => 0);
    const nefes = secenek.nefes ?? null;
    const mobilHedef = secenek.mobilHedef ?? 0;
    const mobilKarisim = secenek.mobilKarisim ?? (() => 1);
    const kok = sahne.dataset.film;
    const kareSayisi = Number(sahne.dataset.filmKare) || 0;

    let tuval = null;
    let baglam = null;
    let kareler = []; // yüklenen Image'lar (yüklenmeyen: undefined)
    let dizi = ""; // "masa" | "mobil"
    // Kareler sayfa yüklenince inmeye başlar: açılış görselinin bant genişliğini paylaşmaz
    let sayfaHazir = document.readyState === "complete";
    let simdiP = 0;
    let cizilen = -1;
    let istek = 0; // yeni dizi istenince eski yüklemeler bırakılsın
    let nefesDongu = 0; // çalışan requestAnimationFrame kimliği
    let nefesBas = 0; // döngünün başladığı an (faz 0'dan başlar, sıçrama olmaz)
    let nefesFaz = 0; // 0..1 yakınlaşma, -1..1 yatay salınım için zaman açısı

    const nefesAgirlik = (p) => (nefes ? 1 - yumusak(sinirla(p / nefes.bitisP)) : 0);

    function tuvalHazirla() {
      if (tuval) return;
      tuval = document.createElement("canvas");
      tuval.className = "sahne__film";
      tuval.setAttribute("aria-hidden", "true");
      sahne.querySelector(".sahne__sabit").prepend(tuval);
      baglam = tuval.getContext("2d");
      new ResizeObserver(() => {
        const oran = Math.min(window.devicePixelRatio || 1, 2);
        tuval.width = Math.round(tuval.clientWidth * oran);
        tuval.height = Math.round(tuval.clientHeight * oran);
        cizilen = -1;
        kareCiz(simdiP);
      }).observe(tuval);
    }

    // En yakın yüklenmiş kareyi bul (önce geriye, sonra ileriye bak)
    function yakinKare(i) {
      for (let d = 0; d < kareSayisi; d++) {
        if (kareler[i - d]) return i - d;
        if (kareler[i + d]) return i + d;
      }
      return -1;
    }

    function kareCiz(p) {
      if (!baglam || !kareler[0]) return;
      // Kaydırma iki kare arasına düşünce ikisi karıştırılır: adım adım atlama yerine yumuşak akış
      const konum = sinirla(p / sonP) * (kareSayisi - 1);
      const alt = Math.floor(konum);
      const i = yakinKare(alt);
      if (i < 0) return;
      const sonraki = i === alt && alt + 1 < kareSayisi ? kareler[alt + 1] : null;
      const karisim = sonraki ? konum - alt : 0;
      const anahtar = i + Math.round(karisim * 24) / 25;
      if (anahtar === cizilen && !nefesDongu) return;
      const img = kareler[i];
      const { width: cw, height: ch } = tuval;
      const nw = img.naturalWidth;
      const nh = img.naturalHeight;
      // object-fit: cover
      let s = Math.max(cw / nw, ch / nh);
      if (dizi === "mobil" && mobilHedef > 0) {
        // Dikey ekranda kamera gerektiği kadar uzaklaşır; görüntü üstte kalır, altta açılan
        // koyu alan yazının yeridir.
        const kapla = Math.min(nw, (nh * cw) / ch); // cover'da görünen kaynak genişliği
        const uzak = Math.max(kapla, nw * mobilHedef);
        const t = sinirla(mobilKarisim(konum / (kareSayisi - 1)));
        s = cw / (kapla + (uzak - kapla) * t);
      }
      let w = nw * s;
      let h = nh * s;
      let x = dizi === "masa" ? Math.min(0, Math.max(cw - w, cw / 2 - odakX * w)) : (cw - w) / 2;
      const oran = tuval.clientHeight ? ch / tuval.clientHeight : 1;
      let y = h >= ch ? (ch - h) * odakY : Math.min(ustPay() * oran, ch - h);
      // Nefes: odak noktası etrafında hafif yakınlaşma + yatay salınım (yalnız açılışta)
      const a = nefesDongu ? nefesAgirlik(p) : 0;
      if (a > 0) {
        const k = 1 + nefes.genlik * a * (1 - Math.cos(nefesFaz)) / 2;
        const fx = x + w * nefes.odakX;
        const fy = y + h * nefes.odakY;
        x = fx - (fx - x) * k + Math.sin(nefesFaz) * nefes.kayma * cw * a;
        y = fy - (fy - y) * k;
        w *= k;
        h *= k;
        if (dizi === "masa") x = Math.min(0, Math.max(cw - w, x));
      }
      baglam.fillStyle = ZEMIN;
      baglam.fillRect(0, 0, cw, ch);
      baglam.imageSmoothingQuality = "high";
      baglam.drawImage(img, x, y, w, h);
      if (karisim > 0.02) {
        baglam.globalAlpha = karisim;
        baglam.drawImage(sonraki, x, y, w, h);
        baglam.globalAlpha = 1;
      }
      if (h < ch) {
        // Görüntünün alt kenarı zemine yumuşakça karışsın
        const alt = y + h;
        const g = baglam.createLinearGradient(0, alt - h * 0.3, 0, alt);
        g.addColorStop(0, "rgb(18 12 10 / 0)");
        g.addColorStop(1, ZEMIN);
        baglam.fillStyle = g;
        baglam.fillRect(0, alt - h * 0.3, cw, h * 0.3 + 1);
      }
      cizilen = anahtar;
    }

    // Yükleme sırası: önce kaba (her 10. kare), sonra her 5., sonra hepsi; kaydırma erken çalışır
    function yuklemeSirasi() {
      const sira = [];
      const gorulen = new Set();
      for (const adim of [10, 5, 1]) {
        for (let i = 0; i < kareSayisi; i += adim) {
          if (!gorulen.has(i)) { gorulen.add(i); sira.push(i); }
        }
      }
      return sira;
    }

    function kareYukle(yeniDizi, i, no) {
      return new Promise((tamam) => {
        const img = new Image();
        img.decoding = "async";
        img.onload = () => {
          if (no === istek && dizi === yeniDizi) kareler[i] = img;
          tamam(true);
        };
        img.onerror = () => tamam(false);
        img.src = `${kok}${yeniDizi}/${String(i).padStart(3, "0")}.webp`;
      });
    }

    async function yukle() {
      if (!kok || !kareSayisi || tasarruf || !sahne.classList.contains("sahne--canli")) return;
      const yeniDizi = genis.matches ? "masa" : "mobil";
      if (yeniDizi === dizi) return;
      const no = ++istek;
      dizi = yeniDizi;
      kareler = [];
      cizilen = -1;
      tuvalHazirla();

      const sira = yuklemeSirasi();
      // İlk kare: hazır olunca film görünür olur
      if (!(await kareYukle(yeniDizi, sira[0], no)) || no !== istek) return;
      sahne.classList.add("sahne--film");
      kareCiz(simdiP);
      nefesBaslat();

      // Kalanlar: aynı anda 4 istek
      let sonraki = 1;
      const isci = async () => {
        while (sonraki < sira.length && no === istek) {
          const i = sira[sonraki++];
          await kareYukle(yeniDizi, i, no);
          if (no === istek) { cizilen = -1; kareCiz(simdiP); }
        }
      };
      await Promise.all([isci(), isci(), isci(), isci()]);
    }

    function nefesBaslat() {
      if (!nefes || nefesDongu || !kareler[0] || nefesAgirlik(simdiP) <= 0) return;
      nefesBas = 0;
      const tik = (zaman) => {
        if (!nefesBas) nefesBas = zaman;
        nefesFaz = ((zaman - nefesBas) / nefes.sure) * 2 * Math.PI;
        if (!dizi || nefesAgirlik(simdiP) <= 0) {
          nefesDongu = 0;
          cizilen = -1;
          kareCiz(simdiP);
          return;
        }
        kareCiz(simdiP);
        nefesDongu = requestAnimationFrame(tik);
      };
      nefesDongu = requestAnimationFrame(tik);
    }

    if (!sayfaHazir) {
      window.addEventListener("load", () => {
        sayfaHazir = true;
        yukle();
      }, { once: true });
    }

    genis.addEventListener("change", () => {
      if (dizi) yukle();
    });

    return {
      ciz(p) {
        simdiP = p;
        if (!dizi && sayfaHazir) yukle();
        kareCiz(p);
        nefesBaslat();
      },
      // Hareket azaltma: film bırakılır, sabit görseller görünür
      sifirla() {
        cancelAnimationFrame(nefesDongu);
        nefesDongu = 0;
        istek++;
        dizi = "";
        kareler = [];
        cizilen = -1;
        sahne.classList.remove("sahne--film");
      },
    };
  }

  window.BASE_FILM = { kur };
})();
