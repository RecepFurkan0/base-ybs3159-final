# BASE web sitesi hazırlık dosyası

Bu dosya, Hafta 9 case study’de istenen altı sayfalı web sitesi için MOLO örneğindeki prompt akışının BASE’e uyarlanmış sürümüdür. Bu hafta hazırlık içindir; promptlar Ders 10’da Claude/Claude Code ile sırayla kullanılmak üzere yazılmıştır.

## BASE’e uyarlanan site kararı

**Tek cümle:** BASE, Bandırma’da öğrenciler, topluluklar, freelancerlar ve proje ekipleri için sessiz çalışma, ekip çalışması ve mola alanlarını bir araya getirmesi planlanan bir çalışma-kafe girişimidir.

**Site amacı:** BASE konseptini açıklamak, planlanan alanları tanıtmak, topluluk/ekip kullanımını anlatmak ve ilgilenen kişiden ön talep almaya yönelik bir arayüz örneği sunmak. BASE henüz işletme olmadığı için site rezervasyon onaylamaz, ücret almaz, çalışma alanı müsaitliği bildirmez.

**Altı sayfa ve dosya adı:**

1. Ana Sayfa — `index.html`
2. Hakkımızda — `hakkimizda.html`
3. Alanlar — `alanlar.html`
4. Topluluk ve Ekipler — `topluluk.html`
5. Galeri — `galeri.html`
6. İletişim ve Ön Talep — `iletisim.html`

**Marka:** BASE. Orijinal logo `assets/images/base-logo.png` konumuna kopyalanır; yeniden çizilmez, esnetilmez, rengi değiştirilmez. Renkler: espresso `#493125`, karamel `#B7784A`, krem `#EAD8BF`, terracotta `#BD7058`; açık yüzey için kırık beyaz. Gövde metni espresso/krem gibi yüksek kontrastlı eşleşmelerle yazılır. Karamel ve terracotta küçük metin renginde ancak kontrast ölçümü en az 4,5:1 sağlarsa kullanılır. Font yönü: başlıkta `DM Serif Display` veya `Playfair Display`, gövdede `DM Sans`; Türkçe karakter desteği doğrulanır.

**Konumlandırma:** Sıcak, üretken, topluluk odaklı ve profesyonel çalışma üssü. Marka sıfatları: samimi, odaklı, yaratıcı, güven veren, kapsayıcı. Görsel yön: **Warm Creative Workspace Editorial**.

**Birincil CTA:** “Alanları Keşfet” → `alanlar.html`  
**İkincil CTA:** “Ön Talep Bırak” → `iletisim.html`  
Form başarı mesajı yalnızca demo durumunu anlatır: “Bu bir ders projesi prototipidir; talebiniz gönderilmedi.”

## MOLO örneğinden çıkarılanlar

- Menü, yemek kartı, fiyat, alerjen bilgisi ve sipariş akışı çıkarıldı. Bunlar BASE’in çalışma alanı girişimi için uygun değil; kafe menüsü de henüz doğrulanmış değil.
- Gerçek masa rezervasyonu ve rezervasyon onayı çıkarıldı. Bunun yerine, veri kaydetmeyen ve talep iletmeyen ön talep formu prototipi kullanılıyor.
- 3 kategori × 3 **hizmet/alan konsept kartı** uyarlandı; dokuz kartın her biri “planlanan konsept” olarak etiketlenecek. Gerçek kapasite, fiyat, saat ve müsaitlik iddia edilmeyecek.
- Galeri ve hero görselleri AI ile üretilen konsept görselleri olarak açıkça etiketlenecek; gerçek BASE mekânı fotoğrafı gibi sunulmayacak.
- Teknik erişilebilirlik, çok sayfalı HTML yapısı, görünür klavye odağı, reduced-motion, Türkçe metin ve doğrulanmamış bilgi uydurmama kısıtları korunuyor.

## Ortak kısıtlar

Bu bloğu her I01–I10 promptunun sonuna ekleyin.

