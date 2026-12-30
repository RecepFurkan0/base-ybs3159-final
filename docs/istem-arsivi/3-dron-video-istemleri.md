# BASE dron videosu: görsel ve video istemleri

Amaç: ana sayfadaki dron sahnesi için **masadan dış cepheye kesintisiz geri çekilen tek bir kamera hareketi**. Site bu videoyu kare dizisine çevirip kaydırmaya bağlayacak (`js/dron.js` Aşama 2).

Yöntem: önce 5 anahtar kare (görsel) üretilir, sonra art arda gelen iki kare "başlangıç + bitiş karesi" olarak video aracına verilir. 4 kısa klip birleşince tek uçuş olur:

```
K1 masa yakın ──klip 1──▶ K2 kabin geniş ──klip 2──▶ K3 iç mekân ──klip 3──▶ K4 vitrin önü ──klip 4──▶ K5 dış cephe
```

Kural: **bir klibin bitiş karesi, sonrakinin başlangıç karesiyle birebir aynı dosya.** Akışı kusursuz yapan budur.

## Görünüm: tanıtım filmindeki BASE (2026-12-01 düzeltmesi)

İlk denemede (gece, koyu ceviz, kapalı mekân) kafe sunumdaki BASE'e benzemedi. O kareler `kaynaklar/dron/gece-deneme/` klasöründe; **kullanılmayacak**.

Yeni kareler tanıtım filmindeki ve sitede şu an duran BASE'e benzemeli:
- **Işık:** gün batımına yakın altın saat; alçak güneş büyük camlardan içeri sıcak ışık hüzmeleri düşürüyor; ferah ve aydınlık, gece değil.
- **Manzara:** büyük camlardan Marmara denizi ve uzakta tepeler (Bandırma).
- **Malzeme:** açık bal rengi meşe masalar ve tezgâhlar, krem sıva duvarlar, karamel/terracotta keçe kaplı yüksek arkalıklı çalışma kabinleri (üstlerinde saksı bitkileri), karamel deri sandalyeler, siyah kubbe başlıklı masa lambaları, siyah çerçeveli camlar, ahşap çıtalı tavan detayları, tavandan sarkan bakır/karamel sarkıt lambalar, bol yeşil bitki.
- **Marka:** krem duvarda kahverengi BASE logosu; dışarıda krem cephe bandında büyük, arkadan ışıklı koyu BASE harfleri ve kapının yanında yuvarlak asma tabela.

Referans kareler (filmden, altyazısız): `kaynaklar/dron/referans/`

| Dosya | Ne gösteriyor | Hangi karede yükle |
|---|---|---|
| `ref-masa.png` | Kabinde masa, siyah lamba, laptop, defter, arkada deniz | K1, K2 |
| `ref-kabin.png` | Kabin sırası, keçe bölmeler, pencere ve deniz | K1, K2 |
| `ref-ic.png` | İç mekân geniş: logo duvarı, bar, masalar, cam bölme | K3 |
| `ref-bar.png` | Kahve barı ve logo duvarı yakın | K3 |
| `ref-dis.png` | Dış cephe: ışıklı BASE harfleri, cam vitrin, asma tabela | K4, K5 |

Referans karelerde insan var; istemlerde "insan yok" diyoruz. Araç kişiyi kopyalarsa düzeltme cümlesiyle kaldır.

## Ücretsiz araçlar

Ücretsiz kota ve özellikler sık değişir; kullanmadan önce sitede güncel durumu kontrol et.

| İş | Önerilen | Neden | Yedek |
|---|---|---|---|
| Görsel (K1–K5) | **Google Gemini** (gemini.google.com, görsel üretimi) | Referans görsel yükleyip "aynı mekân, kamera geri çekilmiş" diyebiliyorsun; tutarlılık için en iyisi | Microsoft Copilot / Bing Image Creator, Leonardo.ai (günlük ücretsiz kredi) |
| Video (klip 1–3) | **Kling AI** (klingai.com) | Ücretsiz günlük kredi; **başlangıç + bitiş karesi** (start & end frame) özelliği var | Hailuo AI (hailuoai.video, "first & last frame"), Vidu (vidu.com, "start-end frames"), Luma Dream Machine (keyframes) |
| Birleştirme | Gerek yok | 3 klibi bana ayrı dosya olarak ver, ben birleştiririm | CapCut (masaüstü, ücretsiz) |

**Gemini'de yeni sohbet aç.** Gece denemelerinin sohbetinde devam edersen koyu stil sızar.

