"""Dron sahnesinin sabit kareleri: yapay zekâ filminin anahtar karelerinden üç görsel üretir.

Kullanım: py -3 tools/kareler.py
Gerekli: ffmpeg (libwebp ile). Çıktı: assets/images/dron/{masa,ic,dis,dis-gece}-{genis,dar}.webp
genis = 1600x900 (16:9, masaüstü), dar = 800x1200 (2:3, mobil).

Kaynak: kaynaklar/dron/v2/K1, K3, K4.webp (16:9; kat planına uyan v2 kareleri,
docs/dron-video-istemleri-v2.md). v1 kareleri ve film: kaynaklar/dron/v1/. Ana konu (laptop, kabin sırası, tabela) yatayda ortada olduğu
için dar kırpım ortadan alınır. Bu görseller hareket azaltmada, JS kapalıyken, film yüklenene
kadar ve kapanış bölümünde görünür; canlı kipte js/dron.js film karelerini çizer.
2026-12-01'e kadar kareler tanıtım filminden (kaynaklar/BASE_Calisma_Yeri_Tanitim_Filmi.mp4) alınıyordu.
"""
from __future__ import annotations

import subprocess
import sys
from pathlib import Path

KOK = Path(__file__).resolve().parent.parent
KAYNAK = KOK / "kaynaklar" / "dron" / "v2"
CIKIS = KOK / "assets" / "images" / "dron"
SINIR_KB = 250

# ad: anahtar kare
KARELER = {
    "masa": "K1.webp",  # keçe paravanlı yer: laptop, defter, kahve; arkada cam odalar
    "ic": "K3.webp",    # girişten salon: paravanlı sıralar, kabinler, cam odalar, bar
    "dis": "K4.webp",   # dış cephe: BASE tabelası, açık cam vitrin, teras
    "dis-gece": "K4-gece.jpg",  # aynı cephe gece (Furkan'ın görseli, 2026-12-22): ana sayfa kapanışı
}
# Kırpımdan önce: 1672x941 gece karesi, 1344x756 gündüz karesinin tam iki katına getirilir ki ikisi üst üste otursun
HIZA = {"dis-gece": "scale=2688:1512:flags=lanczos,"}
# tür: (kırpım, ölçek). Kaynak 1672x941: geniş zaten 16:9, dar ortadan 2:3.
TURLER = {
    "genis": ("iw:iw*9/16:0:(ih-oh)/2", "1600:900"),
    "dar": ("ih*2/3:ih:(iw-ow)/2:0", "800:1200"),
}


def cikar(ad: str, kaynak: Path, tur: str) -> Path:
    kirp, olcu = TURLER[tur]
    hedef = CIKIS / f"{ad}-{tur}.webp"
    komut = [
        "ffmpeg", "-v", "error", "-y", "-i", str(kaynak),
        "-vf", f"{HIZA.get(ad, '')}crop={kirp},scale={olcu}:flags=lanczos",
        "-c:v", "libwebp", "-quality", "78", "-compression_level", "6", str(hedef),
    ]
    subprocess.run(komut, check=True)
    return hedef


def main() -> int:
    CIKIS.mkdir(parents=True, exist_ok=True)
    hata = 0
    for ad, dosya in KARELER.items():
        kaynak = KAYNAK / dosya
        if not kaynak.exists():
            print(f"anahtar kare yok: {kaynak}")
            return 1
        for tur in TURLER:
            yol = cikar(ad, kaynak, tur)
            kb = yol.stat().st_size / 1024
            durum = "tamam" if kb <= SINIR_KB else f"BÜYÜK (> {SINIR_KB} KB)"
            hata += kb > SINIR_KB
            print(f"{yol.relative_to(KOK).as_posix()}  {TURLER[tur][1].replace(':', 'x')}  {kb:.0f} KB  {durum}")
    return 1 if hata else 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(main())