```text
ORTAK KISITLAR
- Önce docs/design-system.md, css/tokens.css ve ilgili HTML sayfasını oku.
- Site altı bağımsız HTML sayfasından oluşan MPA'dır. SPA, React, Vue veya Next.js kullanma.
- Vanilla HTML, CSS ve JavaScript kullan; yeni kütüphane ekleme.
- Yalnızca bu promptun kapsamındaki dosyaları değiştir; diğer sayfaları gereksiz yere değiştirme.
- Renk, font, boşluk ve radius değerlerini tokens.css'ten al.
- Orijinal BASE logosunu kullan; yeniden çizme, esnetme, filtre uygulama veya rengini değiştirme.
- BASE henüz işletme değildir. Doğrulanmamış hizmet, fiyat, kapasite, adres, telefon, çalışma saati, açılış tarihi veya oda müsaitliği uydurma. Gerekli yerde “[bilgi eklenecek]” veya “planlanan konsept” yaz.
- AI ile üretilmiş mekân görsellerini “konsept görsel” olarak işaretle; gerçek işletme fotoğrafı izlenimi verme.
- Sahte rezervasyon, ödeme veya form gönderimi yapma. Demo formu hiçbir kişisel veriyi kaydetmez veya sunucuya göndermez.
- Semantik HTML, doğru başlık sırası, anlamlı alt metin, görünür focus, klavye kullanımı, aria durumları ve prefers-reduced-motion desteği sağla.
- Mobilde yatay taşma olmasın; görsellerin width/height değerleri ve lazy loading ayarları olsun.
- Önce kısa bir uygulama planı sun; sonra uygula. Bitişte değişen dosyaları, doğrulanan kabul kriterlerini ve test edilemeyenleri ayrı yaz.
- Skill yönergeleri yalnızca Claude ortamında zaten yüklüyse kullan; hiçbir skill veya paket kurma. Bu prompttaki marka/erişilebilirlik kısıtları skill önerilerinden üstündür.
```

## I01 · Marka tasarım sistemi ve altı sayfa iskeleti

```text
C — CONTEXT
BASE, Bandırma’da öğrenciler ve ekipler için uygun çalışma ortamı sunması planlanan bir coworking-kafe konseptidir. Orijinal logo assets/images/base-logo.png dosyasındadır. Site konsepti anlatacak; işletmenin açıldığı izlenimini vermeyecektir.

O — OBJECTIVE
1. Klasörü incele ve tek cümlelik marka tanımını docs/brand-brief.md dosyasına yaz.
2. 5 renk rolünü, font çiftini, kontrast kurallarını, 8px tabanlı boşlukları, grid'i (en fazla 1200px), radius, gölge ve responsive eşikleri tanımla.
3. design-dna.json, docs/design-system.md, css/tokens.css, css/style.css ve js/main.js oluştur.
4. index.html, hakkimizda.html, alanlar.html, topluluk.html, galeri.html, iletisim.html iskeletlerini kur; her birinde lang="tr", ayrı title/description, tek h1 ve main olsun.
5. Bütün sayfalarda ortak header/footer yerleşimini ve sayfa hedeflerini belirle.

S — STYLE
Warm Creative Workspace Editorial. Espresso ve krem ana metin/zemin eşleşmesi olsun; karamel ve terracotta vurgu rengi olarak kullanılsın. Başlık DM Serif Display veya Playfair Display; gövde DM Sans. Mor/neon gradient, aşırı glassmorphism ve rastgele animasyon kullanma.

T — TONE
Samimi, güven veren, yaratıcı ve profesyonel; abartılı pazarlama dili yok.

A — AUDIENCE
Bandırma’da ders/proje çalışacak öğrenciler, öğrenci toplulukları, freelancerlar ve ekipler; mobil, klavye ve ekran okuyucu kullanıcıları.

R — RESPONSE
Önce tasarım gerekçesi, sonra dosyalar, altı sayfalık site haritası ve kabul kontrolü. Logo kaynağını değiştirme.

SKILL KULLANIMI (varsa)
Design DNA: token ve görsel dili tanımla. Taste Skill: jenerik coworking şablonlarından kaçın. UI UX Pro Max: yalnızca kontrast ve kullanılabilirlik denetimi için danışman olarak kullan; markanın renklerini değiştirme.

ÖZEL KISITLAR
Henüz sayfa içeriklerini, hizmet kartlarını veya görsel yerleşimlerini tasarlama.

[ORTAK KISITLAR]

KABUL KRİTERLERİ
- Altı ayrı HTML dosyası mevcut.
- Tüm sayfalar aynı tokens.css/style.css'i kullanıyor.
- Logo orijinal dosyadan geliyor.
- Metin/zemin kontrastı normal metinde en az 4,5:1 olarak ölçülmüş.
- Doğrulanmamış işletme bilgisi eklenmemiş.
```

## I02 · Header, navigasyon ve orijinal logo

