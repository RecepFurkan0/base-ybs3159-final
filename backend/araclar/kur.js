// Bilgisayarda çalışmak için .env dosyasını hazırlar. Var olan dosyaya dokunmaz.
import { randomBytes } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parolaOzeti } from "../lib/oturum.js";

const yol = fileURLToPath(new URL("../.env", import.meta.url));
if (existsSync(yol)) {
  console.log(".env zaten var; değiştirilmedi.");
} else {
  const parola = randomBytes(12).toString("base64url");
  writeFileSync(yol, `# Yalnız bu bilgisayar için. GitHub'a yüklenmez.
DATABASE_URL=

# Yerel CRM girişi. Yerel parola: ${parola}
ADMIN_EMAIL=yonetici@base.test
ADMIN_PASSWORD_HASH=${parolaOzeti(parola)}

SESSION_SECRET=${randomBytes(32).toString("hex")}

RESEND_API_KEY=
MAIL_FROM=
MAIL_TO=
`);
  console.log(".env yazıldı. Giriş bilgisi dosyanın içinde.");
}
