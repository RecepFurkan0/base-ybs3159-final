# Kahve sahnesi · Yapay zekâ videosu istemleri

Karar (2026-12-01, Furkan, B): ana sayfadaki kahve sahnesi, dron sahnesi gibi kaydırmaya bağlı bir filme dönüşür. BASE logolu, içi görünen plastik bardakta iced latte hazırlanır: **boş → süt → espresso → buz + kapak**. Yazılar üç aşamada değişir: deneyimli baristalar, kaliteli çekirdek, BASE ve kahve deneyimi.

## Yöntem

Dron filmindeki yolun aynısı:
1. Dört anahtar kare (C1–C4), her biri bir öncekine bakılarak üretilir. Tutarlılık için **aynı araç, aynı sohbet**.
2. Kling'de C1 → C4 arası tek video (başlangıç/bitiş ya da çoklu kare).
3. Ben: filigran kırpımı, masaüstü ve mobil kare dizisi, `js/kahve.js` ile canvas'a kaydırma.

Kaydedilecek yer: `kaynaklar/kahve/` (C1.webp … C4.webp, video).

## Sahne yerleşimi (tüm karelerde ortak)

- **16:9**, tam ekran. Bardak **sağda**: yatayda %58–72 arasında, dikeyde karenin ortasında.
- **Sol %45 sakin ve koyu:** yazılar burada durur (masaüstünde solda, koyu geçiş üstünde).
- Telefonda kareyi bardağın üstünden dikey kırparım; bardak her zaman tam görünür.
- Bardak her karede **aynı yerde, aynı boyda, aynı açıda**. Kamera sabit; yalnız bardağın içi değişir.
- Arka plan: BASE'in barı, altın saat. Açık meşe tezgâh, arkada flu sıcak ışıklar ve krem duvar. Gece ya da koyu stüdyo yok (kural: ilk sunumdaki görünüm).

## Bardak tasarımı

- Kristal şeffaf PET soğuk içecek bardağı, ~16 oz (yaklaşık 470 ml); düz, hafif konik, ince kenar çizgisi.
- Önde, ortada, koyu kahve tek renk **BASE logosu** (işaret + yazı), baskı gibi düz; bardağın kavisine uyar.
- Kapak (yalnız C4): şeffaf düz kapak, pipet deliği; pipet yok.

## C1 · Boş bardak

Hazırlık: yeni sohbet (dron sohbetinden ayrı, eski karelerin içeriği sızmasın). Yükle: `assets/images/base-logo.png`, `kaynaklar/dron/K3.webp`.

```
Photorealistic product photograph for a café website, exactly 16:9 landscape, 1920x1080.

SUBJECT: one empty, crystal-clear plastic cold-drink cup (PET, about 16 oz, smooth, slightly tapered, thin rolled rim), standing upright on a light oak wooden bar counter. No lid, no straw, completely empty and dry inside. On the front of the cup, centered, the BASE logo from the first attached image printed flat in a single dark brown color (the logo mark with the word BASE), exactly the same shapes and spelled exactly B-A-S-E, following the curve of the cup.

SETTING: the bar of the café in the second attached image: warm golden-hour sunlight, light oak counter, and in the background, heavily blurred (shallow depth of field), the cream wall, copper pendant lights, warm bokeh and a hint of the sea through the windows. The background should read as the same café, but soft and out of focus.

COMPOSITION (strict): camera at the height of the cup's middle, straight-on, 85mm lens, f/2.8. The cup stands on the right side of the frame: its center between 58% and 72% of the width and at 50% of the height; the cup is about 55% of the frame height, fully visible with space above it for pouring. The left 45% of the frame is calm, softly blurred and a little darker, with no objects, for text.

LIGHT: warm golden-hour backlight from the right behind the cup, giving clean highlights along the cup's edges and through the clear plastic; soft fill from the front; honey, cream and caramel tones; slightly darker toward the left and the bottom.

AVOID: any text other than the BASE logo on the cup, a second logo, people, hands, a lid, a straw, liquid, ice, condensation drops, paper cups, glass mugs, night, dark studio background, cartoon or 3D render look.
```

