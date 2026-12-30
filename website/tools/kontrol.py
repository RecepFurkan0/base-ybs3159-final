"""BASE sitesi statik denetimi. Yalnız Python standart kütüphanesi.

Kullanım:
  py -3 tools/kontrol.py              # sayfa denetimi
  py -3 tools/kontrol.py --kontrast   # palet kontrast tablosu
Çıkış kodu: hata varsa 1.
"""
from __future__ import annotations

import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit

KOK = Path(__file__).resolve().parent.parent

PAGES = [
    ("index.html", "en/index.html"),
    ("hakkimizda.html", "en/about.html"),
    ("alanlar.html", "en/spaces.html"),
    ("topluluk.html", "en/community.html"),
    ("galeri.html", "en/gallery.html"),
    ("rezervasyon.html", "en/reservation.html"),
    ("iletisim.html", "en/contact.html"),
    ("kvkk.html", "en/privacy.html"),
    ("rezervasyonum.html", "en/my-booking.html"),
    ("asistan.html", "en/assistant.html"),
    ("menu.html", "en/menu.html"),
]
MENU_SIRASI = [0, 1, 2, 10, 3, 4, 5, 6]  # menüdeki sayfalar (PAGES sırası); KVKK metni, Rezervasyonum ve Asistan footer'ın son satırında
MENU_SAYISI = len(MENU_SIRASI)

PALET = {
    "espresso": "#493125",
    "karamel": "#B7784A",
    "krem": "#EAD8BF",
    "terracotta": "#BD7058",
    "kirik-beyaz": "#FAF6EF",
    "gece": "#1A1210",
    "yuzey": "#2A1D17",
    "ikincil": "#B8A189",
}

# v2 koyu tema: metin/zemin çiftleri en az 4,5:1 olmalı
TEMA_CIFTLERI = [("krem", "gece"), ("krem", "yuzey"), ("ikincil", "gece"), ("ikincil", "yuzey"), ("karamel", "gece")]