## Tüm karelerde ortak kurallar

- **Oran 16:9, en az 1920×1080.**
- **Siteye oturma:**
  - Masaüstünde başlık sol altta durur; alttan yukarı koyu bir örtü görüntünün alt %40'ını karartır.
  - Telefonda yalnız ortadaki dikey şerit görünür (genişliğin %31–%69'u).
  - Bu yüzden ana öğe **ortada ve üst yarıda**; alt üçte bir sade (zemin, masa kenarı, kabin sırtı).
- **Yön:** Kamera baştan sona aynı yöne bakar (kafenin içine, pencereye ve denize doğru) ve **geriye** gider. Ön cam cephe ve kapı kameranın arkasındadır. K4'te kamera geri geri camdan çıkar ve dışarıdan içeri bakar.
- **Yazı, altyazı, filigran yok.** Tek yazı BASE logosu ve tabelası.
- **Yüzü görünen insan yok.** Klipler arasında yüzler değişir.
- Logo için `assets/images/base-logo.png` dosyasını referans olarak yükle (K3, K4, K5).

## 1. Anahtar kareler (görsel istemleri)

İstemler İngilizce (araçlar İngilizcede daha iyi sonuç veriyor). Her karenin istemi, bir önceki kare onaylanınca ona bakılarak yazılır; böylece tutarlılık korunur.

### K1 · Masa, yakın

Hazırlık:
- Gemini'de **yeni sohbet** aç.
- `ref-masa.png` ve `ref-kabin.png` dosyalarını yükle.

```
Use the two attached images as the style and place reference: this is the BASE coworking café from our launch film. Recreate the same place, materials and golden-hour light, without any people. Photorealistic cinematic photograph, exactly 16:9 landscape, 1920x1080.

SUBJECT: one work spot at a light honey-oak desk inside a high-backed booth covered in caramel-terracotta felt, exactly like the booths in the reference images. On the desk: an open slim silver laptop (no brand logo) whose screen shows a soft blurred warm abstract wallpaper with no readable text; to its left an open paper notebook with a pen lying on it, handwriting soft and illegible; to its right a plain cream ceramic cup of latte with a little steam; a black dome desk lamp, the same model as in the reference, at the right of the group, switched on. A small black power socket on the booth panel, as in the reference.

COMPOSITION (strict): the camera looks across the desk toward the booth's back panel. The whole group (notebook, laptop, cup, lamp) sits in the central vertical third of the frame, between 32% and 68% of the width, and in the upper-middle band, between 25% and 60% of the height, with the laptop horizontally centered. Above the booth panel, a row of green potted plants on the panel top and a large black-framed window with the Marmara sea and distant hills at golden hour, softly out of focus. The bottom 35% of the frame is only the front part of the oak desk in soft shadow, with nothing important in it. The bottom-left quarter is calm and plain. Keep 10% empty margin around the group.

CAMERA: seated eye level, slightly above the desk, looking about 20 degrees downward, 35mm lens, f/2.8, the group in sharp focus, the window and sea softly blurred.

LIGHT AND COLOR: late afternoon golden hour exactly like the reference: low warm sun coming through the window, soft sun rays and long warm highlights on the desk, honey, cream and caramel tones, gentle shadows, bright and airy but not overexposed, soft film look. The lower part of the image slightly darker and calmer.

AVOID: night, dark walnut, dark moody interior, people, hands, faces, any text, letters, logos, watermarks, subtitles, clutter, cables across the desk, cold or blue light, a top-down flat-lay angle, wide-angle distortion.
```

Kontrol (göndermeden önce):
1. Referansla yan yana koy. Aynı kafe gibi mi görünüyor? Bakılacaklar: açık meşe masa, karamel keçe kabin, siyah kubbe lamba, camdan deniz, altın saat ışığı.
2. Görüntünün sol ve sağ üçte birini kapat. Ortada laptop, defter ve fincan görünüyor mu?
3. Alt üçte bir sade mi? Ekranda, defterde ya da fincanda yazı veya logo var mı? Olmamalı.

Düzeltme istemleri (aynı sohbette):
- Gece ya da koyu çıktıysa: `Make it late afternoon golden hour like the reference images: warm sun through the window, the sea visible, light honey oak and caramel felt, bright and airy.`
- Kişi çıktıysa: `Remove the person; keep the desk, booth and window exactly the same.`
- Grup kenara kaydıysa: `Move the laptop, notebook, cup and lamp to the exact center of the frame, keep everything else the same.`
- Grup çok aşağıdaysa: `Raise the camera slightly so the desk objects sit in the upper-middle of the frame and the bottom third is only the front of the desk.`
- Yazı çıktıysa: `Remove all text and logos from the laptop screen, notebook and cup.`

K1 seçildi: `kaynaklar/dron/K1.webp`. İki aday vardı. Seçilen 1672×941, güneş hüzmeli ve altın saat ışığı filme en yakın olan. Öbürü `referans/K1-alternatif.webp`: 1344×756, ışığı daha düz.

### K2 · Kabin geniş

Hazırlık:
- K1'i hangi araç ürettiyse **aynı araçta ve aynı sohbette** devam et.
- `K1.webp` ve `ref-kabin.png` dosyalarını yükle.

```
Use the first attached image as the exact same scene and continue the same camera move: the camera has pulled straight back about 2.5 meters and risen about 1.5 meters, now looking down at about 30 degrees, still facing the same direction toward the window and the sea. The second attached image shows how the row of booths looks in our café. Photorealistic cinematic photograph, exactly 16:9 landscape, 1920x1080, same golden-hour moment, same light and colors as the first image.

KEEP IDENTICAL: the same booth from the first image with its caramel-terracotta felt panels, the light honey-oak desk and every object on it in the same order and positions: the open notebook with the black pen on the left, the silver laptop with the warm amber wallpaper in the middle, the latte cup with a little steam, the black power socket on the panel, and the black dome desk lamp on the right, switched on. The same green plants on top of the back panel, the same black-framed window with the sea and the hills behind it, the same low sun from the right with leaf shadows on the felt.

NEWLY REVEALED: the booth is one of a row of identical high-backed felt booths standing side by side along the big windows, like in the second image: the neighboring booths to the left and right, each with its own black dome lamp and plants on top. In front of our booth, an empty caramel upholstered chair is pushed in under the desk, seen from behind. A light oak floor with warm sun stripes. On the far left, a glimpse of the café interior with warm wooden slats and shelves, softly out of focus. No people anywhere.

COMPOSITION (strict): our booth with the laptop group is in the exact horizontal center, between 36% and 64% of the width, and in the upper-middle, between 28% and 55% of the height; the laptop screen is the brightest point. The bottom 35% of the frame is only the back of the empty chair and the oak floor in soft shadow. The bottom-left quarter is calm and plain. Symmetrical, calm framing.

CAMERA: 28mm lens, f/4, the booth sharp, the sea and hills softly blurred.

LIGHT AND COLOR: same as the first image: late afternoon golden hour, low warm sun through the windows, long sun rays and leaf shadows, honey, cream and caramel tones, bright and airy but not overexposed; slightly darker and calmer toward the bottom.

AVOID: night, dark interior, people, hands, faces, any text, letters, logos, watermarks, a different booth or lamp design, changed or added objects on the desk, top-down angle, cold or blue light, wide-angle distortion.
```

Kontrol (göndermeden önce):
1. K1 ile yan yana koy. Masadaki beş öğe aynı mı ve aynı sırada mı: defter, laptop, fincan, priz, lamba? Keçe rengi ve ışık aynı olmalı.
2. Kamera yalnız geri çekilip yükselmiş gibi mi? Yana kaymamış, dönmemiş olmalı.
3. Kabin tam ortada ve üst yarıda mı? Alt üçte bir sandalye sırtı ve zemin mi?

Düzeltme istemleri:
- Nesneler değiştiyse: `Keep the desk objects exactly as in the first image: notebook with pen on the left, laptop in the middle, latte cup, power socket and black dome lamp on the right.`
- Kamera yana kaydıysa: `Center our booth in the frame; the camera must be straight behind the chair, facing the window like in the first image.`
- Çok yakın kaldıysa: `Pull the camera further back and higher so the neighboring booths on both sides are visible.`
- Kişi çıktıysa: `Remove all people from the image.`

K2 seçildi: `kaynaklar/dron/K2.webp` (1672×941). Seçilen, bitişik kabinli olan; Furkan'ın tercihi ve K1 ile aynı araçtan. Öbürü `referans/K2-alternatif.webp`.

### K3 · İç mekân

**Yerleşim (K1–K2'den çıkan):**
- Kabin sırası denize bakan büyük pencere duvarının önünde.
- Kahve barı solda.
- Kamera hep pencereye ve denize bakıyor.
- Ön cam cephe ve kapı kameranın arkasında. K3'te kamera o camın hemen içinde, tavana yakın duruyor.

Hazırlık:
- Aynı araçta ve aynı sohbette devam et.
- Dört dosya yükle: `K2.webp`, `ref-ic.png`, `ref-bar.png`, `assets/images/base-logo.png`.

```
Use the first attached image as the exact same scene and continue the same backward camera move: the camera has now pulled far back across the café and risen close to the ceiling, like an indoor drone, and stops just inside the café's front glass facade, still facing the same direction toward the big windows and the sea, looking down at about 30 degrees. The second and third attached images show the interior, the coffee bar and the logo wall of our café; the fourth is the BASE logo. Photorealistic cinematic wide shot, exactly 16:9 landscape, 1920x1080, same golden-hour moment, same light and colors as the first image.

CONTINUITY: the row of adjacent caramel-terracotta felt booths from the first image stands along the big black-framed window wall in the distance, with plants on top and black dome lamps. Our booth, with the glowing laptop, the notebook and the latte cup and the empty caramel chair, is a small recognizable point in the exact center of the frame, between 44% and 56% of the width and between 40% and 52% of the height. Behind the window wall: the Marmara sea, the hills and the low warm sun, exactly as in the first image.

NEWLY REVEALED, like the second and third images: the whole bright interior of the BASE café. On the left side, a long coffee bar with a vertical warm wooden slat front, a soft LED strip under the counter, an espresso machine, a glass pastry display, shelves with coffee jars and copper pendant lights; above the bar, a cream plaster wall with the BASE logo from the fourth image as a single dark-brown sign. In the middle, between the camera and the booths, light honey-oak tables with caramel leather chairs, a few lounge armchairs and many green plants in pots. Light oak floor with long sun stripes. At the very top of the frame, the ceiling with warm wooden slats, black track lights and a few out-of-focus pendant lamps close to the camera. At the very left and right edges, thin black mullions of the front glass facade the camera is just inside of. No people, or at most two tiny figures far away seen from behind.

COMPOSITION (strict): one-point perspective toward the window wall and the sea; the sea horizon in the upper third. The bar and logo wall occupy the left 30%; the logo sits between 15% and 35% of the height. Our booth is the focal point in the center. The bottom 35% of the frame is the tops of the nearest tables and chairs and the floor in soft shadow, calm and uncluttered. The bottom-left quarter is calm.

CAMERA: 20mm lens, f/5.6, everything readable, straight verticals, no fisheye distortion.

LIGHT AND COLOR: same as the first image: late afternoon golden hour, low warm sun through the windows, long sun rays across the floor, honey, cream and caramel tones, bright and airy but not overexposed; slightly darker and calmer toward the bottom.

AVOID: night, dark interior, any text other than the single BASE logo, extra or distorted logos, menus or signs with letters, watermarks, people near the camera, faces, the entrance door or front windows visible in the distance, a different booth design, cold or blue light, fisheye distortion.
```

Kontrol (göndermeden önce):
1. K2'deki bitişik kabin sırası uzakta, pencere duvarının önünde mi? Bizim kabin (laptop, sandalye) ortada seçilebiliyor mu?
2. Bar solda, üstünde tek bir doğru BASE logosu var mı? Başka yazı olmamalı.
3. Işık K2'deki gibi altın saat mi, deniz görünüyor mu?
4. Alt üçte bir sade mi?

Düzeltme istemleri:
- Kabin kaybolduysa: `Make our booth with the glowing laptop and the empty caramel chair clearly visible as a small point in the center of the frame, in the row of adjacent felt booths along the window wall.`
- Logo bozulduysa: `Replace the sign above the bar with the exact BASE logo from the attached logo image, dark brown on the cream wall, nothing else written.`
- Karşıda kapı çıktıysa: `There is no entrance in the window wall; the entrance is behind the camera. Show only the big windows with the sea ahead.`
- Kişi çıktıysa: `Remove all people from the image.`

K3 seçildi: `kaynaklar/dron/K3.webp` (1672×941). Seçilen, K1–K2 ile aynı araçtan; altın saat, doğru logo, bizim kabin ortada, insan yok. Öbürü `referans/K3-alternatif.webp`: ışığı soğuk, pencere önünde iki kişi var.

### K4 · Vitrin önü

**Fizik notu:** K3'te güneş, karşıdaki deniz pencerelerinin ardında batıyor. Ön cephe güneşe arkasını veriyor. Bu yüzden K4'te cephe yumuşak, sıcak gökyüzü ışığında kalır. Gün batımı, camın ardından kafenin içinden, uzaktaki pencerelerde görünür. Tutarlı ve güzel bir kare olur.

Hazırlık:
- Aynı araçta ve aynı sohbette devam et.
- Üç dosya yükle: `K3.webp`, `ref-dis.png`, `assets/images/base-logo.png`.

```
Use the first attached image as the exact same café interior and continue the same backward camera move: the camera has pulled straight back through the front glass facade and is now outside on the sidewalk, about 3 meters in front of the glass, at about 2.5 meters height, still facing the same direction, looking into the café through the glass. The second attached image shows how the front of our café looks from outside; the third is the BASE logo. Photorealistic cinematic photograph, exactly 16:9 landscape, 1920x1080, the same golden-hour moment as the first image.

THROUGH THE GLASS (must match the first image, slightly smaller): the coffee bar with the wooden slat front and LED strip on the left, the cream wall with the BASE logo above it, the copper pendant lights, the oak tables and caramel chairs, the lounge armchairs on the right, and in the distance the row of adjacent felt booths with our glowing laptop booth in the center, and behind them the big windows with the sea and the setting sun glowing warm.

THE FACADE, like the second image: a ground-floor café front made of tall black-framed glass panels and a black-framed glass door on the right side; the panel in the center of the frame is the one the camera just passed through. Above the glass, the underside of a warm wooden slat canopy with small downlights runs across the top of the frame; the big BASE letters above it are just out of frame. On the far right edge, part of a round hanging blade sign with the BASE logo, as in the second image. In front of the facade, a light stone sidewalk with two large planters with green shrubs on the left and right. Soft warm reflections of the sky on the glass. No people.

COMPOSITION (strict): straight-on symmetrical view; the café front fills the frame width. Our booth with the laptop, seen through the glass, is in the exact center, between 44% and 56% of the width and between 40% and 52% of the height. The canopy is in the top 12%. The bottom 35% of the frame is the sidewalk, the bottom of the glass and the planters in soft shadow, calm and uncluttered. The bottom-left quarter is calm.

CAMERA: 24mm lens, f/5.6, straight verticals, no distortion.

LIGHT AND COLOR: golden hour: the sun is setting behind the café, so the facade is in soft warm sky light while the interior glows bright and golden from the sunset coming through the far windows; honey, cream, caramel and soft sky tones, bright and airy but not overexposed; slightly darker and calmer toward the bottom.

AVOID: night, dark mood, any text other than the BASE logo on the interior wall and on the round sign, menus or posters with letters on the glass, watermarks, people, faces, cars, a different interior layout, fisheye distortion.
```

Kontrol (göndermeden önce):
1. Cam ardındaki iç mekân K3 ile aynı düzende mi: bar ve logo solda, kabin sırası uzakta, bizim kabin ortada?
2. Kamera tam karşıdan ve biraz yüksekten mi bakıyor?
3. Cephe `ref-dis.png`'deki gibi mi: siyah çerçeveli cam, ahşap çıtalı saçak, sağda yuvarlak tabela?
4. Alt üçte bir sade mi?

Düzeltme istemleri:
- İç mekân değiştiyse: `Keep the interior seen through the glass exactly as in the first image: coffee bar and logo on the left, the row of felt booths in the distance with the laptop booth in the center, the sea and sunset beyond.`
- Kamera yandan baktıysa: `Make it a straight-on symmetrical view of the facade, camera centered and facing the glass directly.`
- Kamera çok alçaktaysa: `Raise the camera to about 2.5 meters so we look slightly down into the café through the glass.`
- Kişi çıktıysa: `Remove all people from the image.`

#### K4 tabela ekleme (düzenleme turu)

İlk tur sonucu: 12. görsel taban seçildi (`referans/K4-tabelasiz.webp`). Altın saat, camın ardında gün batımı, laptoplu kabin ortada, insan yok. 11. görsel soğuk ve iki ayrı logo var (`referans/K4-alternatif.webp`). Furkan, kapının üstünde büyük BASE yazısının da görünmesini istedi (`ref-dis.png`'deki gibi).

Hazırlık: Aynı sohbette `K4-tabelasiz.webp` ve `ref-dis.png` yükle.

```
Edit the first attached image; keep everything else exactly the same: the same camera position, the same golden-hour light, the same interior seen through the glass, the same glass panels, door, planters, sidewalk and round blade sign on the right.

ADD THE STOREFRONT SIGN, like the big sign in the second attached image (use the second image only for the sign; do not copy its person, interior or camera angle): between the wooden slat canopy and the top of the glass, add a smooth cream fascia band running across the whole facade. On it, centered horizontally in the frame, mount large three-dimensional dark brown BASE letters with the BASE logo mark to their left, exactly the same logo and letter shapes as in the second image, with a soft warm backlit glow on the cream band behind them. The letters must be spelled exactly B-A-S-E.

SIZE AND PLACE: the sign group is about 35% of the frame width and sits in the top 8% to 22% of the frame height; the wooden canopy stays above it in the top 8%. To make room, the glass facade may start a little lower, but our laptop booth seen through the glass must stay in the center, between 44% and 56% of the width and between 42% and 54% of the height. The bottom 30% stays calm sidewalk and planters.

AVOID: any other text, a second large logo, people, night, changing the interior, changing the aspect ratio. Output exactly 16:9 landscape.
```

Kontrol: Yazı tam olarak `BASE` mi, logo işareti doğru mu? Tabela yatayda ortada ve üstte mi? İç mekân ve ışık aynı kaldı mı? Kabin hâlâ ortada mı?

Düzeltme istemleri:
- Harfler bozuksa: `Fix the sign letters so they read exactly BASE, clean geometric dark brown letters, same as in the second image.`
- Tabela kenara kaydıysa: `Move the BASE sign so it is centered horizontally above the glass facade.`
- İç mekân değiştiyse: `Keep the interior behind the glass exactly as in the first image; only add the sign.`

K4 seçildi: `kaynaklar/dron/K4.webp` (1672×941, 15. görsel). K1–K3 ile aynı araç ve aynı altın saat. Tabela ortada, laptoplu kabin camın ardında ortada. Öbürü `referans/K4-tabelali-alternatif.webp`: soğuk ışık, iç duvarda ikinci logo.

### K5 · Dış cephe (atlandı)

K4 tabelayla birlikte dış cepheyi zaten gösteriyor ve akış orada tamamlanıyor. K5 eklemek bir klip daha demek, her ek klip de kayma riskini artırıyor. Bu yüzden film K1 → K4 arasında 3 klip olacak.

## 2. Video istemleri (başlangıç + bitiş karesi)

Her klip: **5 saniye, 16:9, 1080p (ücretsizde 720p ise o da olur)**. Başlangıç karesine ilk görseli, bitiş karesine ikinciyi yükle.

Her video istemine eklenecek negatif istem (aracın "negative prompt" alanı varsa oraya, yoksa istemin sonuna):

```
no cuts, no scene change, no new text, no subtitles, no watermark, no camera shake, no morphing objects, no people walking backwards, no zoom-in, no change of time of day
```

### Klip 1 · K1 → K2

```
One continuous smooth drone shot in a sunlit coworking café at golden hour. The camera slowly pulls back and rises from the close-up of the desk with the laptop, notebook and coffee cup, revealing the felt booth and the neighboring booths with plants on top and the sea through the windows. Constant slow speed, steady and cinematic, the scene stays the same place, light steam rises from the coffee.
```

### Klip 2 · K2 → K3

```
One continuous smooth drone shot. The camera keeps pulling back and rising toward the ceiling, revealing the whole sunlit interior of the café: rows of booths and oak desks, the coffee bar, the logo wall and the large windows with the sea. Constant slow speed, steady, no cuts, golden hour light.
```

### Klip 3 · K3 → K4

```
One continuous smooth drone shot. The camera glides straight backward through the café, over the tables, and passes backward through the center glass panel of the shopfront to the outside, still facing the café. As it exits, the cream sign band with the BASE letters appears at the top of the frame, and the shot ends on the symmetrical storefront: the BASE sign above, the warm sunlit interior and the sea through the glass, planters on the sidewalk. Constant slow speed, steady, seamless transition from inside to outside, golden hour.
```


## 3. Bana teslim

- **Görseller:** her görseli onay için buraya gönder.
- **Klipler:** `klip1.mp4`, `klip2.mp4`, `klip3.mp4` (ya da birleştirdiysen tek `dron.mp4`), `website/kaynaklar/dron/` klasörüne.
- **Kontrol:** Klip sonları ile bir sonraki klibin başı aynı görünmeli. Bir klipte nesne eriyip başka şeye dönüşüyorsa ya da kamera ters yöne gidiyorsa o klibi yeniden üret.

Ben sonra: klipleri birleştiririm, masaüstü (16:9) ve telefon (dikey kırpım) için kare dizisi yaparım, kaydırmaya bağlarım. Yazılar şimdiki yerlerinde kalır: masa, iç mekân, dış cephe.