Kontrol:
1. Logo doğru mu: işaret + `BASE`, tek renk koyu kahve, bardağın ön yüzünde ortada?
2. Bardak sağda mı (%58–72), sol taraf boş ve sakin mi?
3. Bardağın üstünde dökme için boşluk var mı?
4. Arka plan altın saatte, flu ve BASE gibi mi?

Düzeltme istemleri:
- Logo bozuksa: `Fix the logo on the cup so it matches the first attached image exactly and reads BASE.`
- Bardak ortadaysa: `Move the cup to the right so its center is at about 65% of the frame width; keep the left side empty.`
- Bardak çok büyükse ya da kesildiyse: `Make the cup smaller, about 55% of the frame height, fully visible with empty space above it.`
- Arka plan koyuysa: `Make the background the warm golden-hour café bar from the second image, softly blurred.`

### C1 ilk tur sonucu ve yeni açı

İki aday da salon tarafından çekilmişti. Furkan'ın düzeltmesi: içecek barda hazırlandığı için kamera barın (baristanın) tarafında olmalı. Bardak tasarımı ve ışık için 17. görsel referans alındı (`kaynaklar/kahve/referans/bardak-ref.webp`); diğeri `referans/C1-salon-acisi.webp`.

### C1 · Boş bardak (bar açısı)

Hazırlık: aynı sohbet. Yükle: `referans/bardak-ref.webp`, `assets/images/base-logo.png`, `kaynaklar/dron/referans/ref-bar.png`.

```
Use the cup from the first attached image exactly as it is: the same crystal-clear plastic cold cup, the same shape and size, and the same dark brown BASE logo printed on the front (the second attached image is the logo; it must read exactly B-A-S-E). Keep the same warm golden-hour light. Change only the camera position and the setting: we are now behind the bar, on the barista's side, where the drink is made. Photorealistic, exactly 16:9 landscape, 1920x1080.

SETTING: the empty cup stands on the barista's work counter (light oak with a stainless steel work area) behind the coffee bar of the café shown in the third attached image. Directly behind the cup, softly blurred, the back bar: a stainless steel espresso machine with its group heads and a small steel milk pitcher, a coffee grinder, warm wooden shelves with glass coffee-bean jars and white cups, copper pendant lights glowing above. Through the gap on the far right, very blurred, a glimpse of the sunlit café and the sea. No logo on the walls.

COMPOSITION (strict): camera at the height of the cup's middle, straight-on, 85mm lens, f/2.8, shallow depth of field. The cup stands on the right side of the frame: its center between 58% and 72% of the width and at 52% of the height; the cup is about 50% of the frame height, fully visible, with clear empty space above it for pouring. The espresso machine is blurred behind and to the right of the cup, never covering it. The left 45% of the frame is calm: softly blurred warm shelves in shadow, darker, with no sharp objects, for text.

LIGHT: warm golden-hour light from the right and behind, clean highlights along the cup's edges, soft glow of the pendant lights; honey, cream, caramel and steel tones; slightly darker toward the left and the bottom.

AVOID: any text other than the BASE logo on the cup, logos on the wall or machine, people, hands, lid, straw, liquid, ice, condensation, night, dark studio, cartoon or 3D render look.
```

Kontrol: Bardak ve logo referanstakiyle aynı mı? Arkada espresso makinesi ve bar rafları var mı, flu mu? Bardak sağda ve üstü boş mu? Sol taraf sakin ve koyu mu?

Düzeltme istemleri:
- Bardak değiştiyse: `Keep the cup and its BASE logo exactly as in the first attached image.`
- Hâlâ salon tarafındaysa: `Turn the camera around: we are behind the bar, the espresso machine and shelves are behind the cup.`
- Makine bardağın önüne geçtiyse: `Keep the espresso machine blurred in the background, to the right behind the cup, never in front of it.`

C1 seçildi: `kaynaklar/kahve/C1.webp` (1672×941). Bar açısı: arkada raflar, değirmen, süt potu, espresso makinesi; sağda gün batımı. Bardak sağda (merkez ~%68), logo net.