class Sayfa(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.lang = None
        self.h1 = 0
        self.main = 0
        self.title = ""
        self._in_title = False
        self.description = None
        self.yerel: list[str] = []
        self.bos_hash = 0
        self.alternates: dict[str, str] = {}
        self.anchors: list[dict] = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "a":
            self.anchors.append(a)
        if tag == "html":
            self.lang = a.get("lang")
        elif tag == "h1":
            self.h1 += 1
        elif tag == "main":
            self.main += 1
        elif tag == "title":
            self._in_title = True
        elif tag == "meta" and a.get("name") == "description":
            self.description = (a.get("content") or "").strip()
        if tag == "link" and a.get("rel") == "alternate" and a.get("hreflang"):
            self.alternates[a["hreflang"]] = a.get("href", "")
        for key in ("href", "src"):
            val = a.get(key)
            if val is None:
                continue
            if val == "#":
                self.bos_hash += 1
                continue
            parts = urlsplit(val)
            if parts.scheme or val.startswith(("//", "mailto:", "tel:", "#")):
                continue
            self.yerel.append(parts.path)
        srcset = a.get("srcset")
        if srcset:
            for parca in srcset.split(","):
                yol = parca.strip().split(" ")[0]
                if yol and not urlsplit(yol).scheme:
                    self.yerel.append(yol)

    def handle_endtag(self, tag):
        if tag == "title":
            self._in_title = False

    def handle_data(self, data):
        if self._in_title:
            self.title += data


def denetle() -> list[str]:
    hatalar: list[str] = []
    for tr, en in PAGES:
        for yol, dil, es, es_dil in ((tr, "tr", en, "en"), (en, "en", tr, "tr")):
            dosya = KOK / yol
            if not dosya.exists():
                hatalar.append(f"{yol}: dosya yok")
                continue
            p = Sayfa()
            p.feed(dosya.read_text(encoding="utf-8"))
            if p.lang != dil:
                hatalar.append(f"{yol}: lang={p.lang!r}, beklenen {dil!r}")
            if p.h1 != 1:
                hatalar.append(f"{yol}: {p.h1} adet h1")
            if p.main != 1:
                hatalar.append(f"{yol}: {p.main} adet main")
            if not p.title.strip():
                hatalar.append(f"{yol}: title boş")
            if not p.description:
                hatalar.append(f"{yol}: meta description yok")
            if p.bos_hash:
                hatalar.append(f'{yol}: {p.bos_hash} adet href="#"')
            for hedef in p.yerel:
                if not hedef:
                    continue
                if not (dosya.parent / hedef).resolve().exists():
                    hatalar.append(f"{yol}: kırık yol {hedef}")
            # iki yönlü hreflang: kendisi ve eşi
            for hl, beklenen in ((dil, yol), (es_dil, es)):
                href = p.alternates.get(hl)
                if href is None:
                    hatalar.append(f"{yol}: hreflang={hl} alternatifi yok")
                    continue
                gercek = (dosya.parent / href).resolve()
                if gercek != (KOK / beklenen).resolve():
                    hatalar.append(f"{yol}: hreflang={hl} -> {href}, beklenen {beklenen}")
            hatalar += header_denetle(yol, dosya, p, es, es_dil)
    hatalar += alanlar_denetle()
    hatalar += galeri_denetle()
    hatalar += dil_denetle()
    hatalar += tema_denetle()
    hatalar += form_denetle()
    hatalar += sahne_denetle()
    return hatalar


def sahne_denetle() -> list[str]:
    """v2: ana sayfada dron sahnesi: 3 tam ekran kare, her karede metin, h1 sahnede, 'Sahneyi geç' bağlantısı."""
    import re

    h: list[str] = []
    for yol in ("index.html", "en/index.html"):
        dosya = KOK / yol
        html = dosya.read_text(encoding="utf-8")
        m = re.search(r'<section class="sahne sahne--dron"[^>]*>.*?</section>', html, re.S)
        if not m:
            h.append(f"{yol}: dron sahnesi (section.sahne--dron) yok")
            continue
        sahne = m.group(0)
        adimlar = re.findall(r'<div class="sahne__adim"[^>]*>.*?<figure class="sahne__kare">(.*?)</figure>(.*?)</div>\s*</div>', sahne, re.S)
        if len(adimlar) != 3:
            h.append(f"{yol}: {len(adimlar)} sahne adımı, beklenen 3 (kare + metin)")
        for kare, metin in adimlar:
            img = re.search(r"<img [^>]*>", kare)
            if not img or not all(k in img.group(0) for k in ('width="', 'height="', 'alt="')) or 'alt=""' in img.group(0):
                h.append(f"{yol}: sahne karesinde width/height/alt eksik")
            if 'class="sahne__metin"' not in metin:
                h.append(f"{yol}: sahne adımında metin yok")
        for ad in ("masa", "ic", "dis"):
            for tur in ("genis", "dar"):
                if f"assets/images/dron/{ad}-{tur}.webp" not in sahne:
                    h.append(f"{yol}: {ad}-{tur}.webp sahnede kullanılmıyor")
        if "<h1" not in sahne:
            h.append(f"{yol}: h1 dron sahnesinin içinde değil")
        gec = re.search(r'<a class="sahne__gec" href="#([\w-]+)"', html)
        if not gec:
            h.append(f"{yol}: 'Sahneyi geç' bağlantısı yok")
        elif f'id="{gec.group(1)}"' not in html:
            h.append(f"{yol}: 'Sahneyi geç' hedefi #{gec.group(1)} sayfada yok")
        for js in ("sahne.js", "film.js", "dron.js", "kahve.js"):
            if f'js/{js}" defer' not in html:
                h.append(f"{yol}: js/{js} yüklenmiyor")
        if 'class="hero' in html:
            h.append(f"{yol}: eski hero hâlâ duruyor")
        h += [f"{yol}: {s}" for s in kahve_sahnesi(html)]
        h += [f"{yol}: {s}" for s in serit_ve_kapanis(dosya, html)]
    return h


def serit_ve_kapanis(dosya: Path, html: str) -> list[str]:
    """v2 Görev 7: alanlar şeridi 3 kategori bağlantısı (var olan karta iner) ve dış cepheli kapanış + rezervasyon düğmesi."""
    import re

    h: list[str] = []
    m = re.search(r'<section class="serit[^"]*" aria-labelledby="serit-baslik">.*?</section>', html, re.S)
    if not m:
        h.append("alanlar şeridi (section.serit) yok")
    else:
        if 'id="serit-baslik"' not in m.group(0):
            h.append("şerit başlığı #serit-baslik yok")
        baglar = re.findall(r'<a class="serit__bag" href="([^"#]+)#(alan-g\d\d)"', m.group(0))
        if len(baglar) != 3:
            h.append(f"şeritte {len(baglar)} kategori bağlantısı, beklenen 3")
        for hedef, kimlik in baglar:
            yol = dosya.parent / hedef
            if not yol.exists() or f'id="{kimlik}"' not in yol.read_text(encoding="utf-8"):
                h.append(f"şerit bağlantısı {hedef}#{kimlik} karta inmiyor")
    k = re.search(r'<section class="kapanis"[^>]*>.*?</section>', html, re.S)
    if not k:
        h.append("kapanış bölümü (section.kapanis) yok")
    else:
        if "assets/images/dron/dis-" not in k.group(0):
            h.append("kapanışta dış cephe karesi yok")
        if not re.search(r'<a class="dugme dugme--ana[^"]*" href="(rezervasyon|reservation)\.html"', k.group(0)):
            h.append("kapanışta rezervasyona giden dugme--ana yok")
    return h


def kahve_sahnesi(html: str) -> list[str]:
    """Kahve sahnesi (film): iced latte kare dizisi + sabit son kare; üç not HTML'de (JS'siz okunur)."""
    import re

    m = re.search(r'<section class="sahne sahne--kahve" id="kahve"[^>]*>.*?</section>', html, re.S)
    if not m:
        return ['kahve sahnesi (section.sahne.sahne--kahve#kahve) yok']
    s = m.group(0)
    h: list[str] = []
    bas = re.match(r"<section[^>]*>", s).group(0)
    film = re.search(r'data-film="([^"]+)"', bas)
    kare = re.search(r'data-film-kare="(\d+)"', bas)
    if not film or not kare:
        h.append("data-film / data-film-kare yok")
    else:
        klasor = KOK / film.group(1).replace("../", "")
        for dizi in ("masa", "mobil"):
            adet = len(list((klasor / dizi).glob("*.webp")))
            if adet != int(kare.group(1)):
                h.append(f"{dizi}/ {adet} kare, data-film-kare {kare.group(1)}")
    for tur in ("genis", "dar"):
        if f"assets/images/kahve/kahve-{tur}.webp" not in s:
            h.append(f"sabit kahve-{tur}.webp yok")
    img = re.search(r"<img [^>]*>", s)
    if not img or not re.search(r'alt="[^"]+"', img.group(0)):
        h.append("sabit kahve görseli alt metinsiz")
    notlar = re.search(r'<ol class="kahve__notlar">(.*?)</ol>', s, re.S)
    if not notlar or len(re.findall(r"<li\b", notlar.group(1))) != 3:
        h.append("kahve__notlar listesinde 3 madde yok")
    if re.search(r"₺|\bTL\b|fiyat|price", s, re.I):
        h.append("kahve sahnesinde fiyat var")
    return h


YASAK_API = ("XMLHttpRequest", "localStorage", "sessionStorage", "indexedDB", "sendBeacon", "document.cookie", "innerHTML", "http://", "https://")
# sayfa çifti, form kimliği, betik, sunucu adresi, alanlar, onay bölümü
FORMLAR = [
    (("rezervasyon.html", "en/reservation.html"), "rezervasyon", "js/rezervasyon.js", "/api/reservations",
     ("alan", "tarih", "kisi", "dilim", "baslangic", "saat", "tip", "ad", "email", "telefon", "kvkk", "website"), "rez-onay"),
    (("iletisim.html", "en/contact.html"), "mesaj-formu", "js/iletisim.js", "/api/contact",
     ("ad", "email", "konu", "mesaj", "kvkk", "website"), "mesaj-onay"),
    (("rezervasyonum.html", "en/my-booking.html"), "rezervasyonum", "js/rezervasyonum.js", "/api/my-booking",
     ("kod", "email", "website"), "rezum-sonuc"),
    (("index.html", "en/index.html"), "bulten-formu", "js/bulten.js", "/api/newsletter",
     ("ad", "email", "tip", "izin", "website"), "bulten-onay"),
]


def form_denetle() -> list[str]:
    """Formlar yalnız sitenin kendi sunucusuna gönderir, tarayıcıda veri saklamaz; alanlar ve KVKK onayı tam."""
    import re

    h: list[str] = []
    for js in ("js/form.js", "js/rezervasyon.js", "js/rezervasyonum.js", "js/rez-araclar.js", "js/asistan.js", "js/iletisim.js", "js/bulten.js"):
        kod = (KOK / js).read_text(encoding="utf-8")
        h += [f"{js}: yasak API {y}" for y in YASAK_API if y in kod]
    for yol in (y for cift in PAGES for y in cift):
        if 'js/asistan.js" defer' not in (KOK / yol).read_text(encoding="utf-8"):
            h.append(f"{yol}: BASE Asistan betiği yok")
    for sayfalar, kimlik, js, adres, alanlar, onay in FORMLAR:
        if f'adres: "{adres}"' not in (KOK / js).read_text(encoding="utf-8"):
            h.append(f"{js}: {adres} adresine göndermiyor")
        for yol in sayfalar:
            html = (KOK / yol).read_text(encoding="utf-8")
            form = re.search(rf'<form\b[^>]*id="{kimlik}"[^>]*>.*?</form>', html, re.S)
            if not form:
                h.append(f'{yol}: form id="{kimlik}" yok')
                continue
            f = form.group(0)
            if "action=" in f:
                h.append(f"{yol}: form action taşımamalı, gönderimi js/form.js yapar")
            if not re.search(r'<button type="submit"[^>]*\bdisabled\b', f):
                h.append(f"{yol}: gönder düğmesi JS yokken disabled olmalı")
            if not re.search(r'class="form__ozet"[^>]*aria-live="polite"', f):
                h.append(f'{yol}: aria-live="polite" form özeti yok')
            h += [f"{yol}: {a} alanı yok" for a in alanlar if f'name="{a}"' not in f]
            h += [f"{yol}: {a} alanının hata kutusu yok" for a in alanlar if a != "website" and f'id="{a}-hata"' not in f]
            if not re.search(rf'<section[^>]*id="{onay}"[^>]*\bhidden\b', html):
                h.append(f"{yol}: onay bölümü başta hidden olmalı")
            if f'{"privacy" if yol.startswith("en/") else "kvkk"}.html' not in f:
                h.append(f"{yol}: formda KVKK metni bağlantısı yok")
    return h


# v2: BASE açık bir kafe gibi anlatılır; bu ifadeler görünür metinde, title, description ve alt'ta geçmez
YASAK_IFADE = ("planlan", "konsept", "henüz", "prototip", "ders projesi", "planned", "concept", "not an operating", "prototype", "course project", "ön talep", "note of interest")


class Metin(HTMLParser):
    """Görünür metni (script/style hariç) ve title, description, alt değerlerini toplar."""

    def __init__(self) -> None:
        super().__init__()
        self.parcalar: list[str] = []
        self._atla = 0

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag in ("script", "style"):
            self._atla += 1
        if a.get("alt"):
            self.parcalar.append(a["alt"])
        if tag == "meta" and a.get("name") == "description":
            self.parcalar.append(a.get("content") or "")

    def handle_endtag(self, tag):
        if tag in ("script", "style") and self._atla:
            self._atla -= 1

    def handle_data(self, data):
        if not self._atla and data.strip():
            self.parcalar.append(data)


def dil_denetle() -> list[str]:
    h: list[str] = []
    for cift in PAGES:
        for yol in cift:
            dosya = KOK / yol
            if not dosya.exists():
                continue
            m = Metin()
            m.feed(dosya.read_text(encoding="utf-8"))
            metin = " ".join(m.parcalar).casefold()
            for ifade in YASAK_IFADE:
                if ifade in metin:
                    h.append(f"{yol}: '{ifade}' geçiyor")
    veri = (KOK / "js" / "alanlar-data.js").read_text(encoding="utf-8").casefold()
    for ifade in YASAK_IFADE:
        if ifade in veri:
            h.append(f"js/alanlar-data.js: '{ifade}' geçiyor")
    # Görselin içine yazılmış metin de ziyaretçiye görünür (ör. yer tutucu SVG'ler)
    for svg in sorted((KOK / "assets" / "images").rglob("*.svg")):
        icerik = svg.read_text(encoding="utf-8").casefold()
        for ifade in dict.fromkeys(YASAK_IFADE + ("konsept", "concept")):
            if ifade in icerik:
                h.append(f"{svg.relative_to(KOK).as_posix()}: '{ifade}' geçiyor")
    return h


def tema_denetle() -> list[str]:
    """v2: koyu tema kontrastı ve Bricolage Grotesque + DM Sans fontları."""
    h: list[str] = []
    for fg, bg in TEMA_CIFTLERI:
        r = oran(PALET[fg], PALET[bg])
        if r < 4.5:
            h.append(f"kontrast {fg}/{bg} {r:.2f}:1 < 4,5")
    for cift in PAGES:
        for yol in cift:
            dosya = KOK / yol
            if not dosya.exists():
                continue
            bas = dosya.read_text(encoding="utf-8").split("</head>")[0]
            if "family=Bricolage+Grotesque" not in bas or "family=DM+Sans" not in bas:
                h.append(f"{yol}: Bricolage Grotesque + DM Sans yüklenmiyor")
            if "DM+Serif+Display" in bas:
                h.append(f"{yol}: eski DM Serif Display hâlâ yükleniyor")
    return h


def galeri_denetle() -> list[str]:
    """Galeride en az 6 görsel; her biri button içinde, width/height ve lazy; dialog var."""
    import re

    h: list[str] = []
    for yol in ("galeri.html", "en/gallery.html"):
        dosya = KOK / yol
        if not dosya.exists():
            continue
        html = dosya.read_text(encoding="utf-8")
        ogeler = re.findall(r'<button type="button" class="galeri__oge".*?</button>', html, re.S)
        if len(ogeler) < 6:
            h.append(f"{yol}: {len(ogeler)} galeri öğesi, en az 6 olmalı")
        for o in ogeler:
            img = re.search(r"<img [^>]*>", o)
            if not img or not all(k in img.group(0) for k in ('width="', 'height="', 'loading="lazy"', 'alt="')):
                h.append(f"{yol}: galeri görselinde width/height/lazy/alt eksik")
                break
        if '<dialog class="galeri-dialog"' not in html:
            h.append(f"{yol}: galeri dialog'u yok")
    return h


def alanlar_denetle() -> list[str]:
    """Alanlar sayfalarında 9 kart (3 kategori x 3) ve ayrıntı dialog'u."""
    import re

    h: list[str] = []
    for yol in ("alanlar.html", "en/spaces.html"):
        dosya = KOK / yol
        if not dosya.exists():
            continue
        html = dosya.read_text(encoding="utf-8")
        kartlar = re.findall(r'<article class="alan-kart"[^>]*data-kategori="(\w+)".*?</article>', html, re.S)
        # Ara proje alanları (2026-12-17): FOCUS 1, PODS 1, MEET 3, REFRESH 2 kart; etkinlik alanı ve okuma köşesi yok
        beklenen = {"FOCUS": 1, "PODS": 1, "MEET": 3, "REFRESH": 2}
        if len(kartlar) != sum(beklenen.values()):
            h.append(f"{yol}: {len(kartlar)} kart, beklenen {sum(beklenen.values())}")
        for kat, n in beklenen.items():
            if kartlar.count(kat) != n:
                h.append(f"{yol}: {kat} kategorisinde {kartlar.count(kat)} kart, beklenen {n}")
        if '<dialog' not in html:
            h.append(f"{yol}: ayrıntı dialog'u yok")
    return h


def _hedef(dosya: Path, href: str) -> Path:
    return (dosya.parent / urlsplit(href).path).resolve()


def header_denetle(yol: str, dosya: Path, p: "Sayfa", es: str, es_dil: str) -> list[str]:
    h: list[str] = []
    kendisi = dosya.resolve()
    # aria-current: tam bir tane, hedefi sayfanın kendisi
    aktif = [a for a in p.anchors if a.get("aria-current") == "page"]
    if len(aktif) != 1:
        h.append(f"{yol}: {len(aktif)} adet aria-current=page")
    elif _hedef(dosya, aktif[0].get("href", "")) != kendisi:
        h.append(f"{yol}: aria-current başka sayfayı gösteriyor ({aktif[0].get('href')})")
    # dil bağlantısı: eş sayfaya, hreflang + lang taşır
    dil = [a for a in p.anchors if "site-ust__dil" in (a.get("class") or "").split()]
    if len(dil) != 1:
        h.append(f"{yol}: {len(dil)} adet {es_dil} dil bağlantısı")
    else:
        if _hedef(dosya, dil[0].get("href", "")) != (KOK / es).resolve():
            h.append(f"{yol}: dil bağlantısı {dil[0].get('href')} -> beklenen {es}")
        if dil[0].get("lang") != es_dil or dil[0].get("hreflang") != es_dil:
            h.append(f"{yol}: dil bağlantısında lang/hreflang={es_dil} yok")
    # CTA: rezervasyon sayfasına
    cta = [a for a in p.anchors if "site-ust__cta" in (a.get("class") or "").split()]
    rez = KOK / ("en/reservation.html" if p.lang == "en" else "rezervasyon.html")
    if len(cta) != 1:
        h.append(f"{yol}: {len(cta)} adet header CTA")
    elif _hedef(dosya, cta[0].get("href", "")) != rez.resolve():
        h.append(f"{yol}: CTA {cta[0].get('href')} rezervasyon sayfasına gitmiyor")
    # footer: her sayfaya bir bağlantı (hepsi gerçek sayfalara), telif satırı
    alt = [a for a in p.anchors if "site-alt__link" in (a.get("class") or "").split()]
    hedefler = {(KOK / (t if p.lang == "tr" else e)).resolve() for t, e in (PAGES[i] for i in MENU_SIRASI)}
    if len(alt) != MENU_SAYISI or {_hedef(dosya, a.get("href", "")) for a in alt} != hedefler:
        h.append(f"{yol}: footer'da {MENU_SAYISI} sayfa bağlantısı yok ya da hedefler yanlış")
    telif = "© BASE · Bandırma"
    if telif not in dosya.read_text(encoding="utf-8"):
        h.append(f"{yol}: footer telif satırı yok")
    # header menüsünde her sayfaya bir bağlantı
    menu = [a for a in p.anchors if "site-menu__link" in (a.get("class") or "").split()]
    if len(menu) != MENU_SAYISI:
        h.append(f"{yol}: menüde {len(menu)} bağlantı, beklenen {MENU_SAYISI}")
    yasal = [a for a in p.anchors if "site-alt__yasal" in (a.get("class") or "").split()]
    if len(yasal) != 1 or _hedef(dosya, yasal[0].get("href", "")) != (KOK / PAGES[7][0 if p.lang == "tr" else 1]).resolve():
        h.append(f"{yol}: footer'da KVKK metni bağlantısı yok")
    return h


def _parlaklik(hex_: str) -> float:
    c = [int(hex_[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    c = [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]


def oran(a: str, b: str) -> float:
    x, y = sorted((_parlaklik(a), _parlaklik(b)), reverse=True)
    return (x + 0.05) / (y + 0.05)


def kontrast_tablosu() -> None:
    print("| Metin | Zemin | Oran | Normal metin (4,5) | Büyük metin/UI (3) |")
    print("|---|---|---|---|---|")
    for fg, fh in PALET.items():
        for bg in ("gece", "yuzey"):
            if fg == bg:
                continue
            r = oran(fh, PALET[bg])
            print(f"| {fg} | {bg} | {r:.2f}:1 | {'geçer' if r >= 4.5 else 'kalır'} | {'geçer' if r >= 3 else 'kalır'} |")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    if "--kontrast" in sys.argv:
        kontrast_tablosu()
        sys.exit(0)
    h = denetle()
    for x in h:
        print("HATA", x)
    print(f"{len(h)} hata" if h else f"PASS: {2 * len(PAGES)} sayfa temiz")
    sys.exit(1 if h else 0)
