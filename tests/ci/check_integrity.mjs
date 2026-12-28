import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = process.cwd();
const APP_DIR = path.join(ROOT, "bible_study_for_all_git_starter");
const INDEX_PATH = path.join(APP_DIR, "index.html");
const SW_PATH = path.join(APP_DIR, "sw.js");
const RELEASE_PATH = path.join(APP_DIR, "data", "release.json");
const SYNC_PATH = path.join(APP_DIR, "scripts", "sync_drive.py");
const ASSETS_DIR = path.join(APP_DIR, "assets");

const errors = [];

// 1. Markdown Fence Guard & Public-Repo PII / Secret Scan
const EXTS = new Set([".html", ".css", ".js", ".mjs", ".py", ".yml", ".yaml", ".json"]);
const SECRET_PATTERNS = [
  { name: "Google API key", re: /\bAIza[0-9A-Za-z_-]{35}\b/ },
  { name: "Private Key block", re: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
  { name: "GitHub PAT", re: /\b(?:ghp|github_pat)_[0-9A-Za-z_]{20,}\b/ },
  { name: "Personal Gmail address", re: /\b[a-zA-Z0-9._%+-]+@gmail\.com\b/i }
];

function walk(dir, callback) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === ".git" || entry.name === "node_modules" || entry.name === "data") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, callback);
    else callback(full);
  }
}

walk(ROOT, (full) => {
  const ext = path.extname(full);
  if (!EXTS.has(ext)) return;
  const rel = path.relative(ROOT, full);
  const content = fs.readFileSync(full, "utf8");
  if (ext !== ".json" && /^\s*```/m.test(content)) {
    errors.push(`Fence Guard: Stray markdown backticks found in ${rel}`);
  }
  for (const pat of SECRET_PATTERNS) {
    if (pat.re.test(content)) {
      errors.push(`PII/Secret Guard: Detected ${pat.name} in public repo file ${rel}`);
    }
  }
});

function isExternalRef(ref) {
  return /^(?:https?:|\/\/|data:|blob:|mailto:|tel:|#)/i.test(ref.trim());
}

function resolveAppAsset(ref) {
  const clean = ref.split("?")[0].split("#")[0].trim();
  if (!clean) return null;
  const rel = clean.replace(/^\/+/, "");
  return path.resolve(APP_DIR, rel);
}

function checkJsSyntax(filePath, label, forceModule = false) {
  const tryCheck = (targetPath) => {
    execFileSync(process.execPath, ["--check", targetPath], { stdio: "pipe" });
  };
  if (forceModule && path.extname(filePath).toLowerCase() !== ".mjs") {
    const tmpMjs = path.join(ROOT, `.tmp_esm_check_${process.pid}_${Date.now()}.mjs`);
    fs.copyFileSync(filePath, tmpMjs);
    try {
      tryCheck(tmpMjs);
      return;
    } catch (err) {
      errors.push(`JS Syntax Error (${label}): ${err.stderr?.toString() || err.message}`);
      return;
    } finally {
      if (fs.existsSync(tmpMjs)) fs.unlinkSync(tmpMjs);
    }
  }
  try {
    tryCheck(filePath);
  } catch (err) {
    const stderr = err.stderr?.toString() || err.message || "";
    const looksLikeEsm =
      path.extname(filePath).toLowerCase() === ".js" &&
      /(?:Unexpected token '(?:export|import)'|Cannot use import statement outside a module|To load an ES module)/i.test(
        stderr
      );
    if (looksLikeEsm) {
      checkJsSyntax(filePath, label, true);
      return;
    }
    errors.push(`JS Syntax Error (${label}): ${stderr}`);
  }
}

function checkCssIntegrity(filePath, label) {
  const css = fs.readFileSync(filePath, "utf8");
  if (!css.trim()) {
    errors.push(`CSS Integrity (${label}): Stylesheet is empty`);
    return;
  }
  const stripped = css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/"(?:\\.|[^"\\])*"/g, '""')
    .replace(/'(?:\\.|[^'\\])*'/g, "''");
  let depth = 0;
  for (const ch of stripped) {
    if (ch === "{") depth += 1;
    else if (ch === "}") {
      depth -= 1;
      if (depth < 0) {
        errors.push(`CSS Integrity (${label}): Unexpected closing brace "}"`);
        return;
      }
    }
  }
  if (depth !== 0) {
    errors.push(`CSS Integrity (${label}): Unbalanced braces (unclosed "{": ${depth})`);
  }
}

// 2. HTML, Inline JS & Referenced Local Static Assets Integrity Check
const html = fs.readFileSync(INDEX_PATH, "utf8");
const trimmed = html.trim();
if (!trimmed.toLowerCase().startsWith("<!doctype html>")) {
  errors.push("HTML Integrity: index.html must start with <!DOCTYPE html>");
}
if (!trimmed.toLowerCase().endsWith("</html>")) {
  errors.push("HTML Integrity: index.html has trailing content after </html>");
}

const checkedJsFiles = new Set();
const checkedCssFiles = new Set();
const frontendSources = [html];

const scriptMatches = [...html.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/gi)];
scriptMatches.forEach((match, idx) => {
  const attrs = match[1] || "";
  const code = match[2].trim();
  const isModule = /\btype\s*=\s*["']module["']/i.test(attrs);
  const srcMatch = attrs.match(/\bsrc\s*=\s*["']([^"']+)["']/i);
  if (srcMatch) {
    const rawSrc = srcMatch[1];
    if (!isExternalRef(rawSrc)) {
      const resolved = resolveAppAsset(rawSrc);
      if (!resolved || !fs.existsSync(resolved)) {
        errors.push(`Asset Integrity: index.html references missing script "${rawSrc}"`);
      } else {
        checkedJsFiles.add(resolved);
        checkJsSyntax(resolved, path.relative(ROOT, resolved), isModule);
        frontendSources.push(fs.readFileSync(resolved, "utf8"));
      }
    }
    return;
  }
  if (!code) return;
  const tmpExt = isModule ? ".mjs" : ".js";
  const tmpFile = path.join(ROOT, `.tmp_inline_script_${idx}${tmpExt}`);
  fs.writeFileSync(tmpFile, code, "utf8");
  try {
    checkJsSyntax(tmpFile, `inline script #${idx + 1}`, isModule);
  } finally {
    if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
  }
});

