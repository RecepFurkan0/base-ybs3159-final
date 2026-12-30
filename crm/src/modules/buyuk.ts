/** İlk harfi Türkçe kurala göre büyütür: "iptal" → "İptal". Instagram özel ad olduğu için noktasız kalır. */
export const buyuk = (s: string) => (s === "instagram" ? "Instagram" : s.charAt(0).toLocaleUpperCase("tr-TR") + s.slice(1));