```text
C — CONTEXT
BASE'in altı sayfalı tasarım iskeleti ve design-system.md hazır. Orijinal logo assets/images/base-logo.png yolunda.

O — OBJECTIVE
Her sayfada aynı header'ı kur: solda logo ve Ana Sayfa bağlantısı; yanında Ana Sayfa, Hakkımızda, Alanlar, Topluluk ve Ekipler, Galeri, İletişim bağlantıları; sağda “Ön Talep Bırak” CTA'sı ile iletisim.html. Aktif sayfa bağlantısına aria-current="page" ekle. Header sticky olabilir; içerik başlıklarını örtmesin.

S — STYLE
Krem zemin, espresso yazı, ince border; CTA espresso zemin/krem yazı. Kontrastı ölç. Gösterişli ikon ve ağır gölge yok.

T — TONE
Sade, sıcak, erişilebilir.

A — AUDIENCE
İlk kez BASE konseptini gören, alanları inceleyip ön talep sayfasına geçmek isteyen ziyaretçi.

R — RESPONSE
Uygulama planı, ortak header HTML/CSS, altı sayfaya uygulama, aria-current kontrolü ve dosya raporu.

SKILL KULLANIMI (varsa)
Frontend Design: oran, boşluk ve hiyerarşiyi tasarla. Design DNA: token dışı yeni renk/font üretme.

ÖZEL KISITLAR
Mobil açılır menüyü I03'te yap. href="#" kullanma. Logo görselini yeniden üretme, filtreleme veya esnetme.

[ORTAK KISITLAR]

KABUL KRİTERLERİ
- Altı sayfada header aynı ve bağlantı hedefleri gerçek HTML dosyaları.
- Aktif sayfada yalnızca bir aria-current="page" var.
- CTA yalnızca iletişim/ön talep sayfasına gider; rezervasyon onayı vaat etmez.
```

## I03 · Responsive navigasyon ve mobil menü

```text
C — CONTEXT
BASE'in masaüstü header'ı hazır. Mevcut tasarımı koruyarak mobil menü ekle.

O — OBJECTIVE
980px ve altında logo ile erişilebilir aç/kapa düğmesi göster. Düğmede aria-controls ve aria-expanded doğru çalışsın. Menü bağlantıları dikey olsun; Escape kapatsın ve odağı düğmeye döndürsün; menü dışına tıklama kapatsın; geniş ekran moduna dönüşte durum sıfırlansın.

S — STYLE
Krem tam genişlik panel; dokunma hedefleri en az 48px; 200ms'den kısa geçiş; reduced-motion'da animasyon yok.

T — TONE
Tutarlı ve sakin.

A — AUDIENCE
Telefon kullananlar, klavyeyle gezenler ve ekran okuyucu kullanıcıları.

R — RESPONSE
HTML, CSS, Vanilla JS, klavye/ARIA test senaryoları ve kabul raporu.

SKILL KULLANIMI (varsa)
Frontend Design yalnızca header ölçülerini koruyarak uygula; yeni görsel dil üretme.

ÖZEL KISITLAR
Yeni ikon paketi veya framework ekleme.

[ORTAK KISITLAR]

KABUL KRİTERLERİ
- 980px altı ve üstünde görünürlük doğru.
- aria-expanded gerçek görünürlükle eşleşiyor.
- Escape ve dış tıklama kapatıyor; odak tetikleyiciye dönüyor.
```

## H01–H02 · Hero görseli üretimi

**H01 masaüstü (16:9):**

```text
Create a premium photorealistic architectural concept image for BASE, a planned coworking café in Bandırma, Türkiye. This is a design concept, not a photograph of an existing business. Show a calm, warm workspace with a quiet individual study area, a communal project table and a subtle coffee counter in one coherent interior. Warm walnut, cream surfaces, espresso-brown details and restrained terracotta accents, consistent with the uploaded official BASE logo palette. Late-afternoon natural light, welcoming but professional, realistic furniture proportions. Wide 16:9 landscape, eye-level 28mm architectural photography. Keep the main visual subject on the RIGHT half; leave the LEFT half darker, simple and uncluttered for website text. No people identifiable as real persons, no generated signage, no text, no invented logos, no fake prices, no impossible architecture. Label on the website as a concept visual.
```

**H02 mobil (4:5):**

```text
Create a 4:5 portrait crop concept image matching the BASE desktop hero visual exactly: same planned warm coworking café, materials, walnut, cream, espresso and restrained terracotta palette, late-afternoon light and furniture language. Compose vertically with a clear upper area suitable for overlay text and the study/project-work scene in the lower half. Photorealistic architectural concept, not a real operating location. No text, people identifiable as real, invented logo or signage. This must visually match the desktop image as the same BASE concept environment.
```

**Kabul:** Masaüstü görseli 16:9, mobil 4:5; dosya boyutu optimize edilecek; `<picture>` ile uygun kaynak seçilecek; her ikisi de konsept görsel notuyla sunulacak.

## V01 · Hero videosu (isteğe bağlı)

