"""Fotoğraflı kafe menüsünü üretir: menu.html ve en/menu.html.

Kullanım: py -3 tools/menu.py  (sonra header/footer için py -3 tools/ortak.py)
Fotoğraf: assets/images/menu/<kimlik>.webp (4:3). Dosya yoksa kartta "Fotoğraf hazırlanıyor" yazar;
dosyayı koyup betiği yeniden çalıştırmak yeterli.
Fiyatlar eğitim amaçlı varsayımdır. "hizmet" kodu olan ürünün fiyatı js/fiyat.js'ten (CRM kataloğu) gelir.
Betik ayrıca tools/menu-veri.json yazar: backend testi onu CRM kataloğuyla (crm/src/data/katalog.ts) karşılaştırır.
"""
from __future__ import annotations

import html
import json
import sys

from alanlar import FIYAT
from kontrol import KOK

HIZMET = {u["hizmet"]: u["tl"] for u in FIYAT["menu"]}

# (kimlik, fiyat ya da hizmet kodu, tr ad, tr açıklama, en ad, en açıklama)
MENU = [
    ("kahveler", "Klasik kahveler", "Classic coffees", [
        ("filtre-kahve", "SV10", "Filtre kahve", "Taze öğütülmüş çekirdekten, sade ve uzun içim.", "Filter coffee", "Freshly ground, clean and easy to sip."),
        ("espresso", 80, "Espresso", "Tek shot, yoğun gövde, ince krema.", "Espresso", "A single shot, full body, fine crema."),
        ("americano", 100, "Americano", "Espresso ve sıcak su.", "Americano", "Espresso and hot water."),
        ("latte", "SV11", "Latte", "Espresso, bol sıcak süt, ince köpük.", "Latte", "Espresso, plenty of steamed milk, thin foam."),
        ("cappuccino", 120, "Cappuccino", "Espresso, sıcak süt ve kalın köpük.", "Cappuccino", "Espresso, steamed milk and thick foam."),
        ("flat-white", 125, "Flat white", "Çift shot espresso, kadifemsi süt.", "Flat white", "Double espresso with velvety milk."),
        ("mocha", 145, "Mocha", "Espresso, bitter çikolata, sıcak süt ve krema.", "Mocha", "Espresso, dark chocolate, steamed milk and whipped cream."),
        ("white-mocha", 150, "White mocha", "Espresso, beyaz çikolata, sıcak süt ve krema.", "White mocha", "Espresso, white chocolate, steamed milk and whipped cream."),
        ("sicak-cikolata", 130, "Sıcak çikolata", "Bitter çikolata ve sıcak süt; kahve yok.", "Hot chocolate", "Dark chocolate and steamed milk; no coffee."),
        ("turk-kahvesi", 80, "Türk kahvesi", "Cezvede ağır ağır pişer, bol köpüklü.", "Turkish coffee", "Slowly brewed in a cezve, rich foam."),
        ("cay", "SV13", "Çay", "Demlik çayı, ince belli bardakta.", "Tea", "Brewed Turkish tea in a tulip glass."),
    ]),
    ("soguk", "Soğuk içecekler", "Cold drinks", [
        ("iced-latte", "SV12", "Iced latte", "Soğuk süt, buz ve üstüne espresso.", "Iced latte", "Cold milk, ice and espresso on top."),
        ("iced-americano", 110, "Iced americano", "Espresso, soğuk su ve buz.", "Iced americano", "Espresso, cold water and ice."),
        ("cold-brew", 130, "Cold brew", "Soğuk suda uzun demleme, yumuşak içim.", "Cold brew", "Steeped slowly in cold water, smooth taste."),
        ("limonata", 105, "Ev yapımı limonata", "Taze limon, nane ve buz.", "Homemade lemonade", "Fresh lemon, mint and ice."),
    ]),
    ("atistirmaliklar", "Atıştırmalıklar", "Snacks", [
        ("kuruyemis", 75, "Karışık kuruyemiş", "Badem, fındık, kaju ve kuru üzüm.", "Mixed nuts", "Almonds, hazelnuts, cashews and raisins."),
        ("granola-bar", 65, "Granola bar", "Yulaf, bal ve kuruyemiş.", "Granola bar", "Oats, honey and nuts."),
        ("meyve-kasesi", 110, "Meyve kasesi", "Mevsim meyveleri, günlük doğranır.", "Fruit bowl", "Seasonal fruit, cut daily."),
        ("yogurt-granola", 125, "Yoğurtlu granola", "Süzme yoğurt, granola, bal ve meyve.", "Yogurt and granola", "Strained yogurt, granola, honey and fruit."),
    ]),
    ("tuzlular", "Tuzlular", "Savory", [
        ("sandvic", "SV14", "Sandviç", "Ekşi maya ekmek, peynir, domates ve roka.", "Sandwich", "Sourdough, cheese, tomato and arugula."),
        ("kasarli-tost", 150, "Kaşarlı tost", "Çıtır ekmek, bol erimiş kaşar.", "Cheese toastie", "Crisp bread with plenty of melted kashar."),
        ("pogaca", 60, "Peynirli poğaça", "Yumuşak hamur, beyaz peynir ve maydanoz.", "Cheese pogaca", "Soft pastry with white cheese and parsley."),
        ("kis", 140, "Sebzeli kiş", "Ispanak, mantar ve peynirli dilim.", "Vegetable quiche", "A slice with spinach, mushroom and cheese."),
    ]),
    ("tatlilar", "Tatlılar", "Sweets", [
        ("kurabiye", "SV15", "Kurabiye", "Damla çikolatalı, kenarı çıtır, içi yumuşak.", "Cookie", "Chocolate chip, crisp edges, soft center."),
        ("kruvasan", 100, "Kruvasan", "Kat kat, tereyağlı.", "Croissant", "Flaky and buttery."),
        ("brownie", 110, "Brownie", "Yoğun çikolatalı, içi nemli.", "Brownie", "Rich chocolate, moist inside."),
        ("cheesecake", 170, "San Sebastian cheesecake", "Üstü karamelize, ortası akışkan.", "Basque cheesecake", "Caramelized top, creamy center."),
    ]),
]

