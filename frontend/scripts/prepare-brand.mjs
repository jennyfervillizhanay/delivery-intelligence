import { URL } from "node:url";
import { readFile, mkdir, writeFile } from "node:fs/promises";
const target = new URL("../public/brand/", import.meta.url);
const svg = await readFile(
  new URL("../../backend/app/assets/symbol.svg", import.meta.url),
  "utf8",
);
await mkdir(target, { recursive: true });
for (const [theme, navy, blue] of [
  ["light", "#091B40", "#1768D9"],
  ["dark", "#F1F5FC", "#72B5FA"],
  ["mono", "#091B40", "#091B40"],
]) {
  const themed = svg.replaceAll("#091B40", navy).replaceAll("#1768D9", blue);
  await writeFile(new URL(`symbol-${theme}.svg`, target), themed);
  const paths = themed.match(/<path[^>]+\/>/g).join("");
  await writeFile(
    new URL(`logo-${theme}.svg`, target),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 202" role="img" aria-label="Delivery Intelligence">${paths}<text x="374" y="122" fill="${navy}" font-family="Arial, sans-serif" font-size="84" font-weight="700">Delivery Intelligence</text></svg>`,
  );
}
await writeFile(new URL("symbol.svg", target), svg);
await writeFile(
  new URL("favicon.svg", target),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 -64 370 330"><rect x="-20" y="-64" width="370" height="330" rx="64" fill="#F4F7FB"/>${svg.match(/<path[^>]+\/>/g).join("")}</svg>`,
);
await writeFile(
  new URL("app-icon.svg", target),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-60 -124 450 450"><rect x="-60" y="-124" width="450" height="450" rx="88" fill="#F4F7FB"/>${svg.match(/<path[^>]+\/>/g).join("")}</svg>`,
);
