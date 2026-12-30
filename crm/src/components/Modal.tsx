import { useEffect, useId, useRef, type ReactNode } from "react";

interface Ozellikler {
  acik: boolean;
  baslik: string;
  /** Sağdan açılan, ekran boyu panel; "saydam" arkadaki sahneyi karartmaz */
  yan?: boolean | "saydam";
  kapat: () => void;
  children: ReactNode;
}

/** Tarayıcının <dialog> öğesi: odak içeride kalır, Esc kapatır, odak açan düğmeye döner. */
export function Modal({ acik, baslik, yan, kapat, children }: Ozellikler) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (acik && !d.open) d.showModal();
    if (!acik && d.open) d.close();
  }, [acik]);

  return (
    <dialog ref={ref} className={yan === "saydam" ? "modal modal--yan modal--saydam" : yan ? "modal modal--yan" : "modal"} aria-labelledby={id} onClose={kapat}>
      <header className="modal__ust">
        <h2 id={id}>{baslik}</h2>
        <button type="button" className="dugme dugme--ikincil" onClick={() => ref.current?.close()}>
          Kapat
        </button>
      </header>
      {children}
    </dialog>
  );
}