```text
Create a seamless 8–12 second silent looping architectural concept video for the planned BASE coworking café in Bandırma. Show a gentle, slow camera move through a warm walnut-and-cream study environment: a quiet study booth, a shared project table and a subtle coffee counter, with restrained terracotta accents and soft late-afternoon light. Keep left-side negative space in the opening/closing composition for website copy. No readable text, no logo generation, no identifiable real people, no sudden cuts, no camera shake, no fake booking or operating activity. The final frame must visually connect to the first frame. 16:9, muted warm grade. This is a concept visualization, not documentary footage.
```

Sitede video otomatik başlarsa sessiz olmalı, durdurma kontrolü sunmalı, reduced-motion/Save-Data tercihlerinde statik görsel göstermeli; performans nedeniyle video zorunlu değildir.

## I04 · Hero metni ve ana CTA'lar

```text
C — CONTEXT
BASE ana sayfasında hero alanını hazırlıyoruz. Girişim planlanıyor; henüz açık bir işletme değil.

O — OBJECTIVE
Bir eyebrow, kısa h1, tek cümle açıklama ve iki CTA yaz. Ziyaretçi ilk ekranda BASE'in ne tür bir konsept olduğunu anlasın. Birincil CTA “Alanları Keşfet” → alanlar.html; ikincil CTA “Ön Talep Bırak” → iletisim.html.

S — STYLE
Editoryal, sade, sıcak. H1 3–8 kelime; açıklama tek cümle. Görselin sol boş alanında okunurluk yüksek olsun.

T — TONE
Somut ve güven veren; “Bandırma'nın en iyisi”, “kesin sessizlik”, “garantili yer” gibi kanıtsız iddialar yok.

A — AUDIENCE
Öğrenci, topluluk üyesi, freelancer ve ekip.

R — RESPONSE
3 hero metin alternatifi, önerilen seçenek ve HTML içerik alanı. “Planlanan konsept” niteliğini dürüstçe ifade et.

SKILL KULLANIMI (varsa)
Taste Skill ile hiyerarşiyi değerlendir; marka tonunu değiştirme.

ÖZEL KISITLAR
Açılış tarihi, gerçek hizmet/saat/fiyat/kapasite veya doluluk uydurma.

[ORTAK KISITLAR]

KABUL KRİTERLERİ
- Hero “neresi, ne sunmayı planlıyor, ziyaretçi ne yapabilir?” sorularını cevaplıyor.
- CTA hedefleri gerçek.
- Mobil görselde metin görselin üzerine taşmadan okunuyor.
```

## I05 · Hakkımızda ve kuruluş gerekçesi

```text
C — CONTEXT
Hakkımızda sayfasında BASE'in doğuşunu ve yaklaşımını anlatıyoruz. Çıkış noktası, sunum/proje çalışırken odaklanmaya ve ekipçe konuşmaya uygun yer bulma zorluğudur; bu ekip deneyimidir, ölçülmüş tüm pazar talebi değildir.

O — OBJECTIVE
Etiket, h2, iki kısa paragraf ve Alanlar/İletişim'e giden CTA yaz. BASE'in sessiz çalışma, ekip üretimi ve mola alanlarını tek konseptte buluşturma niyetini anlat; henüz gerçekleşmemiş özellikleri planlanan konsept olarak ayır.

S — STYLE
İki sütunlu, editoryal; bir konsept görsel ve kısa metin. Paragraflar 2–4 cümle.

T — TONE
İçten, ölçülü, gerçekçi.

A — AUDIENCE
“Bu fikir neden var ve benim ihtiyacıma nasıl karşılık vermeyi amaçlıyor?” diye merak eden ziyaretçi.

R — RESPONSE
HTML bölümü, metin, görsel alt metni ve kabul raporu.

SKILL KULLANIMI (varsa)
Frontend Design ile asimetrik boşlukları; Scrollcraft yalnızca mevcutsa ve performansı bozmayacak basit geçiş için kullan.

ÖZEL KISITLAR
Sahte kurucu biyografisi, kuruluş yılı, müşteri yorumu, ödül veya mevcut işletme hikâyesi yazma.

[ORTAK KISITLAR]

KABUL KRİTERLERİ
- Ekip deneyimi ile doğrulanmış dış pazar kanıtı birbirine karışmıyor.
- Hakkımızda görselinin konsept olduğu belirtiliyor.
```

## G01–G09 · Alan ve hizmet konsept görselleri

İlk görseli üretin; diğer sekizinde onu stil referansı olarak kullanın. Aynı kamera/ışık/malzeme dili korunmalı. **Bunlar ürün fotoğrafı değil, planlanan mekân/deneyim konsept görselleridir.** Dosyalar `assets/images/alanlar/` içine WebP olarak kaydedilecek.

**Ortak STYLE LOCK:**

