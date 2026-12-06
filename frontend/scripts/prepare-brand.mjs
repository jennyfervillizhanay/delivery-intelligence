import { URL } from "node:url";
import { readFile, mkdir, writeFile } from "node:fs/promises";
const master = new URL("../../backend/app/assets/symbol.svg", import.meta.url);
const target = new URL("../public/brand/", import.meta.url);
const svg = await readFile(master, "utf8");
await mkdir(target, { recursive: true });
await writeFile(new URL("symbol.svg", target), svg);
for (const [theme, color] of [
  ["light", "#202326"],
  ["dark", "#F4F2EE"],
])
  await writeFile(
    new URL("logo-" + theme + ".svg", target),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 345 72"><image href="symbol.svg" width="66" height="72"/><text x="80" y="29" fill="${color}" font-family="Manrope,sans-serif" font-size="24" font-weight="600">Delivery</text><text x="80" y="57" fill="${color}" font-family="Manrope,sans-serif" font-size="24" font-weight="600">Intelligence</text></svg>`,
  );
await writeFile(new URL("app-icon.svg", target), svg);
