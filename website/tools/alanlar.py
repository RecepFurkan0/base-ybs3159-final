"""Alan kartlarını js/alanlar-data.js verisinden alanlar.html ve en/spaces.html içine yazar.

Kullanım: py -3 tools/alanlar.py
Veri tek kaynaktır; kartları HTML'de elle düzenleme. Görsel dosyası yoksa yer tutucu kullanılır.
"""
from __future__ import annotations

import html
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from kontrol import KOK  # noqa: E402

BAS, SON = "<!-- alanlar:kartlar:bas -->", "<!-- alanlar:kartlar:son -->"
YER_TUTUCU = "assets/images/yer-tutucu/konsept-4x3.svg"

KATEGORI = {
    "tr": {"FOCUS": "FOCUS", "PODS": "PODS", "MEET": "MEET", "REFRESH": "REFRESH"},
    "en": {"FOCUS": "FOCUS", "PODS": "PODS", "MEET": "MEET", "REFRESH": "REFRESH"},
}
METIN = {
    "tr": {"ac": "Alanı incele", "yer": "için görsel yer tutucusu"},
    "en": {"ac": "View space", "yer": "image placeholder"},
}


def veri_oku() -> list[dict]:
    kaynak = (KOK / "js" / "alanlar-data.js").read_text(encoding="utf-8")
    govde = kaynak.split("=", 1)[1].strip().rstrip(";")
    return json.loads(govde)


def fiyat_oku() -> dict:
    kaynak = (KOK / "js" / "fiyat.js").read_text(encoding="utf-8")
    return json.loads(kaynak.split("window.BASE_FIYAT =", 1)[1].strip().rstrip(";"))


FIYAT = fiyat_oku()
_TL = {ad: f["tl"] for ad, f in FIYAT["alan"].items()}
KART_FIYATI = {
    "g01": {"tr": f"{_TL['kabin']} TL / saat", "en": f"{_TL['kabin']} TL / hour"},
    "g02": {"tr": f"{_TL['masa']} TL / kişi, 6 saatlik dilim", "en": f"{_TL['masa']} TL / person, 6-hour slot"},
    "g04": {"tr": f"{_TL['oda2']} TL / saat", "en": f"{_TL['oda2']} TL / hour"},
    "g05": {"tr": f"{_TL['oda4']} TL / saat", "en": f"{_TL['oda4']} TL / hour"},
    "g06": {"tr": f"8 kişilik {_TL['oda8']} TL, 12 kişilik {_TL['oda12']} TL / saat", "en": f"Room for 8 {_TL['oda8']} TL, room for 12 {_TL['oda12']} TL / hour"},
    "g07": {"tr": f"{min(u['tl'] for u in FIYAT['menu'])} TL'den başlayan fiyatlar", "en": f"From {min(u['tl'] for u in FIYAT['menu'])} TL"},
}
M_BAS, M_SON = "<!-- menu:ogeler:bas -->", "<!-- menu:ogeler:son -->"


def menu(dil: str) -> str:
    return "\n".join(f"            <div><dt>{html.escape(u[dil])}</dt><dd>{u['tl']} TL</dd></div>" for u in FIYAT["menu"])


def kart(a: dict, dil: str) -> str:
    m = METIN[dil]
    pre = "../" if dil == "en" else ""
    e = html.escape
    src, alt = gorsel_ve_alt(a, dil)
    f = KART_FIYATI.get(a["id"])
    fiyat = f'\n                <p class="alan-kart__fiyat">{e(f[dil])}</p>' if f else ""
    return f"""          <li>
            <article class="alan-kart" id="alan-{a['id']}" data-kategori="{a['kategori']}" aria-labelledby="kart-{a['id']}">
              <img src="{pre}{src}" width="1200" height="900" alt="{e(alt)}" loading="lazy" decoding="async">
              <div class="alan-kart__govde">
                <p class="alan-kart__ust"><span class="alan-kart__kategori">{KATEGORI[dil][a['kategori']]}</span></p>
                <h3 id="kart-{a['id']}">{e(a['ad'][dil])}</h3>
                <p>{e(a['kisa'][dil])}</p>{fiyat}
                <button type="button" class="alan-kart__ac" data-id="{a['id']}" hidden>{m['ac']}<span class="gorsel-gizli">: {e(a['ad'][dil])}</span></button>
              </div>
            </article>
          </li>"""


G_BAS, G_SON = "<!-- galeri:ogeler:bas -->", "<!-- galeri:ogeler:son -->"
G_METIN = {"tr": "görselini büyüt", "en": "enlarge image"}


def gorsel_ve_alt(a: dict, dil: str) -> tuple[str, str]:
    m = METIN[dil]
    if (KOK / a["gorsel"]).exists():
        return a["gorsel"], a["alt"][dil]
    alt = f'{a["ad"][dil]}: {m["yer"]}' if dil == "en" else f'{a["ad"][dil]} {m["yer"]}'
    return YER_TUTUCU, alt