```text
Consistent BASE planned coworking café concept photography. Use the supplied BASE logo only as external color reference; do not render text or logo into the image. Warm walnut, cream, espresso and restrained terracotta; calm late-afternoon natural light from the left, realistic scale, editorial architectural photography, 4:3 landscape. Same visual grade, lens, materials and furniture language across the full set. No invented signage or words, no fake prices, no identifiable real people, no busy café crowd, no impossible architecture. These are concept visuals, not photographs of an open venue.
```

| Kod | Sayfa kartı | Görsel konu satırı |
|---|---|---|
| G01 | FOCUS · Sessiz bireysel çalışma | Quiet individual study booth with walnut desk, acoustic divider, task light and one chair; no person, no readable sign. |
| G02 | FOCUS · Odak masası | A small set of single study desks with clear personal space, outlets and warm indirect light. |
| G03 | FOCUS · Çalışma köşesi | A calm reading/study corner with shelving and acoustic materials; not a library claim. |
| G04 | MEET · İkili ekip masası | Two people seats around a compact collaboration table; neutral laptops closed or blank, no text. |
| G05 | MEET · Proje odası | Glass-enclosed small project room, walnut table, four chairs, blank screen. |
| G06 | MEET · Sunum hazırlık alanı | Team table facing a blank presentation display; no projected words or logos. |
| G07 | REFRESH · Kahve barı konsepti | Planned coffee counter with espresso machine, pastry case and warm materials; no readable menu or prices. |
| G08 | REFRESH · Ortak mola alanı | Comfortable shared break table, plants and daylight; calm, not crowded. |
| G09 | TOPLULUK · Atölye düzeni | Flexible event/workshop seating with blank wall/board and simple movable chairs; no crowd or brand signage. |

Her görsel için dosya adını `g01-focus-kabin.webp` biçiminde kullanın. Her dosyanın alt metni kartın gerçek içeriğini betimlesin ve görselin konsept olduğu çevresindeki açıklamada ayrıca belirtilecek.

## I06 · Alanlar ve hizmet konsept kartları

```text
C — CONTEXT
alanlar.html sayfasında üç kategori ve dokuz planlanan konsept kartı göstereceğiz: FOCUS (sessiz bireysel çalışma), MEET (ekip/proje çalışması), REFRESH/TOPLULUK (mola ve etkinlik). G01–G09 görselleri assets/images/alanlar/ altındadır.

O — OBJECTIVE
1. Veriyi js/alanlar-data.js içinde tut: id, kategori, ad, kısa tanım, konsept açıklaması, görsel yolu, alt metin, durum etiketi.
2. Filtre düğmeleri “Tümü, FOCUS, MEET, TOPLULUK” aria-pressed ile çalışsın.
3. Kartta görsel, ad, kısa tanım ve “Konsepti incele” düğmesi olsun.
4. İsteğe bağlı yerel <dialog> ayrıntı paneli; içerik alanı, planlanan konsept notu ve iletişim sayfası linki göstersin.

S — STYLE
Masaüstü üç, tablet iki, mobil tek sütun. Kart hiyerarşisi tutarlı; görsel 4:3.

T — TONE
Bilgilendirici, iddiasız.

A — AUDIENCE
Sessiz çalışma mı ekip çalışması mı aradığını anlamaya çalışan ziyaretçi.

R — RESPONSE
JSON benzeri veri dizisi, JS render/filtre, HTML, CSS ve test senaryoları.

SKILL KULLANIMI (varsa)
Frontend Design: kartları tasarım sistemiyle uyumlu kur. Modern Web Guidance: dialog kullanılıyorsa güncel klavye/odak davranışını doğrula.

ÖZEL KISITLAR
MOLO menüsü, yemek/fiyat/alerjen alanları veya ürün satın alma ekleme. Gerçek kapasite, fiyat, saat, rezervasyon ve müsaitlik ekleme. Bütün kartlarda “Planlanan konsept” etiketi görünür olsun.

[ORTAK KISITLAR]

KABUL KRİTERLERİ
- 9 konsept kartı doğru kategori filtresinde görünüyor.
- Filtre klavye ile çalışıyor; dialog varsa Escape ve odak dönüşü doğru.
- Hiçbir kart aktif işletme hizmeti gibi sunulmuyor.
```

## I07 · Galeri ve büyük görsel görüntüleme

