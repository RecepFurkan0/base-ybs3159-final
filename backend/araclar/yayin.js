// Vercel yayın paketini kurar: npm run yayin-paketi -> ../yayin
// Site + derlenmiş CRM "public" altına, sunucu tek fonksiyona (api/giris.js) girer:
// ücretsiz Vercel planı yayın başına en çok 12 fonksiyona izin verir, sunucuda 13 uç var.
// .env, .veri ve kaynak görseller pakete hiç girmez.
import { cp, mkdir, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const KOK = fileURLToPath(new URL("../..", import.meta.url));
const HEDEF = join(KOK, "yayin");
const SUNUCU = join(KOK, "backend");
const SITE = join(KOK, "website");

await stat(join(KOK, "crm", "dist", "index.html")).catch(() => { throw new Error("Önce crm klasöründe npm run build çalıştır."); });
// .vercel (proje bağlantısı) korunur, kalanı baştan yazılır
for (const ad of ["public", "api", "uclar", "lib", "ai-app"]) await rm(join(HEDEF, ad), { recursive: true, force: true });
await mkdir(join(HEDEF, "public"), { recursive: true });
await mkdir(join(HEDEF, "api"), { recursive: true });

for (const ad of await readdir(SITE)) {
  if (ad.endsWith(".html") || ["assets", "css", "js", "en"].includes(ad)) await cp(join(SITE, ad), join(HEDEF, "public", ad), { recursive: true });
}
await cp(join(KOK, "crm", "dist"), join(HEDEF, "public", "admin"), { recursive: true });
await cp(join(SUNUCU, "api"), join(HEDEF, "uclar"), { recursive: true });
await cp(join(SUNUCU, "lib"), join(HEDEF, "lib"), { recursive: true });
for (const ad of ["knowledge", "prompts"]) await cp(join(KOK, "ai-app", ad), join(HEDEF, "ai-app", ad), { recursive: true });

// Asistan bilgi dosyaları pakette bir üst klasörde durur
const asistan = join(HEDEF, "lib", "asistan.js");
const metin = await readFile(asistan, "utf8");
if (!metin.includes("`../../ai-app/")) throw new Error("lib/asistan.js içinde bilgi dosyası yolu bulunamadı.");
await writeFile(asistan, metin.replace("`../../ai-app/", "`../ai-app/"));

const uclar = (await readdir(join(HEDEF, "uclar"), { recursive: true })).filter((a) => a.endsWith(".js")).map((a) => a.replaceAll("\\", "/").slice(0, -3)).sort();
await writeFile(join(HEDEF, "api", "giris.js"), `// Otomatik üretildi: backend/araclar/yayin.js
const UCLAR = {
${uclar.map((a) => `  ${JSON.stringify(a)}: () => import("../uclar/${a}.js"),`).join("\n")}
};
const cevap = (durum, hata) => Response.json({ hata }, { status: durum, headers: { "cache-control": "no-store" } });
async function calistir(istek) {
  const ad = new URL(istek.url).searchParams.get("yol") ?? "";
  if (!Object.hasOwn(UCLAR, ad)) return cevap(404, "Yok");
  const fn = (await UCLAR[ad]())[istek.method];
  return fn ? fn(istek) : cevap(405, "Yöntem desteklenmiyor");
}
export { calistir as GET, calistir as POST, calistir as PATCH, calistir as DELETE };
`);

const { dependencies } = JSON.parse(await readFile(join(SUNUCU, "package.json"), "utf8"));
const yaz = (ad, v) => writeFile(join(HEDEF, ad), JSON.stringify(v, null, 2) + "\n");
await yaz("package.json", { name: "base-yayin", version: "0.1.0", private: true, type: "module", engines: { node: "24.x" }, dependencies });
await yaz("vercel.json", {
  $schema: "https://openapi.vercel.sh/vercel.json",
  framework: null, buildCommand: "", outputDirectory: "public",
  // Veritabanı İrlanda'da: fonksiyon da Dublin'de çalışır
  regions: ["dub1"],
  functions: { "api/giris.js": { includeFiles: "ai-app/**", maxDuration: 60 } },
  redirects: [{ source: "/admin", destination: "/admin/", permanent: false }],
  rewrites: [{ source: "/api/:yol*", destination: "/api/giris?yol=:yol*" }],
  headers: [
    { source: "/(.*)", headers: [{ key: "X-Content-Type-Options", value: "nosniff" }, { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }] },
    { source: "/admin/(.*)", headers: [{ key: "X-Robots-Tag", value: "noindex" }, { key: "X-Frame-Options", value: "DENY" }] },
  ],
});
await writeFile(join(HEDEF, ".vercelignore"), ".env*\n.veri\nnode_modules\n");

let boy = 0, adet = 0;
for (const d of await readdir(HEDEF, { recursive: true, withFileTypes: true })) {
  if (!d.isFile() || relative(HEDEF, d.parentPath).startsWith("node_modules")) continue;
  if (d.name.startsWith(".env")) throw new Error(`Pakette gizli dosya var: ${d.name}`);
  boy += (await stat(join(d.parentPath, d.name))).size; adet++;
}
console.log(`yayin hazır: ${adet} dosya, ${(boy / 1e6).toFixed(1)} MB, ${uclar.length} uç tek fonksiyonda.`);
