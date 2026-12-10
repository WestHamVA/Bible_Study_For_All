import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const APP_DIR = path.resolve("bible_study_for_all_git_starter");

const MOCK_MANIFEST = {
  generatedAt: "2026-12-09T00:00:00Z",
  studies: [
    {
      id: "em_disect_gen_15_6",
      lang: "em",
      mode: "Disect",
      book: "Genesis",
      bookOrder: 1,
      chapter: 15,
      startVerse: 6,
      endVerse: 6,
      title: "Genesis 15:6",
      path: "data/studies/em_disect_gen_15_6.json"
    }
  ]
};

const MOCK_STUDY = {
  id: "em_disect_gen_15_6",
  title: "Genesis 15:6",
  mainHtml: "<article><h2>Genesis 15:6</h2><p>Abram believed the LORD.</p></article>",
  leaderHtml: "<section><h3>Leader's Commentary & Answers</h3><p>Key faith verse.</p></section>"
};

const server = http.createServer((req, res) => {
  const urlPath = (req.url || "/").split("?")[0];
  if (urlPath === "/favicon.ico") {
    res.writeHead(204);
    return res.end();
  }
  if (
    urlPath === "/data/manifest.json" ||
    urlPath === "/data/manifest_km.json" ||
    urlPath === "/data/manifest_em.json"
  ) {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify(MOCK_MANIFEST));
  }
  if (urlPath === "/data/living_life.json") {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({
      source: "duranno_living_life",
      sourceUrl: "https://www.duranno.com/qt/view/bible.asp",
      updatedAt: "2026-12-10T16:00:00Z",
      entries: {}
    }));
  }
  if (urlPath === "/data/release.json") {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ version: "8.0.0", userFacing: false }));
  }
  if (urlPath === "/data/studies/em_disect_gen_15_6.json") {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify(MOCK_STUDY));
  }
  const filePath = path.join(APP_DIR, urlPath === "/" ? "index.html" : urlPath);
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    console.error("MOCK SERVER 404:", urlPath);
    res.writeHead(404);
    return res.end("Not Found");
  }
  const ext = path.extname(filePath);
  const types = {
    ".html": "text/html",
    ".js": "application/javascript",
    ".json": "application/json",
    ".webmanifest": "application/manifest+json"
  };
  res.writeHead(200, { "Content-Type": types[ext] || "application/octet-stream" });
  fs.createReadStream(filePath).pipe(res);
});

let browser;
try {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/`;

  const consoleErrors = [];
  const pageErrors = [];

  console.log("[smoke_test] Launching Chromium...");
  browser = await chromium.launch();
  const context = await browser.newContext({ serviceWorkers: "block" });
  const page = await context.newPage();

  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (err) => pageErrors.push(err.message));

  console.log(`[smoke_test] Loading ${baseUrl}...`);
  await page.goto(baseUrl, { waitUntil: "load", timeout: 20000 });
  await page.waitForTimeout(1500);

  const bodyText = (await page.textContent("body"))?.trim() || "";
  console.log("[smoke_test] DOM checked. Verifying errors...");

  if (!bodyText || consoleErrors.length > 0 || pageErrors.length > 0) {
    console.error("SMOKE TEST FAILED", { hasBody: Boolean(bodyText), consoleErrors, pageErrors });
    process.exitCode = 1;
  } else {
    console.log("PASS: Headless smoke test rendered index.html with 0 console/page errors.");
    process.exitCode = 0;
  }
} catch (err) {
  console.error("SMOKE TEST EXCEPTION:", err);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  server.closeAllConnections?.();
  server.close();
  process.exit(process.exitCode ?? 0);
}