# Galeride yalnız mekân fotoğrafları olur, içecek olmaz (Furkan, 2026-12-22); alan kartları da tekrar edilmez (2026-12-17).
# Kaynak: Furkan'ın 22 Aralık Astra görselleri; giriş ve salon ana sayfa hero'sunun görselleridir (Furkan).
GALERI = [
    {"gorsel": "assets/images/dron/dis-genis.webp", "en_boy": (1600, 900),
     "ad": {"tr": "BASE'in girişi", "en": "The BASE entrance"},
     "alt": {"tr": "Akşam ışığında BASE'in cam cephesi; içeride turuncu sandalyeli uzun çalışma masaları, kapının önünde küçük masalar",
             "en": "BASE's glass front in evening light; long work tables with orange chairs inside, small tables by the door"}},
    {"gorsel": "assets/images/dron/ic-genis.webp", "en_boy": (1600, 900),
     "ad": {"tr": "Çalışma salonu", "en": "The main hall"},
     "alt": {"tr": "Yukarıdan BASE'in içi: ortada keçe paravanlı uzun masalar, solda kabinler, sağda kahve barı, arkada cam odalar",
             "en": "BASE from above: long desks with felt screens in the middle, booths on the left, the coffee bar on the right, glass rooms at the back"}},
    {"gorsel": "assets/images/alanlar/g07-refresh-bar.webp", "en_boy": (1200, 900),
     "ad": {"tr": "Kahve barı", "en": "The coffee bar"},
     "alt": {"tr": "Espresso makinesi, pasta vitrini ve BASE logolu duvarıyla kahve barı; tezgâhta kahve hazırlayan barista",
             "en": "Coffee bar with an espresso machine, a pastry case and the BASE logo wall, a barista making coffee at the counter"}},
    {"gorsel": "assets/images/galeri/masa.webp", "en_boy": (1600, 900),
     "ad": {"tr": "Çalışma yeri", "en": "A place to work"},
     "alt": {"tr": "Karamel keçe paravanlı masada yanan siyah lamba, priz, kulaklık ve açık defter",
             "en": "A desk with a caramel felt screen, a lit black lamp, power sockets, headphones and an open notebook"}},
    {"gorsel": "assets/images/galeri/calisma.webp", "en_boy": (1200, 900),
     "ad": {"tr": "Sessiz çalışma", "en": "Quiet work"},
     "alt": {"tr": "Paravanlı uzun masada kulaklığıyla laptopunda çalışan bir kişi, arkada cam odalar",
             "en": "A person with headphones working on a laptop at a long desk with screens, glass rooms behind"}},
    {"gorsel": "assets/images/galeri/gece.webp", "en_boy": (1600, 900),
     "ad": {"tr": "Gece de açık", "en": "Open at night"},
     "alt": {"tr": "Yağmur sonrası gece BASE'in ışıklı cam cephesi, ıslak yolda yansımalar",
             "en": "The glowing glass front of BASE at night after rain, reflected on the wet street"}},
]


def galeri_ogesi(i: int, a: dict, dil: str) -> str:
    pre = "../" if dil == "en" else ""
    e = html.escape
    src, alt = a["gorsel"], a["alt"][dil]
    g, y = a["en_boy"]
    etiket = f'{a["ad"][dil]}: {G_METIN[dil]}' if dil == "en" else f'{a["ad"][dil]} {G_METIN[dil]}'
    return f"""          <li>
            <button type="button" class="galeri__oge" data-index="{i}" data-ad="{e(a['ad'][dil])}" aria-label="{e(etiket)}">
              <img src="{pre}{src}" width="{g}" height="{y}" alt="{e(alt)}" loading="lazy" decoding="async">
              <span class="galeri__ad" aria-hidden="true">{e(a['ad'][dil])}</span>
            </button>
          </li>"""


def blok_yaz(yol: str, bas: str, son: str, govde: str) -> None:
    dosya = KOK / yol
    metin = dosya.read_text(encoding="utf-8")
    blok = bas + "\n" + govde + "\n          " + son
    yeni, n = re.subn(re.escape(bas) + r".*?" + re.escape(son), lambda _: blok, metin, flags=re.S)
    if n != 1:
        raise SystemExit(f"{yol}: {bas} işaretleri bulunamadı")
    dosya.write_text(yeni, encoding="utf-8", newline="\n")


def uygula() -> None:
    veri = veri_oku()
    for yol, dil in (("alanlar.html", "tr"), ("en/spaces.html", "en")):
        blok_yaz(yol, BAS, SON, "\n".join(kart(a, dil) for a in veri))
        blok_yaz(yol, M_BAS, M_SON, menu(dil))
        print(f"{yol}: {len(veri)} kart, {len(FIYAT['menu'])} menü satırı")
    for yol, dil in (("galeri.html", "tr"), ("en/gallery.html", "en")):
        if G_BAS not in (KOK / yol).read_text(encoding="utf-8"):
            continue
        blok_yaz(yol, G_BAS, G_SON, "\n".join(galeri_ogesi(i, a, dil) for i, a in enumerate(GALERI)))
        print(f"{yol}: {len(GALERI)} galeri öğesi")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    uygula()