const linkMatches = [...html.matchAll(/<link\b([^>]+)>/gi)];
for (const match of linkMatches) {
  const attrs = match[1] || "";
  const isStylesheet = /\brel\s*=\s*["'][^"']*\bstylesheet\b[^"']*["']/i.test(attrs);
  if (!isStylesheet) continue;
  const hrefMatch = attrs.match(/\bhref\s*=\s*["']([^"']+)["']/i);
  if (!hrefMatch) continue;
  const rawHref = hrefMatch[1];
  if (isExternalRef(rawHref)) continue;
  const resolved = resolveAppAsset(rawHref);
  if (!resolved || !fs.existsSync(resolved)) {
    errors.push(`Asset Integrity: index.html references missing stylesheet "${rawHref}"`);
  } else {
    checkedCssFiles.add(resolved);
    checkCssIntegrity(resolved, path.relative(ROOT, resolved));
  }
}

walk(ASSETS_DIR, (full) => {
  const ext = path.extname(full).toLowerCase();
  if ((ext === ".js" || ext === ".mjs") && !checkedJsFiles.has(full)) {
    checkedJsFiles.add(full);
    checkJsSyntax(full, path.relative(ROOT, full));
    frontendSources.push(fs.readFileSync(full, "utf8"));
  } else if (ext === ".css" && !checkedCssFiles.has(full)) {
    checkedCssFiles.add(full);
    checkCssIntegrity(full, path.relative(ROOT, full));
  }
});

// 3. Service Worker Syntax, CORE_ASSETS & sw.js <-> data/release.json Parity Check
checkJsSyntax(SW_PATH, "sw.js");
const swCode = fs.readFileSync(SW_PATH, "utf8");
for (const m of swCode.matchAll(/['"](\.\/assets\/[^'"]+)['"]/g)) {
  const assetPath = resolveAppAsset(m[1]);
  if (!assetPath || !fs.existsSync(assetPath)) {
    errors.push(`SW Asset Integrity: sw.js references missing asset "${m[1]}"`);
  }
}

if (fs.existsSync(RELEASE_PATH)) {
  try {
    const relJson = JSON.parse(fs.readFileSync(RELEASE_PATH, "utf8"));
    const baseVer = String(relJson.version || "").split("+")[0].trim();
    const swMatch = swCode.match(/CACHE_NAME\s*=\s*['"]bsfa-v(\d+)-(\d+)-(\d+)['"]/);
    if (!swMatch) {
      errors.push("Version Parity: sw.js CACHE_NAME must follow bsfa-vX-Y-Z format");
    } else if (baseVer) {
      const swVer = `${swMatch[1]}.${swMatch[2]}.${swMatch[3]}`;
      if (swVer !== baseVer) {
        errors.push(`Version Parity: sw.js (${swVer}) does not match data/release.json (${baseVer})`);
      }
    }
  } catch (err) {
    errors.push(`Release JSON Integrity: Failed to parse data/release.json (${err.message})`);
  }
}

// 4. Schema Contract Check (frontend index.html + modular JS <-> sync_drive.py)
const combinedFrontend = frontendSources.join("\n");
const syncPy = fs.readFileSync(SYNC_PATH, "utf8");
for (const key of ["mainHtml", "leaderHtml"]) {
  if (!combinedFrontend.includes(key)) {
    errors.push(`Schema Contract: frontend (index.html + modular JS) does not reference "${key}"`);
  }
  if (!syncPy.includes(key)) {
    errors.push(`Schema Contract: sync_drive.py does not emit "${key}"`);
  }
}

// 5. Official NKRV Copyright & Zero-Committed-Bible-Text Hygiene Guard
const bibleJsText = fs.readFileSync(path.join(ASSETS_DIR, "js", "bible.js"), "utf8");
const shellSyncText = fs.readFileSync(path.join(ASSETS_DIR, "js", "shell-sync.js"), "utf8");
if (!bibleJsText.includes("대한성서공회") || !shellSyncText.includes("대한성서공회")) {
  errors.push("Copyright Hygiene: Mandatory (재)대한성서공회 NKRV copyright attribution missing in bible.js or shell-sync.js");
}
const kmBibleDir = path.join(APP_DIR, "data", "bible", "km");
if (fs.existsSync(kmBibleDir)) {
  const committedKm = fs.readdirSync(kmBibleDir).filter(f => f.endsWith(".json"));
  if (committedKm.length > 0) {
    for (const f of committedKm.slice(0, 3)) {
      const raw = fs.readFileSync(path.join(kmBibleDir, f), "utf8");
      if (raw.includes('"NKRV"')) {
        errors.push(`Copyright Hygiene: Copyrighted NKRV JSON (${f}) must never be committed to public git`);
        break;
      }
    }
  }
}

// 6. Version Touchpoint Parity Check (all 13 version touchpoints via scripts/bump_version.mjs --check)
const bumpVersionPath = path.resolve(ROOT, "scripts", "bump_version.mjs");
if (!fs.existsSync(bumpVersionPath)) {
  errors.push("Version Parity: Missing scripts/bump_version.mjs");
} else {
  try {
    execFileSync(process.execPath, [bumpVersionPath, "--check"], {
      encoding: "utf8",
      stdio: "pipe",
      cwd: ROOT
    });
  } catch (err) {
    const out = [err.stdout, err.stderr].filter(Boolean).join("\n").trim();
    errors.push(`Version Parity (bump_version.mjs --check failed):\n${out || err.message}`);
  }
}

// 7. v0.2.0 Platform & Asset Integrity Guards
const pianoSynthPath = path.join(ASSETS_DIR, "js", "piano-synth.js");
if (fs.existsSync(pianoSynthPath)) {
  errors.push("v0.2.0 Guard: Dead asset assets/js/piano-synth.js must not exist");
}

const icon512Path = path.join(APP_DIR, "icons", "icon-512.png");
if (!fs.existsSync(icon512Path)) {
  errors.push("v0.2.0 Guard: Missing icons/icon-512.png");
} else {
  const icon512Bytes = fs.statSync(icon512Path).size;
  if (icon512Bytes > 95 * 1024) {
    errors.push(`v0.2.0 Guard: icons/icon-512.png exceeds 95 KB budget (${(icon512Bytes / 1024).toFixed(1)} KB)`);
  }
}

for (const modName of ["store.js", "icons.js", "adapters.js"]) {
  const modPath = path.join(ASSETS_DIR, "js", modName);
  if (!fs.existsSync(modPath)) {
    errors.push(`v0.2.0 Guard: Missing required module assets/js/${modName}`);
  }
  if (!html.includes(`assets/js/${modName}`)) {
    errors.push(`v0.2.0 Guard: index.html must reference assets/js/${modName}`);
  }
  if (!swCode.includes(`assets/js/${modName}`)) {
    errors.push(`v0.2.0 Guard: sw.js must precache assets/js/${modName}`);
  }
}

const tokensCssPath = path.join(ASSETS_DIR, "css", "tokens.css");
if (!fs.existsSync(tokensCssPath)) {
  errors.push("v0.2.0 Guard: Missing assets/css/tokens.css");
} else {
  const tokensCss = fs.readFileSync(tokensCssPath, "utf8");
  for (const tok of ["--z-worship", "--z-sheet"]) {
    if (!tokensCss.includes(tok)) {
      errors.push(`v0.2.0 Guard: assets/css/tokens.css must define ${tok}`);
    }
  }
}

// 8. v0.2.5 Static SVG-in-textContent Guard (prevents raw "<svg" HTML strings rendered as text)
const jsDir = path.join(ASSETS_DIR, "js");
if (fs.existsSync(jsDir)) {
  const jsFiles = fs.readdirSync(jsDir).filter((f) => f.endsWith(".js")).sort();
  const svgInTextContentRe = /(?:bsfaIco\s*\(|<svg\b)/i;
  for (const fname of jsFiles) {
    const full = path.join(jsDir, fname);
    const lines = fs.readFileSync(full, "utf8").split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (!/\.textContent\s*=\s*/.test(line)) continue;
      // Check same line + up to 2 continuation lines for ternary / multiline expressions
      let windowText = line;
      for (let j = 1; j <= 2 && i + j < lines.length; j++) {
        if (windowText.trimEnd().endsWith(";")) break;
        windowText += "\n" + lines[i + j];
      }
      if (svgInTextContentRe.test(windowText)) {
        errors.push(
          `SVG-in-textContent Guard: assets/js/${fname}:${i + 1} assigns bsfaIco() or literal <svg> via .textContent — use .innerHTML instead.`
        );
      }
    }
  }
}

if (errors.length > 0) {
  console.error("CI INTEGRITY CHECK FAILED:\n- " + errors.join("\n- "));
  process.exit(1);
}
console.log(
  `PASS: Fence Guard, PII/Secret Scan, SW/Release Parity, Version Touchpoint Parity, v0.2.0 Guards, SVG-in-textContent Guard, HTML/CSS/JS Integrity (${checkedJsFiles.size} modular JS, ${checkedCssFiles.size} CSS), and Schema Contract checks passed.`
);