# (kimlik, CRM kodu, fiyat, kcal, tr ad, tr not, en ad, en not, alerjenler)
EKSTRALAR = [
    ("krema", "SV40", 25, 80, "Krema", "Çırpılmış krema, içeceğin üstüne.", "Whipped cream", "A swirl on top of your drink.", ["sut"]),
    ("ekstra-shot", "SV41", 35, 5, "Ekstra espresso shot", "Bir shot daha, daha yoğun kahve.", "Extra espresso shot", "One more shot for a stronger cup.", []),
    ("vanilya-surubu", "SV42", 20, 50, "Vanilya şurubu", "Yumuşak ve tatlı aroma.", "Vanilla syrup", "Soft and sweet.", []),
    ("findik-surubu", "SV43", 20, 50, "Fındık şurubu", "Kavrulmuş fındık aroması.", "Hazelnut syrup", "Roasted hazelnut flavor.", ["yemis"]),
    ("karamel-sosu", "SV44", 20, 55, "Karamel sosu", "Sütlü karamel, içine ya da üstüne.", "Caramel sauce", "Milk caramel, stirred in or on top.", ["sut"]),
    ("cikolata-sosu", "SV45", 20, 60, "Çikolata sosu", "Bitter çikolatalı sos.", "Chocolate sauce", "Dark chocolate sauce.", ["sut", "soya"]),
    ("dondurma", "SV46", 40, 110, "Bir top vanilyalı dondurma", "Kahvenin ya da brownie'nin yanına.", "Scoop of vanilla ice cream", "For your coffee or your brownie.", ["sut", "yumurta"]),
    ("bal", "SV47", 15, 45, "Bal", "Çay, yoğurt ya da meyve için.", "Honey", "For tea, yogurt or fruit.", []),
]

