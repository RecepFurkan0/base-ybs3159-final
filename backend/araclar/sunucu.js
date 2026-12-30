// Yerel sunucu: site (/), CRM (/admin/) ve API (/api/) tek adreste. Yayında bu işi Vercel yapar.
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize, sep } from "node:path";
import { Readable } from "node:stream";
import { fileURLToPath } from "node:url";

const KOK = fileURLToPath(new URL("../..", import.meta.url));
const SITE = join(KOK, "website");
const CRM = join(KOK, "crm", "dist");
const PORT = Number(process.env.PORT) || 5504;
const UCLAR = ["reservations", "availability", "newsletter", "my-booking", "unsubscribe", "assistant", "contact", "session", "crm/data", "crm/live", "crm/bookings", "crm/messages", "crm/rewards", "crm/customers", "crm/notes", "crm/campaigns", "crm/mailings", "crm/tickets", "crm/assistant"];
const TURLER = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".avif": "image/avif", ".mp4": "video/mp4", ".webm": "video/webm", ".woff2": "font/woff2", ".ico": "image/x-icon" };

async function api(ad, req, res) {
  if (!UCLAR.includes(ad)) return yaz(res, 404, "Yok");
  const fn = (await import(`../api/${ad}.js`))[req.method];
  if (!fn) return yaz(res, 405, "Yöntem desteklenmiyor");
  const basliklar = new Headers();
  for (const [k, v] of Object.entries(req.headers)) if (!["x-real-ip", "x-forwarded-for"].includes(k)) basliklar.set(k, String(v));
  basliklar.set("x-real-ip", req.socket.remoteAddress ?? "yerel");
  const govdeVar = !["GET", "HEAD"].includes(req.method);
  const y = await fn(new Request(`http://${req.headers.host}${req.url}`, { method: req.method, headers: basliklar, ...(govdeVar && { body: Readable.toWeb(req), duplex: "half" }) }));
  res.writeHead(y.status, Object.fromEntries(y.headers));
  res.end(Buffer.from(await y.arrayBuffer()));
}

async function dosya(kok, yol, req, res) {
  let tam = normalize(join(kok, yol));
  if (!(tam + sep).startsWith(kok + sep)) return yaz(res, 404, "Yok");
  let b = await stat(tam).catch(() => null);
  if (b?.isDirectory()) b = await stat((tam = join(tam, "index.html"))).catch(() => null);
  if (!b) return yaz(res, 404, "Sayfa bulunamadı");
  const basliklar = { "content-type": TURLER[extname(tam).toLowerCase()] ?? "application/octet-stream", "cache-control": "no-cache", "accept-ranges": "bytes" };
  const aralik = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? "");
  if (aralik && Number(aralik[1]) < b.size) {
    const bas = Number(aralik[1]);
    const son = Math.min(b.size - 1, aralik[2] ? Number(aralik[2]) : b.size - 1);
    res.writeHead(206, { ...basliklar, "content-range": `bytes ${bas}-${son}/${b.size}`, "content-length": son - bas + 1 });
    return createReadStream(tam, { start: bas, end: son }).pipe(res);
  }
  res.writeHead(200, { ...basliklar, "content-length": b.size });
  createReadStream(tam).pipe(res);
}
const yaz = (res, durum, metin) => { res.writeHead(durum, { "content-type": "text/plain; charset=utf-8" }); res.end(metin); };

createServer(async (req, res) => {
  try {
    const yol = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (yol.startsWith("/api/")) return await api(yol.slice(5), req, res);
    if (yol === "/admin") { res.writeHead(308, { location: "/admin/" }); return res.end(); }
    if (yol.startsWith("/admin/")) return await dosya(CRM, yol.slice(7), req, res);
    return await dosya(SITE, yol.slice(1), req, res);
  } catch (e) {
    console.error(e);
    if (!res.headersSent) yaz(res, 500, "Sunucu hatası");
  }
}).listen(PORT, "127.0.0.1", () => console.log(`Site: http://localhost:${PORT}/  ·  CRM: http://localhost:${PORT}/admin/`));
