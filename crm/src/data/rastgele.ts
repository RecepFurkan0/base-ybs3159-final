/** Seed'li rastgele sayı: aynı seed her zaman aynı diziyi verir (mulberry32). */
export class Rastgele {
  private durum: number;

  /** Her konu kendi dizisini kullanır; birine ekleme yapmak ötekileri değiştirmez. */
  constructor(seed: number, konu: string) {
    let h = seed >>> 0;
    for (const c of konu) h = Math.imul(h ^ c.codePointAt(0)!, 16777619) >>> 0;
    this.durum = h;
  }
  /** 0 (dahil) ile 1 (hariç) arası */
  sayi(): number {
    this.durum = (this.durum + 0x6d2b79f5) >>> 0;
    let t = this.durum;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  /** İki uç dahil tamsayı */
  tam(en_az: number, en_cok: number): number {
    return en_az + Math.floor(this.sayi() * (en_cok - en_az + 1));
  }
  olasi(p: number): boolean {
    return this.sayi() < p;
  }
  sec<T>(liste: readonly T[]): T {
    return liste[Math.floor(this.sayi() * liste.length)]!;
  }
  agirlikli<T>(secenekler: readonly (readonly [T, number])[]): T {
    let r = this.sayi() * secenekler.reduce((t, [, a]) => t + a, 0);
    for (const [deger, agirlik] of secenekler) {
      r -= agirlik;
      if (r < 0) return deger;
    }
    return secenekler[secenekler.length - 1]![0];
  }
}