# CRM kataloğundaki hizmet kodu (js/fiyat.js'te olmayan ürünler)
KOD = {
    "espresso": "SV19", "americano": "SV20", "cappuccino": "SV21", "flat-white": "SV22", "mocha": "SV23", "white-mocha": "SV24",
    "sicak-cikolata": "SV25", "turk-kahvesi": "SV26", "iced-americano": "SV27", "cold-brew": "SV28", "limonata": "SV29",
    "kuruyemis": "SV30", "granola-bar": "SV31", "meyve-kasesi": "SV32", "yogurt-granola": "SV33",
    "kasarli-tost": "SV34", "pogaca": "SV35", "kis": "SV36", "kruvasan": "SV37", "brownie": "SV38", "cheesecake": "SV39",
}

# Bir porsiyonun yaklaşık enerjisi (kcal). Ölçüm değil, standart tarif ve porsiyona göre tahmindir; sütlüler tam yağlı sütle.
KCAL = {
    "filtre-kahve": 5, "espresso": 5, "americano": 10, "latte": 190, "cappuccino": 130, "flat-white": 140, "mocha": 340, "white-mocha": 390,
    "sicak-cikolata": 320, "turk-kahvesi": 10, "cay": 2, "iced-latte": 130, "iced-americano": 10, "cold-brew": 10, "limonata": 130,
    "kuruyemis": 270, "granola-bar": 210, "meyve-kasesi": 120, "yogurt-granola": 330,
    "sandvic": 420, "kasarli-tost": 460, "pogaca": 310, "kis": 380,
    "kurabiye": 290, "kruvasan": 300, "brownie": 400, "cheesecake": 450,
}

# Alerjenler, menüdeki tariflere göre. Listede olmayan üründe bildirilen alerjen yoktur.
ALERJEN_ADI = {
    "sut": ("Süt", "Milk"), "gluten": ("Gluten", "Gluten"), "yumurta": ("Yumurta", "Egg"),
    "yemis": ("Sert kabuklu yemiş", "Tree nuts"), "soya": ("Soya", "Soy"), "sulfit": ("Sülfit", "Sulfites"),
}
ALERJEN = {
    "latte": ["sut"], "cappuccino": ["sut"], "flat-white": ["sut"], "iced-latte": ["sut"],
    "mocha": ["sut", "soya"], "white-mocha": ["sut", "soya"], "sicak-cikolata": ["sut", "soya"],
    "kuruyemis": ["yemis", "sulfit"], "granola-bar": ["gluten", "yemis"], "yogurt-granola": ["sut", "gluten", "yemis"],
    "sandvic": ["gluten", "sut"], "kasarli-tost": ["gluten", "sut"], "pogaca": ["gluten", "sut", "yumurta"], "kis": ["gluten", "sut", "yumurta"],
    "kurabiye": ["gluten", "sut", "yumurta", "soya"], "kruvasan": ["gluten", "sut", "yumurta"],
    "brownie": ["gluten", "sut", "yumurta", "soya"], "cheesecake": ["sut", "yumurta", "gluten"],
}
SUTLU = {"latte", "cappuccino", "flat-white", "iced-latte", "mocha", "white-mocha", "sicak-cikolata"}  # sütü seçilebilen içecekler

# (tr ad, tr not, en ad, en not, alerjenler)
SUTLER = [
    ("Tam yağlı süt", "Standart seçim, en dolgun köpük.", "Whole milk", "Our standard, with the fullest foam.", ["sut"]),
    ("Yağsız süt", "Daha hafif içim.", "Skimmed milk", "A lighter cup.", ["sut"]),
    ("Laktozsuz süt", "Laktozu ayrıştırılmış inek sütü. Süt alerjisine uygun değildir.", "Lactose-free milk", "Cow's milk with the lactose broken down. Not suitable for milk allergy.", ["sut"]),
    ("Protein süt", "Proteini artırılmış inek sütü.", "Protein milk", "Cow's milk with added protein.", ["sut"]),
    ("Yulaf sütü", "Bitkisel, hafif tatlı.", "Oat milk", "Plant-based, slightly sweet.", ["gluten"]),
    ("Badem sütü", "Bitkisel, hafif yemişli.", "Almond milk", "Plant-based, lightly nutty.", ["yemis"]),
    ("Hindistan cevizi sütü", "Bitkisel, belirgin hindistan cevizi aroması.", "Coconut milk", "Plant-based, with a clear coconut flavor.", []),
]

