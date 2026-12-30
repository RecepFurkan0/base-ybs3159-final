import { useSyncExternalStore } from "react";

const dinle = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};

/** Adres çubuğundaki #/yol. Sunucu ayarı gerektirmez, yenileyince aynı ekran açılır. */
export function useYol(): string {
  return useSyncExternalStore(dinle, () => window.location.hash.replace(/^#\/?/, ""));
}