**Dolum seviyeleri (bardak yüksekliğine göre, tüm karelerde aynı ölçü):** süt %40 (C2) → espresso eklenince %55 (C3) → buzla %85 ve kapak (C4). Buğu yalnız C4'te, hafif.

## C2 · Süt

Hazırlık: aynı sohbet. Yükle: `kaynaklar/kahve/C1.webp`.

```
Edit the attached image; keep everything exactly the same: the same camera position and framing, the same cup in the same place and size, the same BASE logo, the same background and the same golden-hour light.

CHANGE ONLY THE INSIDE OF THE CUP: the cup now holds fresh cold white milk, filled to about 40% of the cup's height (the milk surface is clearly below the logo). The milk is smooth, creamy white and opaque, with a flat surface, a thin line of tiny bubbles at the edge and a soft warm reflection of the sunset on it. Through the clear plastic you can see the milk's clean edge. Nothing else in the cup.

AVOID: ice, coffee, foam layer, condensation drops, a lid, a straw, a pitcher or hands in the frame, milk splashes, any change to the logo, the cup shape, the camera angle or the background, any new text.
```

Kontrol: Kamera, bardak, logo ve arka plan C1 ile birebir aynı mı? Süt bardağın yaklaşık %40'ında, logonun altında mı?

Düzeltme istemleri:
- Bir şey kaydıysa: `Keep the framing, the cup and the background exactly as in the attached image; only add the milk.`
- Süt çok yüksek/alçaksa: `Make the milk level about 40% of the cup height, below the logo.`
- Köpük çıktıysa: `Remove the foam; plain cold milk with a flat surface.`

C2 seçildi: `kaynaklar/kahve/C2.webp`. Süt ~%43, logonun altında; kamera, bardak ve arka plan C1 ile aynı.

## C3 · Espresso

Hazırlık: aynı sohbet. Yükle: `kaynaklar/kahve/C2.webp`.

```
Edit the attached image; keep everything exactly the same: the same camera position and framing, the same cup in the same place and size, the same BASE logo, the same background and the same golden-hour light.

CHANGE ONLY THE INSIDE OF THE CUP: a double shot of fresh espresso has just been poured over the cold milk. The liquid level rises to about 55% of the cup's height, just below the bottom of the logo. The espresso sits on top as a rich dark caramel-brown layer and is slowly cascading down into the white milk in soft marbled clouds and swirls, so the drink shows a beautiful gradient: dark brown at the top, caramel swirls in the middle, white milk at the bottom. A thin layer of light golden-brown crema bubbles on the surface. Seen clearly through the clear plastic.

AVOID: ice, a lid, a straw, foam head, condensation drops, a pitcher, shot glass or hands in the frame, splashes, fully mixed uniform brown drink, any change to the logo, the cup shape, the camera angle or the background, any new text.
```

Kontrol: Kamera, bardak, logo ve arka plan C2 ile aynı mı? Seviye ~%55, logonun hemen altında mı? Espresso üstte, sütün içine bulut gibi iniyor mu (tek düze kahverengi değil)?

Düzeltme istemleri:
- Tek düze karıştıysa: `Show the espresso layered on top and swirling down into the white milk in marbled clouds, not fully mixed.`
- Seviye yanlışsa: `Make the liquid level about 55% of the cup height, just below the logo.`
- Bir şey kaydıysa: `Keep the framing, the cup and the background exactly as in the attached image; only add the espresso.`

C3 seçildi: `kaynaklar/kahve/C3.webp`. Seviye ~%53; üstte espresso ve krema, ortada karamel bulutlar, altta süt.

## C4 · Buz + kapak

Not: Logo koyu kahve. Buz seviyeyi yükseltince logonun arkası koyu espresso olursa logo kaybolur. Bu yüzden istemde logonun arkasının açık karamel kalması isteniyor; koyu espresso bandı logonun üstünde kalır.

Hazırlık: aynı sohbet. Yükle: `kaynaklar/kahve/C3.webp`.