METIN = {
    "tr": {
        "baslik": "Kafe Menüsü", "aciklama": "BASE kahve barının fotoğraflı menüsü: klasik kahveler, soğuk içecekler, atıştırmalıklar, tuzlular ve tatlılar.",
        "giris": "Kahveni al, yanına bir şey seç, masana dön. Rezervasyon gerekmez; siparişini barda ver.",
        "atla": "İçeriğe geç", "bolumler": "Menü bölümleri", "tumu": "Tümü", "yok": "Fotoğraf hazırlanıyor",
        "not": "5 yıldızın varsa filtre kahve, latte, iced latte ya da çaydan biri bizden.",
        "alerjen": "Alerjen", "alerjen_yok": "bildirilen alerjen yok", "sut_sec": "Sütünü seç",
        "sutler": "Süt seçenekleri", "sutler_giris": "Sütlü içeceklerde sütünü sen seçersin. Siparişte baristaya söylemen yeterli. Mocha ve white mocha'daki krema ile çikolata, seçtiğin sütten bağımsız olarak süt içerir.",
        "ekstralar": "Ekstralar", "ekstralar_giris": "İçeceğine ya da tatlına ekletebilirsin. Fiyatlar bir porsiyon içindir ve ürünün fiyatına eklenir.",
        "kalori": "Kalori değerleri yaklaşıktır; standart tarif ve porsiyona göre hesaplanmıştır. Sütlü içeceklerde tam yağlı süt esas alınır, ekstralar dahil değildir.",
        "uyari_baslik": "Alerjin varsa",
        "uyari": "Alerjen bilgileri ürünlerin tarifine göredir. Bütün ürünler aynı barda hazırlanır; her üründe eser miktarda süt, gluten, yumurta, yemiş, soya ve susam bulunabilir. Alerjin varsa sipariş vermeden önce baristaya söyle.",
    },
    "en": {
        "baslik": "Café Menu", "aciklama": "The BASE coffee bar menu with photos: classic coffees, cold drinks, snacks, savory bites and sweets.",
        "giris": "Grab a coffee, pick something to go with it, head back to your desk. No booking needed; order at the bar.",
        "atla": "Skip to content", "bolumler": "Menu sections", "tumu": "All", "yok": "Photo coming soon",
        "not": "With 5 stars, a filter coffee, latte, iced latte or tea is on us.",
        "alerjen": "Allergens", "alerjen_yok": "none declared", "sut_sec": "Choose your milk",
        "sutler": "Milk options", "sutler_giris": "You choose the milk for any milk-based drink. Just tell the barista when you order. The whipped cream and chocolate in the mocha and white mocha contain milk whichever milk you choose.",
        "ekstralar": "Extras", "ekstralar_giris": "Add them to your drink or dessert. Prices are per portion, on top of the item price.",
        "kalori": "Calorie values are approximate and based on our standard recipes and portions. Milk-based drinks are counted with whole milk, without extras.",
        "uyari_baslik": "If you have an allergy",
        "uyari": "Allergen information follows each recipe. Everything is prepared at the same bar, so any item may contain traces of milk, gluten, egg, nuts, soy and sesame. If you have an allergy, tell the barista before you order.",
    },
}


def alerjen(liste: list[str], dil: str) -> str:
    t = METIN[dil]
    adlar = ", ".join(ALERJEN_ADI[a][0 if dil == "tr" else 1] for a in liste) or t["alerjen_yok"]
    return f'<p class="urun__alerjen">{t["alerjen"]}: {adlar}</p>'