```text
C — CONTEXT
galeri.html yalnızca BASE'in planlanan mekân ve deneyim konsept görsellerini gösterecek.

O — OBJECTIVE
En az altı 4:3 görsellik grid'i kur. Her görseli gerçek <button> içinden açılan <dialog> ile büyüt; sayaç, önceki/sonraki düğmesi, klavye okları, Escape, kapatma ve odağı tetikleyiciye döndürme ekle. Sayfa üstünde belirgin “Görseller konsept amaçlıdır” notu yer alsın.

S — STYLE
Masaüstü üç, tablet iki, mobil tek sütun; sade ve erişilebilir. Otomatik dönen carousel yok.

T — TONE
Görsel ve dürüst.

A — AUDIENCE
Konsept mekânı inceleyen mobil/masaüstü ziyaretçi.

R — RESPONSE
HTML, js/galeri.js, CSS ve klavye testi raporu.

SKILL KULLANIMI (varsa)
Frontend Design, Modern Web Guidance; Scrollcraft yalnızca basit ve reduced-motion uyumlu görünme efekti için.

ÖZEL KISITLAR
Stok fotoğraf linki uydurma veya gerçek yer fotoğrafı gibi sunma. Harici lightbox kütüphanesi yok.

[ORTAK KISITLAR]

KABUL KRİTERLERİ
- En az 6 görsel lazy-load ve boyut bilgisiyle yükleniyor.
- Dialog klavye ile gezilebiliyor, kapandığında odak geri dönüyor.
- Konsept görsel bildirimi görünür ve okunur.
```

## I08 · İletişim ve ön talep formu

```text
C — CONTEXT
iletisim.html BASE konseptine ilgi bildiren kullanıcının hangi çalışma biçimiyle ilgilendiğini seçebileceği bir ders projesi prototipidir. Backend yoktur.

O — OBJECTIVE
Alanlar: ad (isteğe bağlı), e-posta veya telefon (isteğe bağlı iletişim kanalı), ilgi alanı (FOCUS/MEET/TOPLULUK), ekip büyüklüğü için aralık seçimi, kısa not (isteğe bağlı). Yalnızca gerekli minimum bilgiyi iste; formu hiçbir yere gönderme/kaydetme. Gönderimde açık mesaj göster: “Bu bir ders projesi prototipidir; bilgileriniz gönderilmedi ve kaydedilmedi.”

S — STYLE
48px alan yüksekliği, görünür label, espresso odak halkası, masaüstünde iki sütun/mobilde tek sütun.

T — TONE
Kısa ve dürüst.

A — AUDIENCE
Konseptin alanları, topluluk etkinlikleri veya olası açılış hakkında bilgi almak isteyen kişi.

R — RESPONSE
iletisim.html formu, js/validation.js, erişilebilir hata mesajları ve boş/geçersiz girdi testleri.

SKILL KULLANIMI (varsa)
UI UX Pro Max yalnızca görünür etiket, hata, dokunma hedefi ve klavye erişimi kontrolünde danışman olsun.

ÖZEL KISITLAR
Gerçek rezervasyon/başvuru/onay mesajı yok. Kişisel veriyi localStorage'a, dosyaya veya sunucuya kaydetme. Form alanları gönderilmeden temizlenebilir.

[ORTAK KISITLAR]

KABUL KRİTERLERİ
- Boş/geçersiz alanlar açıkça anlatılıyor.
- aria-live ile mesaj duyuruluyor.
- Submit sonrası hiçbir veri saklanmıyor veya gönderilmiyor.
```

## I09 · Footer ve bilgi yer tutucuları

```text
C — CONTEXT
Altı sayfada ortak BASE footer'ı geliştir.

O — OBJECTIVE
Dört grup: 1) Orijinal logo + BASE'in tek cümlelik tanımı. 2) Altı sayfa bağlantısı. 3) İletişim için açıkça “[bilgi eklenecek]” yer tutucuları. 4) Marka sosyal hesapları bilinmiyorsa bağlantı değil, “Sosyal medya hesapları eklenecek” metni. En altta “© BASE · Ders projesi · Konsept çalışması” yaz.

S — STYLE
Espresso zemin, krem yazı, yeterli kontrast; masaüstü dört, tablet iki, mobil bir sütun.

T — TONE
Sıcak, profesyonel, açık.

A — AUDIENCE
Sayfa sonunda iletişim veya konsept durumu arayan ziyaretçi.

R — RESPONSE
Footer HTML/CSS, altı sayfaya uygulama ve link kontrolü.

SKILL KULLANIMI (varsa)
Design DNA ile renk/token uyumunu kontrol et.

ÖZEL KISITLAR
Gerçek adres, telefon, e-posta, saat, sosyal hesap veya işletme statüsü uydurma.

[ORTAK KISITLAR]

KABUL KRİTERLERİ
- Altı sayfada footer aynı.
- Linkler gerçek sayfalara gider.
- Yer tutucular gerçek iletişim bilgisi gibi görünmez.
```

## I10 · Kalite, içerik doğruluğu ve erişilebilirlik denetimi

