import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(__dirname, "../frontend/public");
const logoPath = path.join(publicDir, "logo.png");
const logoBase64 = fs.readFileSync(logoPath).toString("base64");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 128 128" width="128" height="128">
  <defs>
    <filter id="tabShadow" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="1.5" stdDeviation="2.5" flood-color="#000000" flood-opacity="0.15" />
    </filter>
  </defs>
  <!-- Fundo branco com cantos arredondados estilo app icon (Facebook / Apple) para contraste na aba do navegador -->
  <rect x="4" y="4" width="120" height="120" rx="28" ry="28" fill="#ffffff" stroke="#e2e8f0" stroke-width="2.5" filter="url(#tabShadow)"/>
  <!-- Logo Arqueatec centralizada com respiro visual equilibrado -->
  <image href="data:image/png;base64,${logoBase64}" x="12" y="24" width="104" height="80" preserveAspectRatio="xMidYMid meet"/>
</svg>`;

fs.writeFileSync(path.join(publicDir, "favicon.svg"), svg, "utf-8");
console.log("favicon.svg criado com sucesso em", path.join(publicDir, "favicon.svg"));
