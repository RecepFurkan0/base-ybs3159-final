import { donemAdi } from "../domain/bicim";
import { gunEkle } from "../domain/pano";
import type { Gun } from "../domain/tipler";

/** Günlük panoların gün seçimi: önceki ve sonraki gün, takvim, bugün ve verinin son günü */
export function GunSecici({ gun, sec, bugun, sonGun }: { gun: Gun; sec: (g: Gun) => void; bugun: Gun; sonGun: Gun }) {
  return (
    <div className="pano-filtre" role="group" aria-label="Gün seçimi">
      <div className="pano-filtre__grup">
        <button type="button" className="hap" onClick={() => sec(gunEkle(gun, -1))}>Önceki gün</button>
        <label htmlFor="gun-sec" className="gorunmez">Gün</label>
        <input id="gun-sec" type="date" value={gun} onChange={(e) => e.target.value && sec(e.target.value)} />
        <button type="button" className="hap" onClick={() => sec(gunEkle(gun, 1))}>Sonraki gün</button>
      </div>
      <div className="pano-filtre__grup">
        <button type="button" className="hap" aria-pressed={gun === bugun} onClick={() => sec(bugun)}>Bugün</button>
        {sonGun !== bugun && <button type="button" className="hap" aria-pressed={gun === sonGun} onClick={() => sec(sonGun)}>Örnek verinin son günü</button>}
      </div>
      <p className="pano-filtre__not">{donemAdi(gun, gun)} {gun.slice(0, 4)}</p>
    </div>
  );
}
