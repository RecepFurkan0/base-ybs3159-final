import { useVeri } from "../app/VeriSaglayici";
import { BosDurum } from "../components/Durumlar";
import type { Modul } from "./moduller";

/** Bir bölümü çalışan ekranın altında: sıradaki bölümler. */
export function Siradakiler({ modul }: { modul: Modul }) {
  return (
    <BosDurum baslik="Bu ekrana eklenecekler">
      <ul>
        {modul.gelecek.map((g) => (
          <li key={g}>{g}</li>
        ))}
      </ul>
    </BosDurum>
  );
}

/** Ekranı henüz yapılmamış modüller için: hazır kayıt sayıları ve gelecek bölümler. */
export function ModulEkrani({ modul }: { modul: Modul }) {
  const veri = useVeri();
  return (
    <BosDurum baslik="Bu ekran hazırlanıyor">
      <p>
        Sentetik kayıtlar hazır: {modul.kayitlar.map(([tablo, ad]) => `${veri[tablo].length.toLocaleString("tr-TR")} ${ad}`).join(", ")}. Burada şunlar yer alacak:
      </p>
      <ul>
        {modul.gelecek.map((g) => (
          <li key={g}>{g}</li>
        ))}
      </ul>
    </BosDurum>
  );
}
