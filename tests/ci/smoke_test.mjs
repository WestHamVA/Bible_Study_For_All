import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const APP_DIR = path.resolve("bible_study_for_all_git_starter");

const VIEWPORTS = [
  { name: "mobile", width: 375, height: 812 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "desktop", width: 1280, height: 800 }
];

function makeMockStudies(lang, count = 50) {
  const isKm = lang === "km";
  return Array.from({ length: count }, (_, idx) => {
    const verse = idx + 1;
    return {
      id: `${lang}_disect_gen_1_${verse}`,
      lang,
      mode: "Disect",
      book: isKm ? "창세기" : "Genesis",
      bookOrder: 1,
      chapter: 1,
      startVerse: verse,
      endVerse: verse,
      title: isKm ? `창세기 1:${verse}` : `Genesis 1:${verse}`,
      path: `data/studies/${lang}_disect_gen_1_${verse}.json`
    };
  });
}

const MOCK_KM = makeMockStudies("km", 50);
const MOCK_EM = makeMockStudies("em", 50);
const MOCK_MANIFEST_ALL = {
  generatedAt: "2026-12-12T00:00:00Z",
  studies: [...MOCK_KM, ...MOCK_EM]
};

const MOCK_STUDY = {
  id: "em_disect_gen_1_1",
  title: "Genesis 1:1",
  mainHtml: "<article><h2>Genesis 1:1</h2><p>In the beginning God created the heaven and the earth.</p></article>",
  leaderHtml: "<section><h3>Leader's Commentary & Answers</h3><p>Creation foundation verse.</p></section>"
};

const MOCK_LIVING_LIFE = {
  source: "duranno_living_life",
  sourceUrl: "https://www.duranno.com/qt/view/bible.asp",
  updatedAt: "2026-12-12T16:00:00Z",
  entries: {}
};

const MOCK_MAEIL_BIBLE = {
  source: "su_maeil_bible",
  sourceUrl: "https://sum.su.or.kr:8888/bible/today",
  updatedAt: "2026-12-12T16:00:00Z",
  entries: {}
};

const MOCK_RELEASE = { version: "1.7.1", userFacing: false };

const MOCK_BIBLE_BOOK = {
  bookOrder: 1,
  chapters: {
    "1": [{ v: 1, text: "In the beginning God created the heaven and the earth." }]
  }
};

const server = http.createServer((req, res) => {
  const urlPath = (req.url || "/").split("?")[0];
  if (urlPath === "/favicon.ico") {
    res.writeHead(204);
    return res.end();
  }
  if (urlPath === "/data/manifest_km.json") {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ generatedAt: MOCK_MANIFEST_ALL.generatedAt, studies: MOCK_KM }));
  }
  if (urlPath === "/data/manifest_em.json") {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ generatedAt: MOCK_MANIFEST_ALL.generatedAt, studies: MOCK_EM }));
  }
  if (urlPath === "/data/manifest.json") {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify(MOCK_MANIFEST_ALL));
  }
  if (urlPath === "/data/living_life.json") {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify(MOCK_LIVING_LIFE));
  }
  if (urlPath === "/data/maeil_bible.json") {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify(MOCK_MAEIL_BIBLE));
  }
  if (urlPath === "/data/release.json") {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify(MOCK_RELEASE));
  }
  if (urlPath.startsWith("/data/studies/") && urlPath.endsWith(".json")) {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify(MOCK_STUDY));
  }
  if (urlPath.startsWith("/data/bible/") && urlPath.endsWith(".json")) {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify(MOCK_BIBLE_BOOK));
  }

  const filePath = path.join(APP_DIR, urlPath === "/" ? "index.html" : urlPath);
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    console.error("MOCK SERVER 404:", urlPath);
    res.writeHead(404);
    return res.end("Not Found");
  }
  const ext = path.extname(filePath).toLowerCase();
  const types = {
    ".html": "text/html; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".mjs": "application/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".webmanifest": "application/manifest+json; charset=utf-8",
    ".png": "image/png",
    ".svg": "image/svg+xml",
    ".css": "text/css; charset=utf-8",
    ".ico": "image/x-icon",
    ".woff2": "font/woff2",
    ".woff": "font/woff"
  };
  res.writeHead(200, { "Content-Type": types[ext] || "application/octet-stream" });
  fs.createReadStream(filePath).pipe(res);
});

let browser;
try {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/`;

  console.log("[smoke_test] Launching Chromium for 3-viewport gate...");
  browser = await chromium.launch();

  const viewportFailures = [];

  for (const vp of VIEWPORTS) {
    const consoleErrors = [];
    const pageErrors = [];
    const localFailedResponses = [];

    const context = await browser.newContext({
      serviceWorkers: "block",
      viewport: { width: vp.width, height: vp.height }
    });
    const page = await context.newPage();

    await page.route("**/*cloudflareinsights.com/**", (route) => {
      const reqUrl = route.request().url();
      if (reqUrl.includes("beacon.min.js")) {
        return route.fulfill({ status: 200, contentType: "application/javascript", body: "" });
      }
      return route.fulfill({ status: 204, body: "" });
    });

    await page.route("https://westhamva.github.io/Bible_Study_For_All/data/**", (route) => {
      const reqUrl = route.request().url();
      const payload = reqUrl.includes("living_life.json")
        ? MOCK_LIVING_LIFE
        : reqUrl.includes("maeil_bible.json")
          ? MOCK_MAEIL_BIBLE
          : reqUrl.includes("release.json")
            ? MOCK_RELEASE
            : reqUrl.includes("/studies/")
              ? MOCK_STUDY
              : reqUrl.includes("/bible/")
                ? MOCK_BIBLE_BOOK
                : MOCK_MANIFEST_ALL;
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(payload)
      });
    });

    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));
    page.on("response", (res) => {
      if (res.status() >= 400 && res.url().startsWith(baseUrl)) {
        localFailedResponses.push(`${res.status()} ${res.url()}`);
      }
    });

    await page.goto(baseUrl, { waitUntil: "load", timeout: 20000 });
    await page.waitForTimeout(1200);

    const metrics = await page.evaluate(() => ({
      hasBody: Boolean((document.body.textContent || "").trim()),
      stylesheetCount: document.styleSheets.length,
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth
    }));

    const overflowPx = metrics.scrollWidth - metrics.clientWidth;
    console.log(
      `[smoke_test] ${vp.name} (${vp.width}x${vp.height}): stylesheets=${metrics.stylesheetCount}, overflow=${overflowPx}px, errors=${consoleErrors.length + pageErrors.length + localFailedResponses.length}`
    );

    if (
      !metrics.hasBody ||
      metrics.stylesheetCount === 0 ||
      overflowPx > 2 ||
      consoleErrors.length > 0 ||
      pageErrors.length > 0 ||
      localFailedResponses.length > 0
    ) {
      viewportFailures.push({
        viewport: `${vp.name} (${vp.width}x${vp.height})`,
        metrics,
        overflowPx,
        consoleErrors,
        pageErrors,
        localFailedResponses
      });
    }
    await context.close();
  }

  if (viewportFailures.length > 0) {
    console.error("SMOKE TEST FAILED", JSON.stringify(viewportFailures, null, 2));
    process.exitCode = 1;
  } else {
    console.log("PASS: 3-viewport headless smoke test (mobile 375x812, tablet 768x1024, desktop 1280x800) passed with 0 errors and 0 overflow.");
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
