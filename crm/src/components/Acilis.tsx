import { useEffect, useState } from "react";
import { hareketAz } from "../app/hareket";

const ANAHTAR = "base-crm-acilis";
const SURE = 1700;

/** Oturumda bir kez görünen açılış perdesi. Tıklamayı engellemez; veri arkada yüklenir. */
export function Acilis() {
  const [acik, setAcik] = useState(() => !hareketAz() && sessionStorage.getItem(ANAHTAR) === null);
  useEffect(() => {
    if (!acik) return;
    sessionStorage.setItem(ANAHTAR, "1");
    const z = window.setTimeout(() => setAcik(false), SURE);
    return () => window.clearTimeout(z);
  }, [acik]);
  if (!acik) return null;
  return (
    <div className="acilis" aria-hidden="true">
      <img src="./base-logo.png" width="926" height="219" alt="" />
      <i />
    </div>
  );
}