```
Edit the attached image; keep everything exactly the same: the same camera position and framing, the same cup in the same place and size, the same BASE logo, the same background and the same golden-hour light.

CHANGE ONLY THE CUP: the iced latte is now finished. Large clear ice cubes fill the cup, and the drink level has risen to about 85% of the cup's height. The layers are still visible through the clear plastic: white milk at the bottom, soft caramel marbled swirls in the middle, and a darker espresso band near the top between the ice cubes. Behind the logo the drink is light caramel with clear ice cubes, so the dark brown BASE logo stays clearly readable. A light, fine condensation mist and a few small drops on the outside of the cup show it is cold. On top, a clear flat plastic lid is snapped onto the rim, with a small sip opening; no straw.

AVOID: a straw, a dome lid, a paper cup sleeve, foam head, overflowing liquid, hands, a pitcher, heavy condensation that hides the logo, the logo disappearing into dark coffee, any change to the logo, the cup shape, the camera angle or the background, any new text.
```

Kontrol: Kamera, bardak ve arka plan C3 ile aynı mı? Logo okunuyor mu? Buz görünüyor, seviye ~%85 mi? Kapak düz ve şeffaf mı, pipet yok mu?

Düzeltme istemleri:
- Logo kaybolduysa: `Make the drink behind the logo lighter caramel with clear ice so the BASE logo is clearly readable.`
- Kapak yoksa ya da kubbe olduysa: `Add a clear flat plastic lid snapped on the rim, with a small sip opening, no straw.`
- Bir şey kaydıysa: `Keep the framing, the cup and the background exactly as in the attached image; only add ice, condensation and the lid.`
C4 seçildi: `kaynaklar/kahve/C4.webp`. Buz, düz şeffaf kapak, hafif buğu; logo açık karamel üstünde okunuyor.

## Video istemi

Araç: Kling (dron filmindeki gibi). Kamera **tamamen sabit**; yalnız bardağın içi değişir. Ayar: 16:9, mümkünse 10 sn (dökme işleri acele etmesin), yoksa 5 sn.

**Yol 1 · Çoklu kare (dron filminde kullandığın):** C1, C2, C3, C4 sırayla kare olarak yüklenir, tek istem:

```
Locked-off static shot, the camera does not move at all. Behind a café bar at golden hour, an iced latte is made in the clear plastic BASE cup. First, cold white milk is poured from a steel pitcher entering from the top of the frame, filling the empty cup to about 40%. Then a double shot of espresso is poured in from a small pitcher; it lands on the milk and slowly cascades down in marbled caramel clouds. Then large clear ice cubes drop gently into the cup one by one and the level rises. Finally a barista's hand briefly enters from the top, snaps a clear flat lid onto the cup and leaves the frame. Smooth, realistic liquid motion, calm and satisfying, the BASE logo on the cup stays sharp and unchanged the whole time.
```

**Yol 2 · Yalnız başlangıç + bitiş karesi varsa:** üç ayrı 5 sn klip, istemler:
- C1 → C2: `Locked-off static shot. Cold white milk is poured from a steel pitcher entering from the top of the frame into the empty clear BASE cup, filling it to about 40%. The pitcher leaves the frame. The logo stays sharp.`
- C2 → C3: `Locked-off static shot. A double shot of espresso is poured from a small pitcher entering from the top into the milk; it slowly cascades down in marbled caramel clouds. The pitcher leaves the frame. The logo stays sharp.`
- C3 → C4: `Locked-off static shot. Large clear ice cubes drop gently into the cup one by one and the level rises; then a barista's hand briefly enters from the top, snaps a clear flat lid onto the cup and leaves the frame. The logo stays sharp.`

Negatif istem (her klip):

```
camera movement, zoom, pan, cuts, scene change, new text, subtitles, watermark, logo changing or melting, cup changing shape, cup moving, spilling, overflowing, extra cups, faces, people in the background, change of time of day
```

Kontrol: Kamera ve bardak hiç kıpırdamıyor mu? Logo baştan sona aynı mı? Süt → espresso → buz → kapak sırası doğru mu? El sadece kapak anında, kısa ve doğal mı? Bozuksa yeniden üret.

Teslim: `kaynaklar/kahve/` içine (tek video ya da `klip1-3.mp4`).
