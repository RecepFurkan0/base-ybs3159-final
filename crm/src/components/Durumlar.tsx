import type { ReactNode } from "react";

export function BosDurum({ baslik, children }: { baslik: string; children: ReactNode }) {
  return (
    <div className="durum">
      <p className="durum__baslik">{baslik}</p>
      <div className="durum__metin">{children}</div>
    </div>
  );
}

export function HataBildirimi({ baslik, children, tekrarDene }: { baslik: string; children: ReactNode; tekrarDene?: () => void }) {
  return (
    <div className="durum durum--hata" role="alert">
      <p className="durum__baslik">{baslik}</p>
      <div className="durum__metin">{children}</div>
      {tekrarDene && (
        <button type="button" className="dugme dugme--ikincil" onClick={tekrarDene}>
          Tekrar dene
        </button>
      )}
    </div>
  );
}

export function Yukleniyor({ metin = "Yükleniyor" }: { metin?: string }) {
  return (
    <div className="durum" role="status">
      <span className="yukleniyor" aria-hidden="true" />
      <p className="durum__metin">{metin}</p>
    </div>
  );
}
