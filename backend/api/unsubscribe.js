import { uc } from "../lib/istek.js";
import { listedenCik } from "../lib/kampanya-posta.js";

const sayfa = (baslik, icerik, durum = 200) => new Response(`<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${baslik} | BASE</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#1a1210;color:#ead8bf;font:1.0625rem/1.6 system-ui,sans-serif}main{max-width:28rem;padding:2rem}h1{font-size:2rem;line-height:1.1}button{font:inherit;font-weight:600;min-height:48px;padding:0 1.5rem;border:0;border-radius:6px;background:#ead8bf;color:#1a1210;cursor:pointer}a{color:#ead8bf}:focus-visible{outline:3px solid #ead8bf;outline-offset:3px}</style></head>
<body><main><h1>${baslik}</h1>${icerik}</main></body></html>`, { status: durum, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "referrer-policy": "no-referrer" } });

// Bağlantıyı açmak tek başına listeden çıkarmaz: posta programları bağlantıları kendiliğinden açabiliyor
export const GET = () => sayfa("Listeden çık", `<p>BASE'ten kampanya ve haber e-postası almayı bırakmak için onayla. Rezervasyonların etkilenmez.</p><form method="post"><button type="submit">Listeden çık</button></form>`);

export const POST = uc(async (istek) => (await listedenCik(new URL(istek.url).searchParams.get("kod")))
  ? sayfa("Listeden çıktın.", `<p>Sana artık kampanya e-postası göndermeyeceğiz.</p><p><a href="/">BASE'e dön</a></p>`)
  : sayfa("Bağlantı geçersiz", `<p>Bu bağlantı eksik ya da artık geçerli değil. <a href="/iletisim.html">Bize yaz</a>, seni listeden çıkaralım.</p>`, 404));
