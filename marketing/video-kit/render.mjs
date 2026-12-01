#!/usr/bin/env node
// Renders one reel from a JSON file.
//
//   node render.mjs examples/homemove-cost.json out/homemove.mp4
//   node render.mjs reel.json out/reel.mp4 --preview      half size, quick look
//
// Environment:
//   MOTA_ASSETS   folder with the site's assets (default ../mota.africa/assets): app screenshots,
//                 truck photos and logos are copied into public/img before rendering.
//   CHROME_PATH   use this Chrome/Chromium instead of downloading one.
//   CONCURRENCY   parallel frames (default 2; use 1 on small machines).
// Also writes <out>.jpg, a cover image taken from the hook, for email thumbnails.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";

const here = path.dirname(fileURLToPath(import.meta.url));
const [, , propsFile, outFile = "out/reel.mp4", ...flags] = process.argv;
if (!propsFile) { console.error("Usage: node render.mjs <reel.json> [out.mp4] [--preview]"); process.exit(1); }
const preview = flags.includes("--preview");

// 1. Images from the website repo.
// Inside the mota.africa repo the site's assets are two folders up.
const assets = path.resolve(process.env.MOTA_ASSETS || [path.join(here, "..", "..", "assets"), path.join(here, "..", "mota.africa", "assets")].find((p) => fs.existsSync(p)) || "assets");
const img = path.join(here, "public", "img");
fs.mkdirSync(img, { recursive: true });
for (const item of ["app", "homemove", "mota-logo.png", "mota-logo-black.png", "Moto-Taxi.jpg", "whitecar.jpeg", "s3.png"]) {
  const from = path.join(assets, item);
  if (fs.existsSync(from)) fs.cpSync(from, path.join(img, item), { recursive: true });
}
// 2. Music and sound effects (generated, original).
if (!fs.existsSync(path.join(here, "public", "audio", "beat-amapiano.wav"))) {
  console.log("Making audio…");
  (await import("node:child_process")).execFileSync("python3", [path.join(here, "audio", "make_audio.py")], { stdio: "inherit" });
}

const inputProps = JSON.parse(fs.readFileSync(propsFile, "utf8"));
// Logo for this reel: MOTA (rides, drivers) or MOTA HomeMove. White version on the red end card,
// full-colour version on the white badge in the corner.
// No "brand" in the JSON: a file name with "homemove" (e.g. v3-en-homemove.json) means HomeMove.
const brand = (inputProps.brand || (/homemove/i.test(path.basename(propsFile)) ? "homemove" : "mota")) === "homemove" ? "homemove" : "mota";
// HomeMove reels always send people to the website, not the web app.
if (brand === "homemove") for (const s of inputProps.scenes) if (s.type === "cta" && /motaapp\.tiangroupinv\.rw/.test(s.url || "")) s.url = "mota.tiangroupinv.rw";
console.log(`logo: ${brand}`);
fs.copyFileSync(path.join(here, "brand", `${brand}-white.png`), path.join(img, "brand-cta.png"));
fs.copyFileSync(path.join(here, "brand", `${brand}-color.png`), path.join(img, "brand-mark.png"));
for (const s of inputProps.scenes) {
  if (s.image && !fs.existsSync(path.join(img, s.image))) throw new Error(`Missing image public/img/${s.image}`);
}

const serveUrl = await bundle({ entryPoint: path.join(here, "src", "index.ts"), publicDir: path.join(here, "public") });
const browserExecutable = process.env.CHROME_PATH || null;
const composition = await selectComposition({ serveUrl, id: "MotaReel", inputProps, browserExecutable });
fs.mkdirSync(path.dirname(path.resolve(outFile)), { recursive: true });

let last = -1;
await renderMedia({
  composition,
  serveUrl,
  codec: "h264",
  crf: preview ? 28 : 18,
  pixelFormat: "yuv420p",
  audioCodec: "aac",
  audioBitrate: "192k",
  outputLocation: outFile,
  inputProps,
  scale: preview ? 0.5 : 1,
  concurrency: Number(process.env.CONCURRENCY) || 2,
  browserExecutable,
  chromiumOptions: { gl: "swangle" },
  onProgress: ({ progress }) => { const p = Math.floor(progress * 10); if (p !== last) { last = p; console.log(`rendering ${p * 10}%`); } },
});
await renderStill({ composition, serveUrl, output: outFile.replace(/\.mp4$/, ".jpg"), frame: Math.min(composition.durationInFrames - 1, 40), inputProps, imageFormat: "jpeg", jpegQuality: 85, scale: 0.5, browserExecutable });
console.log(`done: ${outFile} (${(composition.durationInFrames / composition.fps).toFixed(1)} s)`);
