// Sitede görünen fiyatlar (TL). CRM kataloğuyla (crm/src/data/katalog.ts) aynı olmalı; backend testi karşılaştırır.
// Rakamlar eğitim amaçlı varsayımdır. Alan kartları ve kahve menüsü buradan üretilir: py -3 tools/alanlar.py
window.BASE_FIYAT = {
  "alan": {
    "kabin": { "hizmet": "SV01", "tl": 60 },
    "masa": { "hizmet": "SV04", "tl": 80 },
    "oda2": { "hizmet": "SV02", "tl": 120 },
    "oda4": { "hizmet": "SV06", "tl": 200 },
    "oda8": { "hizmet": "SV07", "tl": 320 },
    "oda12": { "hizmet": "SV08", "tl": 450 }
  },
  "menu": [
    { "hizmet": "SV10", "tl": 85, "tr": "Filtre kahve", "en": "Filter coffee" },
    { "hizmet": "SV11", "tl": 125, "tr": "Latte", "en": "Latte" },
    { "hizmet": "SV12", "tl": 140, "tr": "Iced latte", "en": "Iced latte" },
    { "hizmet": "SV13", "tl": 40, "tr": "Çay", "en": "Tea" },
    { "hizmet": "SV14", "tl": 185, "tr": "Sandviç", "en": "Sandwich" },
    { "hizmet": "SV15", "tl": 70, "tr": "Kurabiye", "en": "Cookie" }
  ]
};