def sutler(dil: str) -> str:
    t, i = METIN[dil], 0 if dil == "tr" else 2
    satirlar = "\n".join(f"""            <li>
              <h3>{html.escape(x[i])}</h3>
              <p class="urun__not">{html.escape(x[i + 1])}</p>
              {alerjen(x[4], dil)}
            </li>""" for x in SUTLER)
    return f"""        <section class="menu-bolum" id="sutler" aria-labelledby="sutler-baslik">
          <h2 id="sutler-baslik">{t['sutler']}</h2>
          <p>{t['sutler_giris']}</p>
          <ul class="sutler" role="list">
{satirlar}
          </ul>
        </section>"""


def ekstralar(dil: str) -> str:
    t, i = METIN[dil], 4 if dil == "tr" else 6
    satirlar = "\n".join(f"""            <li>
              <div class="urun__bas"><h3>{html.escape(x[i])}</h3><p class="urun__fiyat">+{x[2]} TL</p></div>
              <p class="urun__not">{html.escape(x[i + 1])}</p>
              <p class="urun__kcal">{x[3]} kcal</p>
              {alerjen(x[8], dil)}
            </li>""" for x in EKSTRALAR)
    return f"""        <section class="menu-bolum" id="ekstralar" aria-labelledby="ekstralar-baslik">
          <h2 id="ekstralar-baslik">{t['ekstralar']}</h2>
          <p>{t['ekstralar_giris']}</p>
          <ul class="sutler" role="list">
{satirlar}
          </ul>
        </section>"""


def kart(u: tuple, dil: str) -> str:
    kimlik, fiyat, *m = u
    ad, aciklama = (m[0], m[1]) if dil == "tr" else (m[2], m[3])
    tl = HIZMET[fiyat] if isinstance(fiyat, str) else fiyat
    pre = "" if dil == "tr" else "../"
    if (KOK / f"assets/images/menu/{kimlik}.webp").exists():
        foto = f'<img src="{pre}assets/images/menu/{kimlik}.webp" width="800" height="600" alt="{html.escape(ad)}" loading="lazy" decoding="async">'
    else:
        foto = f'<p class="urun__yok">{METIN[dil]["yok"]}</p>'
    sut = f'\n              <p class="urun__sut"><a href="#sutler">{METIN[dil]["sut_sec"]}</a></p>' if kimlik in SUTLU else ""
    return f"""            <li class="urun">
              <div class="urun__foto">{foto}</div>
              <div class="urun__ic">
              <div class="urun__bas"><h3>{html.escape(ad)}</h3><p class="urun__fiyat">{tl} TL</p></div>
              <p class="urun__not">{html.escape(aciklama)}</p>
              <p class="urun__kcal">{KCAL[kimlik]} kcal</p>
              {alerjen(ALERJEN.get(kimlik, []), dil)}{sut}
              </div>
            </li>"""


