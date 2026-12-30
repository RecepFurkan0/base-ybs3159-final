// Rastgele bir CRM parolası üretir. Parolayı sakla, özetini .env dosyasına ya da Vercel ayarlarına yaz.
// Kullanım: npm run parola -- <rol>   (sahip, vardiya, pazarlama, demo; boşsa sahip)
import { randomBytes } from "node:crypto";
import { parolaOzeti } from "../lib/oturum.js";
import { ROLLER } from "../lib/roller.js";

const rol = process.argv[2] ?? "sahip";
if (!Object.hasOwn(ROLLER, rol)) {
  console.error(`Bilinmeyen rol: ${rol}. Roller: ${Object.keys(ROLLER).join(", ")}`);
  process.exit(1);
}
const parola = randomBytes(12).toString("base64url");
console.log(`Rol: ${rol}\nParola (${rol === "demo" ? "README'ye yazılacak, herkese açık" : "kimseyle paylaşma, bir yere not al"}): ${parola}\n${ROLLER[rol].ortam}_PASSWORD_HASH=${parolaOzeti(parola)}`);
