// Stamp the worker with this build and precache the same assets as the HTML.
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
const id = readFileSync(".next/BUILD_ID", "utf8");
const files = readdirSync(".next/static", { recursive: true })
  .filter((f) => /\.(js|css|woff2)$/.test(f))
  .map((f) => "/_next/static/" + f.replaceAll("\\", "/"));
const assets = [
  "/",
  ...readdirSync("public")
    .filter((n) => n !== "sw.js")
    .map((n) => "/" + n),
  ...files,
];
const worker = readFileSync("scripts/worker.js", "utf8");
writeFileSync(
  "public/sw.js",
  "const CACHE=" +
    JSON.stringify("bloom-" + id) +
    ", ASSETS=" +
    JSON.stringify(assets) +
    ";\n" +
    worker,
);
