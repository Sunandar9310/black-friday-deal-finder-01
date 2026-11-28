// Deal Beacon's hand-in program (Node 22, standard library only).
//
// The site lives in app/ beside this file: plain static files a browser opens
// with no build step and no network request, its 31 deals held in app/deals.js.
// screenshots/ holds real renders of the site in a browser. This program hands
// both in: it copies app/ and screenshots/ to /output and writes
// /output/dossier.json, the summary the judge reads (the screenshots, the
// first load's files and bytes, and the site's source), using the vendored
// make.fun library. Leave vendor/makefun-frontend.ts untouched: the scorer
// rebuilds the dossier with its own copy and requires a byte-for-byte match.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

// The scorer's own caps for what it accepts (see the kit's RULES.txt):
// 3 to 4 screenshots, each at most 256 KiB; app/ at most 993 files and
// directories and 16 MiB in all. Refusing loudly here beats shipping an
// entry the scorer would refuse.
const SHOT_MIN = 3;
const SHOT_MAX = 4;
const SHOT_MAX_BYTES = 262144;
const APP_MAX_FILES = 993;
const APP_MAX_BYTES = 16777216;
const DOSSIER_TEXT_MAX_BYTES = 163840;

const repoRoot = fileURLToPath(new URL(".", import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

function fail(message) {
  throw new Error(`deal-beacon hand-in refused: ${message}`);
}

function countTree(root) {
  let files = 0;
  let bytes = 0;
  for (const name of readdirSync(root, { withFileTypes: true })) {
    const path = join(root, name.name);
    if (name.isDirectory()) {
      const inner = countTree(path);
      files += inner.files + 1;
      bytes += inner.bytes;
    } else if (name.isFile()) {
      files += 1;
      bytes += statSync(path).size;
    } else {
      fail(`app/ holds a non-file entry: ${path}`);
    }
  }
  return { files, bytes };
}

function checkShots(dir) {
  if (!existsSync(dir)) fail("screenshots/ is missing");
  const names = readdirSync(dir)
    .filter((n) => !n.startsWith("."))
    .sort();
  if (names.length < SHOT_MIN || names.length > SHOT_MAX) {
    fail(`screenshots/ holds ${names.length} images, need ${SHOT_MIN} to ${SHOT_MAX}`);
  }
  for (const name of names) {
    if (!/^[A-Za-z0-9._-]{1,128}$/.test(name) || name.startsWith("-")) {
      fail(`screenshot name not allowed: ${name}`);
    }
    const size = statSync(join(dir, name)).size;
    if (size > SHOT_MAX_BYTES) fail(`screenshot ${name} is ${size} bytes, over ${SHOT_MAX_BYTES}`);
  }
  return names;
}

function handIn() {
  const appDir = join(repoRoot, "app");
  const shotDir = join(repoRoot, "screenshots");
  const appSize = countTree(appDir);
  if (appSize.files > APP_MAX_FILES) fail(`app/ holds ${appSize.files} entries, over ${APP_MAX_FILES}`);
  if (appSize.bytes > APP_MAX_BYTES) fail(`app/ is ${appSize.bytes} bytes, over ${APP_MAX_BYTES}`);
  const shots = checkShots(shotDir);

  mkdirSync(outputDir, { recursive: true });
  cpSync(appDir, join(outputDir, "app"), { recursive: true });
  mkdirSync(join(outputDir, "screenshots"), { recursive: true });
  cpSync(shotDir, join(outputDir, "screenshots"), { recursive: true });

  writeFileSync(
    join(outputDir, "dossier.json"),
    buildDossier(outputDir, {
      text_max_bytes: DOSSIER_TEXT_MAX_BYTES,
      screenshots: { max: SHOT_MAX, max_bytes: SHOT_MAX_BYTES },
      app_max_files: APP_MAX_FILES,
      app_max_bytes: APP_MAX_BYTES,
    }),
  );

  console.log(`handed in ${appSize.files} app files (${appSize.bytes} bytes) and ${shots.length} screenshots to ${outputDir}`);
}

handIn();