def sayfa(dil: str) -> str:
    t, pre, i = METIN[dil], "" if dil == "tr" else "../", 0 if dil == "tr" else 1
    yol = "menu.html" if dil == "tr" else "en/menu.html"
    adlar = [("tumu", t["tumu"])] + [(k, b[i]) for k, *b, _ in MENU]
    adlar += [("sutler", t["sutler"]), ("ekstralar", t["ekstralar"])]  # tatlılardan sonra
    cipler = "\n".join(f'            <li><a class="menu-cip" href="#{k}">{ad}</a></li>' for k, ad in adlar)
    bolumler = [f"""        <section class="menu-bolum" id="{k}" aria-labelledby="{k}-baslik">
          <h2 id="{k}-baslik">{b[i]}</h2>
          <ul class="urunler" role="list">
{chr(10).join(kart(u, dil) for u in urunler)}
          </ul>
        </section>""" for k, *b, urunler in MENU]
    bolumler += [sutler(dil), ekstralar(dil)]
    return f"""<!doctype html>
<html lang="{dil}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{t['baslik']} | BASE</title>
  <meta name="description" content="{t['aciklama']}">
  <link rel="alternate" hreflang="tr" href="{pre}menu.html">
  <link rel="alternate" hreflang="en" href="{'en/' if dil == 'tr' else ''}menu.html">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400..800&family=DM+Sans:ital,opsz,wght@0,9..40,400..700;1,9..40,400&display=swap">
  <link rel="stylesheet" href="{pre}css/tokens.css">
  <link rel="stylesheet" href="{pre}css/style.css">
  <script src="{pre}js/main.js" defer></script>
  <script src="{pre}js/menu.js" defer></script>
  <script src="{pre}js/damla.js" defer></script>
  <script src="{pre}js/rez-araclar.js" defer></script>
  <script src="{pre}js/asistan.js" defer></script>
  <meta property="og:title" content="{t['baslik']} | BASE">
  <meta property="og:description" content="{t['aciklama']}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="https://base-coworking-five.vercel.app/{yol}">
  <meta property="og:image" content="https://base-coworking-five.vercel.app/assets/images/paylasim.jpg">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" type="image/png" href="{pre}assets/images/favicon.png">
</head>
<body>
  <a class="atla-baglanti" href="#icerik">{t['atla']}</a>

  <!-- Bu sayfayı tools/menu.py üretir; elle düzenleme. -->
  <header></header>

  <main id="icerik">
    <div class="sayfa-bas">
      <div class="kap">
        <h1>{t['baslik']}</h1>
        <p class="sayfa-bas__giris">{t['giris']}</p>
      </div>
    </div>

    <nav class="menu-serit" aria-label="{t['bolumler']}">
      <div class="kap">
          <ul class="menu-cipler" role="list">
{cipler}
          </ul>
      </div>
    </nav>

    <div class="bolum menu-sayfa" id="tumu">
      <div class="kap">
{chr(10).join(bolumler)}
        <div class="menu-uyari">
          <h2>{t['uyari_baslik']}</h2>
          <p>{t['uyari']}</p>
        </div>
        <p class="menu-not">{t['kalori']}</p>
        <p class="menu-not">{t['not']}</p>
      </div>
    </div>
  </main>

  <footer></footer>
</body>
</html>
"""


def veri() -> list[dict]:
    """CRM kataloğuyla karşılaştırılan özet: kod, ad, bölüm, fiyat, kalori, süt seçimi, alerjen"""
    urunler = [{"kod": u[1] if isinstance(u[1], str) else KOD[u[0]], "ad": u[2], "bolum": b[1], "tl": HIZMET[u[1]] if isinstance(u[1], str) else u[1],
                "kcal": KCAL[u[0]], "sutlu": u[0] in SUTLU, "alerjen": [ALERJEN_ADI[a][0] for a in ALERJEN.get(u[0], [])]} for b in MENU for u in b[-1]]
    return urunler + [{"kod": x[1], "ad": x[4], "bolum": "Ekstralar", "tl": x[2], "kcal": x[3], "sutlu": False, "alerjen": [ALERJEN_ADI[a][0] for a in x[8]]} for x in EKSTRALAR]


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    for dil, yol in (("tr", "menu.html"), ("en", "en/menu.html")):
        (KOK / yol).write_text(sayfa(dil), encoding="utf-8", newline="\n")
    satirlar = ",\n".join("  " + json.dumps(x, ensure_ascii=False) for x in veri())
    (KOK / "tools/menu-veri.json").write_text(f"[\n{satirlar}\n]\n", encoding="utf-8", newline="\n")
    import ortak

    ortak.uygula()
    ortak.footer_uygula()
    eksik = [u[0] for *_, urunler in MENU for u in urunler if not (KOK / f"assets/images/menu/{u[0]}.webp").exists()]
    print(f"menü: {sum(len(b[-1]) for b in MENU)} ürün, fotoğrafı eksik {len(eksik)}: {', '.join(eksik) or '-'}")