```text
C — CONTEXT
BASE'in altı sayfası, header/mobil menü, hero, hakkımızda, alan konsept kartları, galeri, ön talep formu ve footer tamamlandı. Bu aşamada siteyi yeniden tasarlama; kalite denetimi yap.

O — OBJECTIVE
Şunları denetle: 1) link hedefleri ve tek aria-current 2) header/footer tutarlılığı 3) mobil menü klavye/aria 4) hero desktop/mobile picture seçimi 5) video varsa durdurma ve reduced-motion 6) 9 alan filtresi ve dialog 7) galeri klavye gezinmesi 8) formun hiçbir veri göndermemesi/kaydetmemesi 9) 320px taşma 10) focus görünürlüğü 11) alt metinler 12) HTML title/h1/lang 13) konsol hataları 14) kontrast 15) konsept görsel ve “henüz işletme değil” açıklamalarının görünürlüğü 16) uydurulmuş fiyat, saat, adres, kapasite veya rezervasyon iddiası bulunup bulunmadığı.

S — STYLE
Mevcut tasarım sistemi korunur; yalnızca kanıtlanan hataya en küçük düzeltme yapılır.

T — TONE
Teknik, açık, belirsiz olanı belirsiz diye bildir.

A — AUDIENCE
Öğrenci geliştirici ve öğretim elemanı.

R — RESPONSE
Her madde için beklenen davranış, gerçek gözlem, test yöntemi, sonuç, düzeltme ve yeniden test. Tarayıcı testi yapmadıysan test edildi deme. Doğrulanamayanları ayrı listele.

SKILL KULLANIMI (varsa)
Taste Skill/Design DNA görsel tutarlılık için; Modern Web Guidance ve UI UX Pro Max teknik/UX kontrolü için. Kurulu değillerse onları kurma; mevcut kontrollerle denetle.

ÖZEL KISITLAR
Yeni tasarım sistemi veya kütüphane ekleme; çalışan davranışı bozma.

[ORTAK KISITLAR]

KABUL KRİTERLERİ
- Kritik bulgular düzeltilmiş veya engel olarak raporlanmış.
- Doğrulanmayan koşullar açıkça belirtilmiş.
- Değişen dosyalar ve test sonuçları listelenmiş.
```

## Ders 10 öncesi klasör kontrolü

```text
website/
  index.html
  hakkimizda.html
  alanlar.html
  topluluk.html
  galeri.html
  iletisim.html
  css/tokens.css
  css/style.css
  js/main.js
  js/alanlar-data.js
  js/alanlar.js
  js/galeri.js
  js/validation.js
  docs/brand-brief.md
  docs/design-system.md
  docs/design-dna.json
  assets/images/base-logo.png
  assets/images/hero-desktop.webp
  assets/images/hero-mobile.webp
  assets/images/about-konsept.webp
  assets/images/alanlar/g01-...g09-....webp
  assets/images/galeri/galeri-01-...webp
  assets/video/hero-loop.mp4   (isteğe bağlı)
  istemler.md                  (bu prompt dosyasının kopyası)
```

### Teslim öncesi doğrulama

- Logo orijinal dosya; yeniden çizim yok.
- Altı sayfa ve linkleri hazır.
- Palet/font/token ve 4.5:1 metin kontrastı belgeli.
- Hero için desktop 16:9 ve mobile 4:5; dokuz alan görseli tek stilde; galeri için en az altı görsel; hakkımızda görseli hazır.
- Görseller konsept olarak etiketli; sahte hizmet bilgisi, rezervasyon onayı veya kullanıcı verisi kaydı yok.
- Bu dosyada I01–I10 ile H01/H02, V01 ve G01–G09 istemleri var.
- PDF'deki altı Claude skill'ini yalnızca kendi Claude ortamınızda kuracaksanız, kurmadan önce her SKILL.md dosyasını okuyun ve öğretim elemanının yönergesini izleyin. Bu prompt dosyası skill kurulumunu veya denenmiş olduğunu iddia etmez.

---

## Sonuç notları (I01–I10, H, V, G)

22.12.2026'da sitenin bugünkü hâline bakılarak yazıldı.

