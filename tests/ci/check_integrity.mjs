import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = process.cwd();
const APP_DIR = path.join(ROOT, "bible_study_for_all_git_starter");
const INDEX_PATH = path.join(APP_DIR, "index.html");
const SW_PATH = path.join(APP_DIR, "sw.js");
const SYNC_PATH = path.join(APP_DIR, "scripts", "sync_drive.py");

const errors = [];

// 1. Markdown Fence Guard across .html, .js, .py, .yml, .yaml
const EXTS = new Set([".html", ".js", ".mjs", ".py", ".yml", ".yaml"]);
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === ".git" || entry.name === "node_modules" || entry.name === "data") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (EXTS.has(path.extname(entry.name))) {
      const content = fs.readFileSync(full, "utf8");
      if (/^\s*```/m.test(content)) {
        errors.push(`Fence Guard: Stray markdown backticks found in ${path.relative(ROOT, full)}`);
      }
    }
  }
}
walk(ROOT);

// 2. HTML & Inline JS Integrity Check
const html = fs.readFileSync(INDEX_PATH, "utf8");
const trimmed = html.trim();
if (!trimmed.toLowerCase().startsWith("<!doctype html>")) {
  errors.push("HTML Integrity: index.html must start with <!DOCTYPE html>");
}
if (!trimmed.toLowerCase().endsWith("</html>")) {
  errors.push("HTML Integrity: index.html has trailing content after </html>");
}

const scriptMatches = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)];
scriptMatches.forEach((match, idx) => {
  const code = match[1].trim();
  if (!code) return;
  const tmpFile = path.join(ROOT, `.tmp_inline_script_${idx}.js`);
  fs.writeFileSync(tmpFile, code, "utf8");
  try {
    execFileSync(process.execPath, ["--check", tmpFile], { stdio: "pipe" });
  } catch (err) {
    errors.push(`Inline JS Syntax Error (script #${idx + 1}): ${err.stderr?.toString() || err.message}`);
  } finally {
    fs.unlinkSync(tmpFile);
  }
});

// 3. Service Worker JS Syntax Check
try {
  execFileSync(process.execPath, ["--check", SW_PATH], { stdio: "pipe" });
} catch (err) {
  errors.push(`sw.js Syntax Error: ${err.stderr?.toString() || err.message}`);
}

// 4. Schema Contract Check (index.html <-> sync_drive.py)
const syncPy = fs.readFileSync(SYNC_PATH, "utf8");
for (const key of ["mainHtml", "leaderHtml"]) {
  if (!html.includes(key)) {
    errors.push(`Schema Contract: index.html does not reference "${key}"`);
  }
  if (!syncPy.includes(key)) {
    errors.push(`Schema Contract: sync_drive.py does not emit "${key}"`);
  }
}

if (errors.length > 0) {
  console.error("CI INTEGRITY CHECK FAILED:\n- " + errors.join("\n- "));
  process.exit(1);
}
console.log("PASS: Fence Guard, HTML/JS Integrity, and Schema Contract checks passed.");
