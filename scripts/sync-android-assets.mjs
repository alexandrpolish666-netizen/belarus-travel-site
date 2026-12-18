import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const TARGET = path.join(ROOT, "android", "app", "src", "main", "assets", "www");

const FILES_TO_COPY = [
  "index.html",
  "manifest.webmanifest",
  "sw.js",
  "icon.svg",
  "apple-touch-icon.png",
  "pwa-192x192.png",
  "pwa-512x512.png",
  "pwa-maskable-512x512.png",
  "belarus-fallback.svg",
  "alisa-avatar.jpg",
  "alisa-avatar.png",
  "guide.css",
  "bison-guide.css",
  "i18n.css",
  "telegram-miniapp.css",
  "travel-enhancements.css",
  "travel-companion-ui.css",
  "app-enhancements.css",
  "site-polish.css",
  "route-geometries.js",
  "real-road-routing.js",
  "image-config.js",
  "i18n-dicts.js",
  "i18n-data.js",
  "i18n.js",
  "alice-ai.js",
  "tts-hydrogen.js",
  "voice-tts.js",
  "guide.js",
  "bison-guide.js",
  "telegram-miniapp.js",
  "travel-enhancements.js",
  "travel-companion-ui.js",
  "app-enhancements.js",
  "pwa-install.js",
];

const DIRS_TO_COPY = ["postcards", "archive", "audio", "models"];

function copyDirRecursive(srcDir, dstDir) {
  if (!fs.existsSync(srcDir)) return 0;
  fs.mkdirSync(dstDir, { recursive: true });
  let count = 0;
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const s = path.join(srcDir, entry.name);
    const d = path.join(dstDir, entry.name);
    if (entry.isDirectory()) {
      count += copyDirRecursive(s, d);
    } else if (entry.isFile()) {
      fs.copyFileSync(s, d);
      count += 1;
    }
  }
  return count;
}

fs.rmSync(TARGET, { recursive: true, force: true });
fs.mkdirSync(TARGET, { recursive: true });

let copiedFiles = 0;
for (const file of FILES_TO_COPY) {
  const src = path.join(ROOT, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(TARGET, file));
    copiedFiles += 1;
  }
}

for (const dir of DIRS_TO_COPY) {
  copiedFiles += copyDirRecursive(path.join(ROOT, dir), path.join(TARGET, dir));
}

// Copy root mp3 narrations cleanly if present
for (const entry of fs.readdirSync(ROOT)) {
  if (entry.endsWith(".mp3")) {
    fs.copyFileSync(path.join(ROOT, entry), path.join(TARGET, entry));
    copiedFiles += 1;
  }
}

console.log(`Synced ${copiedFiles} files into ${path.relative(ROOT, TARGET)}`);
