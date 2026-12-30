"""Ortak header ve footer'ı bütün sayfalara yazar. Tek kaynak burası; sayfalarda elle düzenleme yapma.

Kullanım: py -3 tools/ortak.py
Sayfadaki <!-- ortak:header:bas --> ... <!-- ortak:header:son --> arası yeniden üretilir.
İşaretler yoksa ilk <header ...>...</header> bloğu (ve hemen önceki yorumları) değiştirilir.
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from kontrol import KOK, MENU_SIRASI, PAGES  # noqa: E402

MENU = {
    "tr": ["Ana Sayfa", "Hakkımızda", "Alanlar", "Kafe Menüsü", "Topluluk ve Ekipler", "Galeri", "Rezervasyon", "İletişim"],
    "en": ["Home", "About", "Spaces", "Café Menu", "Community &amp; Teams", "Gallery", "Reservations", "Contact"],
}
METIN = {
    "tr": {"menu": "Ana menü", "logo": "BASE ana sayfa", "dil": "English", "cta": "Rezervasyon Yap", "menu_dugme": "Menü"},
    "en": {"menu": "Main menu", "logo": "BASE home page", "dil": "Türkçe", "cta": "Book a Table", "menu_dugme": "Menu"},
}

BAS, SON = "<!-- ortak:header:bas -->", "<!-- ortak:header:son -->"


def _goreli(hedef: str, dil: str) -> str:
    """Kök göreli yolu, bulunulan dilin klasörüne göre çevirir."""
    if dil == "en":
        return hedef[3:] if hedef.startswith("en/") else "../" + hedef
    return hedef


def header(sira: int, dil: str) -> str:
    m = METIN[dil]
    es_dil = "en" if dil == "tr" else "tr"
    sayfa = PAGES[sira][0 if dil == "tr" else 1]
    es = PAGES[sira][1 if dil == "tr" else 0]
    pre = "../" if dil == "en" else ""
    ana = _goreli(PAGES[0][0 if dil == "tr" else 1], dil)
    rezervasyon = _goreli(PAGES[5][0 if dil == "tr" else 1], dil)

    satirlar = []
    for i, ad in zip(MENU_SIRASI, MENU[dil]):
        hedef = _goreli(PAGES[i][0 if dil == "tr" else 1], dil)
        aktif = ' aria-current="page"' if i == sira else ""
        satirlar.append(f'            <li><a class="site-menu__link" href="{hedef}"{aktif}>{ad}</a></li>')
    menu = "\n".join(satirlar)

    return f"""{BAS}
  <header class="site-ust">
    <div class="kap site-ust__ic">
      <a class="site-ust__logo" href="{ana}">
        <img src="{pre}assets/images/base-logo.webp" width="926" height="219" alt="{m['logo']}">
      </a>
      <button class="menu-dugme" id="menu-dugme" type="button" aria-expanded="false" aria-controls="ana-menu" hidden>
        <span class="menu-dugme__simge" aria-hidden="true"></span>
        <span>{m['menu_dugme']}</span>
      </button>
      <div class="site-ust__panel" id="ana-menu">
        <nav class="site-menu" aria-label="{m['menu']}">
          <ul class="site-menu__liste" role="list">
{menu}
          </ul>
        </nav>
        <div class="site-ust__eylem">
          <a class="site-ust__dil" href="{_goreli(es, dil)}" hreflang="{es_dil}" lang="{es_dil}">{m['dil']}</a>
          <a class="site-ust__cta" href="{rezervasyon}">{m['cta']}</a>
        </div>
      </div>
    </div>
  </header>
  {SON}"""


F_BAS, F_SON = "<!-- ortak:footer:bas -->", "<!-- ortak:footer:son -->"
# Telefon ve adres uydurmadır (Furkan, 2026-12-22): 000 ile başlayan numara kimseye ait olamaz. E-posta ve Instagram gerçektir.
# Gerçekleri gelince burada, iletisim.html, en/contact.html, kvkk.html, en/privacy.html ve ai-app/knowledge içinde değişir.
ADRES = "Paşabayır Mah. Karamel Sok. No: 24, 10200 Bandırma/Balıkesir"
EPOSTA = '<a href="mailto:basecoworkingcafe@gmail.com">basecoworkingcafe@gmail.com</a>'
TELEFON = '<a href="tel:+902660001024">0266 000 10 24</a>'
INSTAGRAM = '<a href="https://www.instagram.com/basecoworkingcafe/" target="_blank" rel="noopener">@basecoworkingcafe</a>'

F_METIN = {
    "tr": {
        "tanim": "BASE, Bandırma'da 7/24 açık bir çalışma kafesi. Sessiz çalışma, görüşme kabinleri, ekip odaları ve kahve molası aynı çatı altında.",
        "sayfalar": "Sayfalar",
        "iletisim": "İletişim",
        "satirlar": [("Adres", ADRES), ("E-posta", EPOSTA), ("Telefon", TELEFON)],
        "iletisim_not": "7/24 açık.",
        "sosyal": "Sosyal medya",
        "asistan": "BASE Asistan",
        "rezum": "Rezervasyonum",
        "kvkk": "KVKK aydınlatma metni",
        "telif": "© BASE · Bandırma",
    },
    "en": {
        "tanim": "BASE is a 24/7 work café in Bandırma, Türkiye. Quiet focus, call booths, team rooms and coffee breaks under one roof.",
        "sayfalar": "Pages",
        "iletisim": "Contact",
        "satirlar": [("Address", ADRES), ("Email", EPOSTA), ("Phone", TELEFON)],
        "iletisim_not": "Open 24/7.",
        "sosyal": "Social media",
        "asistan": "BASE Assistant",
        "rezum": "My booking",
        "kvkk": "Privacy notice",
        "telif": "© BASE · Bandırma",
    },
}


def footer(sira: int, dil: str) -> str:
    m = F_METIN[dil]
    pre = "../" if dil == "en" else ""
    ana = _goreli(PAGES[0][0 if dil == "tr" else 1], dil)
    yasal = _goreli(PAGES[7][0 if dil == "tr" else 1], dil)
    yasal_aktif = ' aria-current="page"' if sira == 7 else ""
    asistan = _goreli(PAGES[9][0 if dil == "tr" else 1], dil)
    asistan_aktif = ' aria-current="page"' if sira == 9 else ""
    rezum = _goreli(PAGES[8][0 if dil == "tr" else 1], dil)
    rezum_aktif = ' aria-current="page"' if sira == 8 else ""
    linkler = "\n".join(
        f'            <li><a class="site-alt__link" href="{_goreli(PAGES[i][0 if dil == "tr" else 1], dil)}">{ad}</a></li>'
        for i, ad in zip(MENU_SIRASI, MENU[dil])
    )
    satirlar = "\n".join(
        f'            <div><dt>{k}</dt><dd>{v}</dd></div>' for k, v in m["satirlar"]
    )
    return f"""{F_BAS}
  <footer class="site-alt koyu">
    <div class="kap">
      <div class="site-alt__izgara">
        <div class="site-alt__grup site-alt__marka">
          <a class="site-alt__logo" href="{ana}">
            <img src="{pre}assets/images/base-logo.webp" width="926" height="219" alt="{METIN[dil]['logo']}" loading="lazy">
          </a>
          <p>{m['tanim']}</p>
        </div>
        <nav class="site-alt__grup" aria-labelledby="alt-sayfalar">
          <h2 class="site-alt__baslik" id="alt-sayfalar">{m['sayfalar']}</h2>
          <ul role="list">
{linkler}
          </ul>
        </nav>
        <div class="site-alt__grup">
          <h2 class="site-alt__baslik">{m['iletisim']}</h2>
          <dl class="site-alt__iletisim">
{satirlar}
          </dl>
          <p class="site-alt__not">{m['iletisim_not']}</p>
        </div>
        <div class="site-alt__grup">
          <h2 class="site-alt__baslik">{m['sosyal']}</h2>
          <dl class="site-alt__iletisim">
            <div><dt>Instagram</dt><dd>{INSTAGRAM}</dd></div>
          </dl>
        </div>
      </div>
      <p class="site-alt__telif">{m['telif']} <a class="site-alt__rezum" href="{asistan}"{asistan_aktif}>{m['asistan']}</a> <a class="site-alt__rezum" href="{rezum}"{rezum_aktif}>{m['rezum']}</a> <a class="site-alt__yasal" href="{yasal}"{yasal_aktif}>{m['kvkk']}</a></p>
    </div>
  </footer>
  {F_SON}"""


def footer_uygula() -> None:
    eski = re.compile(r"(?:[ \t]*<!-- Footer:(?:(?!-->).)*-->\s*)?<footer\b.*?</footer>", re.S)
    isaretli = re.compile(re.escape(F_BAS) + r".*?" + re.escape(F_SON), re.S)
    for sira, (tr, en) in enumerate(PAGES):
        for yol, dil in ((tr, "tr"), (en, "en")):
            dosya = KOK / yol
            html = dosya.read_text(encoding="utf-8")
            yeni = footer(sira, dil)
            if F_BAS in html:
                html2 = isaretli.sub(lambda _: yeni, html, count=1)
            else:
                html2, n = eski.subn(lambda _: "  " + yeni.lstrip(), html, count=1)
                if n != 1:
                    raise SystemExit(f"{yol}: footer bulunamadı")
            dosya.write_text(html2, encoding="utf-8", newline="\n")
    print(f"footer: {2 * len(PAGES)} sayfa")


def uygula() -> None:
    eski_blok = re.compile(r"(?:[ \t]*<!-- Header:(?:(?!-->).)*-->\s*)?<header\b.*?</header>", re.S)
    isaretli = re.compile(re.escape(BAS) + r".*?" + re.escape(SON), re.S)
    for sira, (tr, en) in enumerate(PAGES):
        for yol, dil in ((tr, "tr"), (en, "en")):
            dosya = KOK / yol
            html = dosya.read_text(encoding="utf-8")
            yeni = header(sira, dil)
            if BAS in html:
                html2 = isaretli.sub(lambda _: yeni, html, count=1)
            else:
                html2, n = eski_blok.subn(lambda _: "  " + yeni.lstrip(), html, count=1)
                if n != 1:
                    raise SystemExit(f"{yol}: header bulunamadı")
            dosya.write_text(html2, encoding="utf-8", newline="\n")
            print("header:", yol)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    uygula()
    footer_uygula()