| İstem | Sonuç notu |
|---|---|
| I01 | Altı sayfa ve token dosyaları kuruldu; bugün Türkçe ve İngilizce 10'ar sayfa aynı `css/tokens.css` dosyasını kullanıyor. Yazı tipi ve renkler I11'de değişti (Bricolage Grotesque, koyu kahve tema). |
| I02 | Ortak header çalışıyor. Artık elle kopyalanmıyor, `tools/ortak.py` her sayfaya yazıyor. "Ön Talep Bırak" düğmesinin yerini rezervasyon aldı. |
| I03 | Mobil menü klavyeyle açılıp kapanıyor; 320 px'te yatay taşma yok. |
| H01–H02 | Sabit hero görseli yerine I11'deki dron karelerinin masaüstü ve mobil sürümleri kullanıldı. |
| V01 | Video dosyası yerine kaydırmaya bağlı kare dizisi seçildi; hareket azaltma açıkken oynamaz. |
| I04 | Hero'da tek h1 ve iki düğme var: "Yerini ayırt" ve "Alanları gör". Düğmeler ilk ekrana 22.12.2026'da eklendi. |
| I05 | Hakkımızda yayında. Ölçülmemiş istatistik yok. |
| G01–G09 | Alan adları 17.12'de FOCUS, PODS, MEET ve REFRESH oldu; görseller buna göre yenilendi (ayrıntı: Bölüm 3). |
| I06 | Kartlar `js/alanlar-data.js` dosyasından üretiliyor, ayrıntı penceresi çalışıyor. |
| I07 | Galeri görselleri tıklanınca büyüyor; Esc ve ok tuşları çalışıyor. |
| I08 | Demo form gerçek kayda dönüştü (İstem 17 ve 18). "Form veri göndermez" kısıtı artık geçerli değil. |
| I09 | Footer ortak. Yer tutucular 22.12'de uydurma iletişim bilgileriyle değişti (İstem 30). |
| I10 | `tools/kontrol.py` 20 sayfayı denetliyor: PASS. |

## I11 · Sinematik site: dron ve kahve sahneleri, koyu tema, İngilizce sayfalar

Bu kayıt ve I12, iş bittikten sonra 22.12.2026'da karar belgelerine ve koda bakılarak yazıldı. Karar belgesi: `docs/tasarim-karari-v2.md`.

**Parça:** Web sitesi · **Araç:** Claude Code; görseller ve videolar Gemini, Google Flow ve Kling · **Tarih:** 01–15.12.2026

**C — Context:** İlk site düzgündü ama sıradan bir kafe sitesi gibi duruyordu. BASE artık açık, 7/24 çalışan bir yer gibi anlatılacak.

**O — Objective:** Ziyaretçi ana sayfayı kaydırdıkça sokaktan içeri, sonra bir masaya ulaşsın; ardından kahvenin hazırlanışını görsün.

**S — Style:** Koyu espresso zemin, krem yazı, karamel vurgu. Bricolage Grotesque başlık, DM Sans gövde. Kütüphane yok: kare dizisi canvas'a çizilir.

**T — Tone:** Sıcak, kısa, davetkâr.

**A — Audience:** Telefondan giren öğrenciler ve çalışanlar; İngilizce okuyan ziyaretçiler.

**R — Response:** `js/sahne.js`, `js/film.js`, `js/dron.js`, `js/kahve.js`; `en/` altında İngilizce sayfalar; ortak parçaları yazan `tools/ortak.py` ve `tools/alanlar.py`.

**Kabul kriterleri:** Hareket azaltma açıkken bütün metin ve görseller sırayla okunur. JavaScript kapalıyken ilk sahne ve metin görünür. 320 px'te yatay taşma yok. Normal metinde kontrast en az 4,5:1.

**Sonuç notu:** Dron ve kahve sahneleri çalışıyor. Yerleşim kat planına uymadığı için kareler birkaç tur yeniden üretildi (Bölüm 3).

## I12 · Kroki üzerinden yer seçimi ve Rezervasyonum sayfası

**Parça:** Web sitesi + sunucu · **Araç:** Claude Code · **Tarih:** 15–21.12.2026

**C — Context:** Form çalışıyordu, ama ziyaretçi seçtiği alanın nerede olduğunu görmüyor, rezervasyonunu sonradan bulamıyordu.

**O — Objective:** Alanı kroki üzerinden seçtir; koduyla gelen kişiye rezervasyonunu, yıldızlarını ve iptal yolunu göster.

**S — Style:** CRM'deki krokinin aynısı, sitenin koyu renkleriyle. Dar ekranda kroki yerine kartlar.

**T — Tone:** Kısa; durum adı ne olacağını söyler: "Onay bekliyor", "Onaylandı".

**A — Audience:** Yer ayırtmış ya da ayırtacak ziyaretçi.

**R — Response:** `js/rez-kroki.js`, `rezervasyonum.html`, `js/rezervasyonum.js`, uçlar `/api/availability` ve `/api/my-booking`.

**Kabul kriterleri:** Kayıt yalnız kod ve e-posta birlikte doğruysa görünür. İptal veritabanına ve CRM'e yansır. Deneme sayısı sınırlıdır.

**Sonuç notu:** Çalışıyor; sunucu testlerinde kod ve e-posta eşleşmesi, iptal ve deneme sınırı denetleniyor.
