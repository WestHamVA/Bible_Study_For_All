#!/usr/bin/env node
/**
 * Zero-dependency CLI to bump or verify all version touchpoints across
 * Bible Study For All.
 *
 * Usage:
 *   node scripts/bump_version.mjs <X.Y.Z> [--user-facing=true|false]
 *   node scripts/bump_version.mjs --check
 *   node scripts/bump_version.mjs --help
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");

const FILES = {
  sw: path.join(ROOT_DIR, "bible_study_for_all_git_starter/sw.js"),
  releaseJson: path.join(ROOT_DIR, "bible_study_for_all_git_starter/data/release.json"),
  indexHtml: path.join(ROOT_DIR, "bible_study_for_all_git_starter/index.html"),
  shellRouter: path.join(ROOT_DIR, "bible_study_for_all_git_starter/assets/js/shell-router.js"),
  shellSync: path.join(ROOT_DIR, "bible_study_for_all_git_starter/assets/js/shell-sync.js"),
  smokeTest: path.join(ROOT_DIR, "tests/ci/smoke_test.mjs")
};

const SEMVER_RE = /^\d+\.\d+\.\d+$/;
const ANY_VER = String.raw`\d+\.\d+\.\d+`;
const ANY_DASH_VER = String.raw`\d+-\d+-\d+`;

function printHelp() {
  console.log(`Usage:
  node scripts/bump_version.mjs <X.Y.Z> [--user-facing=true|false]
      Updates all version touchpoints across the repo in one sweep.

  node scripts/bump_version.mjs --check
      Reads version from bible_study_for_all_git_starter/data/release.json
      and verifies ALL touchpoints match it (exit 0 on match, non-zero otherwise).

  node scripts/bump_version.mjs --help
      Show this help message.

Touchpoints:
  - bible_study_for_all_git_starter/sw.js (CACHE_NAME = 'bsfa-vX-Y-Z')
  - bible_study_for_all_git_starter/data/release.json ("version": "X.Y.Z", optional "userFacing")
  - bible_study_for_all_git_starter/index.html (#app-ver-tag, #left-nav-ver-btn, #bsfa-more-lbl-updates, .bsfa-more-version-foot, #bsfa-ag-badge)
  - bible_study_for_all_git_starter/assets/js/shell-router.js (moreUpdates KM/EM, GUIDE · vX.Y.Z)
  - bible_study_for_all_git_starter/assets/js/shell-sync.js (openWhatsNewSheet fallback version string)
  - tests/ci/smoke_test.mjs (MOCK_RELEASE.version)`);
}

function rel(filePath) {
  return path.relative(ROOT_DIR, filePath);
}

function readText(filePath) {
  return fs.readFileSync(filePath, "utf8");
}

function writeText(filePath, content) {
  fs.writeFileSync(filePath, content, "utf8");
}

function toDashVersion(ver) {
  return ver.replace(/\./g, "-");
}

function buildRules(expectedVer) {
  const dashVer = toDashVersion(expectedVer);
  return [
    {
      file: FILES.sw,
      label: "sw.js CACHE_NAME",
      regex: new RegExp(`(const\\s+CACHE_NAME\\s*=\\s*['"]bsfa-v)(${ANY_DASH_VER})(['"];?)`),
      expected: dashVer,
      format: (m, p1, _p2, p3) => `${p1}${dashVer}${p3}`
    },
    {
      file: FILES.indexHtml,
      label: "index.html #app-ver-tag",
      regex: new RegExp(`(id=["']app-ver-tag["'][^>]*>v)(${ANY_VER})(</span>)`),
      expected: expectedVer,
      format: (m, p1, _p2, p3) => `${p1}${expectedVer}${p3}`
    },
    {
      file: FILES.indexHtml,
      label: "index.html #left-nav-ver-btn",
      regex: new RegExp(`(id=["']left-nav-ver-btn["'][^>]*>Bible Study For All · v)(${ANY_VER})(</div>)`),
      expected: expectedVer,
      format: (m, p1, _p2, p3) => `${p1}${expectedVer}${p3}`
    },
    {
      file: FILES.indexHtml,
      label: "index.html #bsfa-more-lbl-updates",
      regex: new RegExp(`(id=["']bsfa-more-lbl-updates["'][^>]*>[^<]*\\(v)(${ANY_VER})(\\)</span>)`),
      expected: expectedVer,
      format: (m, p1, _p2, p3) => `${p1}${expectedVer}${p3}`
    },
    {
      file: FILES.indexHtml,
      label: "index.html .bsfa-more-version-foot",
      regex: new RegExp(`(class=["']bsfa-more-version-foot["'][^>]*>Bible Study For All · v)(${ANY_VER})(</p>)`),
      expected: expectedVer,
      format: (m, p1, _p2, p3) => `${p1}${expectedVer}${p3}`
    },
    {
      file: FILES.indexHtml,
      label: "index.html #bsfa-ag-badge",
      regex: new RegExp(`(id=["']bsfa-ag-badge["'][^>]*>GUIDE · v)(${ANY_VER})(</span>)`),
      expected: expectedVer,
      format: (m, p1, _p2, p3) => `${p1}${expectedVer}${p3}`
    },
    {
      file: FILES.shellRouter,
      label: "shell-router.js moreUpdates (KM)",
      regex: new RegExp(`(moreUpdates:\\s*'업데이트 소식 \\(v)(${ANY_VER})(\\)',)`),
      expected: expectedVer,
      format: (m, p1, _p2, p3) => `${p1}${expectedVer}${p3}`
    },
    {
      file: FILES.shellRouter,
      label: "shell-router.js moreUpdates (EM)",
      regex: new RegExp(`(moreUpdates:\\s*"What's New \\(v)(${ANY_VER})(\\)",)`),
      expected: expectedVer,
      format: (m, p1, _p2, p3) => `${p1}${expectedVer}${p3}`
    },
    {
      file: FILES.shellRouter,
      label: "shell-router.js bsfa-ag-badge",
      regex: new RegExp(`(setText\\('bsfa-ag-badge',\\s*'GUIDE · v)(${ANY_VER})('\\);)`),
      expected: expectedVer,
      format: (m, p1, _p2, p3) => `${p1}${expectedVer}${p3}`
    },
    {
      file: FILES.shellSync,
      label: "shell-sync.js openWhatsNewSheet fallback version",
      regex: new RegExp(`(window\\.__bsfaLatestRelease\\s*\\|\\|\\s*\\{[\\s\\S]*?version:\\s*['"])(${ANY_VER})(['"])`),
      expected: expectedVer,
      format: (m, p1, _p2, p3) => `${p1}${expectedVer}${p3}`
    },
    {
      file: FILES.shellSync,
      label: "shell-sync.js openWhatsNewSheet cleanVer fallback",
      regex: new RegExp(`(String\\(rel\\.version\\s*\\|\\|\\s*['"])(${ANY_VER})(['"]\\))`),
      expected: expectedVer,
      format: (m, p1, _p2, p3) => `${p1}${expectedVer}${p3}`
    },
    {
      file: FILES.smokeTest,
      label: "smoke_test.mjs MOCK_RELEASE.version",
      regex: new RegExp(`(const\\s+MOCK_RELEASE\\s*=\\s*\\{\\s*version:\\s*["'])(${ANY_VER})(["'])`),
      expected: expectedVer,
      format: (m, p1, _p2, p3) => `${p1}${expectedVer}${p3}`
    }
  ];
}

function runCheck() {
  const release = JSON.parse(readText(FILES.releaseJson));
  const targetVer = String(release.version || "").replace(/^v/i, "");
  if (!SEMVER_RE.test(targetVer)) {
    console.error(`ERROR: Invalid version "${release.version}" in ${rel(FILES.releaseJson)}`);
    process.exit(1);
  }

  const rules = buildRules(targetVer);
  const fileCache = new Map();
  const mismatches = [];

  for (const rule of rules) {
    if (!fileCache.has(rule.file)) {
      if (!fs.existsSync(rule.file)) {
        mismatches.push(`${rule.label}: file missing (${rel(rule.file)})`);
        continue;
      }
      fileCache.set(rule.file, readText(rule.file));
    }
    const text = fileCache.get(rule.file);
    const match = text.match(rule.regex);
    if (!match) {
      mismatches.push(`${rule.label}: pattern not found in ${rel(rule.file)}`);
    } else if (match[2] !== rule.expected) {
      mismatches.push(`${rule.label}: found "${match[2]}", expected "${rule.expected}" (${rel(rule.file)})`);
    }
  }

  // v0.2.9: Verify zero stale ?v=X.Y.Z asset query strings in index.html and sw.js
  for (const fp of [FILES.indexHtml, FILES.sw]) {
    const txt = fileCache.get(fp) || readText(fp);
    const stale = [...txt.matchAll(new RegExp(`\\?v=(${ANY_VER})`, "g"))].filter((m) => m[1] !== targetVer);
    if (stale.length > 0) {
      mismatches.push(`${rel(fp)}: ${stale.length} stale ?v= asset string(s) (found "${stale[0][1]}", expected "${targetVer}")`);
    }
  }

  if (mismatches.length > 0) {
    console.error(`FAIL: Version mismatch detected (release.json = ${targetVer}):`);
    for (const m of mismatches) {
      console.error(`  - ${m}`);
    }
    process.exit(1);
  }

  console.log(`OK: All ${rules.length + 1} version touchpoints match ${targetVer}.`);
  process.exit(0);
}

function runBump(targetVer, userFacingOpt) {
  if (!SEMVER_RE.test(targetVer)) {
    console.error(`ERROR: Version must match X.Y.Z (got "${targetVer}").`);
    process.exit(1);
  }

  // Update release.json
  const release = JSON.parse(readText(FILES.releaseJson));
  const prevVer = release.version;
  release.version = targetVer;
  if (typeof userFacingOpt === "boolean") {
    release.userFacing = userFacingOpt;
  }
  writeText(FILES.releaseJson, `${JSON.stringify(release, null, 2)}\n`);
  console.log(`Updated ${rel(FILES.releaseJson)}: ${prevVer} -> ${targetVer}${typeof userFacingOpt === "boolean" ? ` (userFacing=${userFacingOpt})` : ""}`);

  const rules = buildRules(targetVer);
  const byFile = new Map();
  for (const rule of rules) {
    if (!byFile.has(rule.file)) byFile.set(rule.file, []);
    byFile.get(rule.file).push(rule);
  }

  const missingPatterns = [];
  for (const [filePath, fileRules] of byFile.entries()) {
    let text = readText(filePath);
    let updatedCount = 0;
    for (const rule of fileRules) {
      if (!rule.regex.test(text)) {
        missingPatterns.push(`${rule.label} (${rel(filePath)})`);
        continue;
      }
      text = text.replace(rule.regex, rule.format);
      updatedCount += 1;
    }
    writeText(filePath, text);
    console.log(`Updated ${rel(filePath)}: ${updatedCount}/${fileRules.length} touchpoint(s)`);
  }

  if (missingPatterns.length > 0) {
    console.error("WARNING: Some touchpoint patterns were not found:");
    for (const p of missingPatterns) {
      console.error(`  - ${p}`);
    }
    process.exit(1);
  }

  // v0.2.9: Also sync all ?v=X.Y.Z cache-busting query strings in index.html and sw.js
  for (const fp of [FILES.indexHtml, FILES.sw]) {
    let txt = readText(fp);
    const re = new RegExp(`(\\?v=)(${ANY_VER})`, "g");
    let count = 0;
    txt = txt.replace(re, (_m, p1) => { count += 1; return `${p1}${targetVer}`; });
    writeText(fp, txt);
    console.log(`Synced ${rel(fp)}: ${count} ?v= cache-bust string(s) -> ?v=${targetVer}`);
  }

  console.log(`Done. Bumped all touchpoints to v${targetVer}.`);
}

function main() {
  const args = process.argv.slice(2);
  if (args.length === 0 || args.includes("--help") || args.includes("-h")) {
    printHelp();
    process.exit(0);
  }

  if (args.includes("--check")) {
    runCheck();
    return;
  }

  const versionArg = args.find((a) => !a.startsWith("--"));
  if (!versionArg) {
    console.error("ERROR: Missing version argument <X.Y.Z> or --check.");
    printHelp();
    process.exit(1);
  }

  let userFacingOpt;
  const ufArg = args.find((a) => a.startsWith("--user-facing="));
  if (ufArg) {
    const rawVal = ufArg.split("=")[1];
    if (rawVal === "true") userFacingOpt = true;
    else if (rawVal === "false") userFacingOpt = false;
    else {
      console.error(`ERROR: Invalid --user-facing value "${rawVal}". Expected true or false.`);
      process.exit(1);
    }
  }

  const cleanVer = versionArg.replace(/^v/i, "");
  runBump(cleanVer, userFacingOpt);
}

main();
