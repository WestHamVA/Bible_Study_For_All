import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = process.cwd();
const APP_DIR = path.join(ROOT, "bible_study_for_all_git_starter");
const INDEX_PATH = path.join(APP_DIR, "index.html");
const SW_PATH = path.join(APP_DIR, "sw.js");
const SYNC_PATH = path.join(APP_DIR, "scripts", "sync_drive.py");
const ASSETS_DIR = path.join(APP_DIR, "assets");

const errors = [];

// 1. Markdown Fence Guard across .html, .css, .js, .mjs, .py, .yml, .yaml
const EXTS = new Set([".html", ".css", ".js", ".mjs", ".py", ".yml", ".yaml"]);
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
  if (EXTS.has(path.extname(full))) {
    const content = fs.readFileSync(full, "utf8");
    if (/^\s*```/m.test(content)) {
      errors.push(`Fence Guard: Stray markdown backticks found in ${path.relative(ROOT, full)}`);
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

// Check inline <script> blocks and local <script src="..."> references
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

// Check local <link rel="stylesheet" href="..."> references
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

// Also validate any additional modular .js/.mjs/.css files under assets/ (e.g. ES module imports)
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

// 3. Service Worker JS Syntax & Local Asset Reference Check
checkJsSyntax(SW_PATH, "sw.js");
const swCode = fs.readFileSync(SW_PATH, "utf8");
for (const m of swCode.matchAll(/['"](\.\/assets\/[^'"]+)['"]/g)) {
  const assetPath = resolveAppAsset(m[1]);
  if (!assetPath || !fs.existsSync(assetPath)) {
    errors.push(`SW Asset Integrity: sw.js references missing asset "${m[1]}"`);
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

if (errors.length > 0) {
  console.error("CI INTEGRITY CHECK FAILED:\n- " + errors.join("\n- "));
  process.exit(1);
}
console.log(
  `PASS: Fence Guard, HTML/CSS/JS Integrity (${checkedJsFiles.size} modular JS, ${checkedCssFiles.size} CSS), and Schema Contract checks passed.`
);
