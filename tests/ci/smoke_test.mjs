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

const TODAY_ISO = new Date().toISOString().slice(0, 10);

function makeMockStudies(lang) {
  const isKm = lang === "km";
  const base = [
    {
      id: `${lang}_disect_gen_1_1_5`,
      lang,
      mode: "Disect",
      book: isKm ? "창세기" : "Genesis",
      bookOrder: 1,
      chapter: 1,
      startVerse: 1,
      endVerse: 5,
      verseRange: "1:1-5",
      label: isKm ? "창세기 1:1-5" : "Genesis 1:1-5",
      title: isKm ? "창세기 1:1-5" : "Genesis 1:1-5",
      path: `data/studies/${lang}_disect_gen_1_1_5.json`
    },
    {
      id: `${lang}_disect_gen_1_6_12`,
      lang,
      mode: "Disect",
      book: isKm ? "창세기" : "Genesis",
      bookOrder: 1,
      chapter: 1,
      startVerse: 6,
      endVerse: 12,
      verseRange: "1:6-12",
      label: isKm ? "창세기 1:6-12" : "Genesis 1:6-12",
      title: isKm ? "창세기 1:6-12" : "Genesis 1:6-12",
      path: `data/studies/${lang}_disect_gen_1_6_12.json`
    }
  ];
  for (let v = 13; v <= 31; v++) {
    base.push({
      id: `${lang}_disect_gen_1_${v}`,
      lang,
      mode: "Disect",
      book: isKm ? "창세기" : "Genesis",
      bookOrder: 1,
      chapter: 1,
      startVerse: v,
      endVerse: v,
      verseRange: `1:${v}`,
      label: isKm ? `창세기 1:${v}` : `Genesis 1:${v}`,
      title: isKm ? `창세기 1:${v}` : `Genesis 1:${v}`,
      path: `data/studies/${lang}_disect_gen_1_${v}.json`
    });
  }
  return base;
}

const MOCK_KM = makeMockStudies("km");
const MOCK_EM = makeMockStudies("em");
const MOCK_MANIFEST_ALL = {
  generatedAt: "2026-12-24T00:00:00Z",
  studies: [...MOCK_KM, ...MOCK_EM]
};

const MOCK_STUDIES_BY_ID = {
  km_disect_gen_1_1_5: {
    id: "km_disect_gen_1_1_5",
    title: "창세기 1:1-5",
    html: `
      <h1>창세기 1:1-5</h1>
      <h2>🙏 가족 기도문</h2>
      <p>첫째 날 빛을 창조하신 하나님께 감사드립니다. (기도1)</p>
      <h2>🧭 서사 연결</h2>
      <p>태초에 하나님이 천지를 창조하신 첫째 날의 서사입니다. (배경1)</p>
      <h2>📖 말씀 질문</h2>
      <ol>
        <li><strong>태초의 창조 (1-2절)</strong> 하나님은 혼돈과 공허 속에서 무엇을 하셨습니까?</li>
        <li><strong>빛의 선포 (3-5절)</strong> 하나님이 빛을 보시고 무엇이라 평가하셨습니까?</li>
      </ol>
      <h2>💡 삶을 성찰하기</h2>
      <ol>
        <li><strong>Q1.</strong> 오늘 내 삶의 어두운 영역에 주님의 빛이 비추기를 기도해 봅시다.</li>
        <li><strong>Q2.</strong> 두 번째 성찰 질문은 다중 통합 시 제외되어야 합니다.</li>
      </ol>
      <h2>리더용 해설</h2>
      <h3>말씀 질문</h3>
      <p><strong>1.</strong> 성령이 수면 위에 운행하시며 창조 질서를 세우셨습니다.</p>
      <p><strong>2.</strong> 하나님이 보시기에 좋았더라 선언하셨습니다.</p>
      <h3>삶을 성찰하기</h3>
      <p><strong>Q1.</strong> 빛 되신 그리스도를 마음에 모시는 구체적 적용을 나눕니다.</p>
    `
  },
  km_disect_gen_1_6_12: {
    id: "km_disect_gen_1_6_12",
    title: "창세기 1:6-12",
    html: `
      <h1>창세기 1:6-12</h1>
      <h2>🙏 가족 기도문</h2>
      <p>궁창과 땅과 바다를 나누신 주님을 찬양합니다. (기도2)</p>
      <h2>🧭 서사 연결</h2>
      <p>둘째 날과 셋째 날의 창조 질서를 보여줍니다. (배경2)</p>
      <h2>📖 말씀 질문</h2>
      <ol>
        <li><strong>궁창을 만드심 (6-8절)</strong> 하나님은 물 가운데 무엇을 두셨습니까?</li>
        <li><strong>범위 밖 구절 테스트 (12절)</strong> 이 질문은 1-10절 Q.T.에서 걸러져야 합니다.</li>
      </ol>
      <h2>💡 삶을 성찰하기</h2>
      <ol>
        <li><strong>Q1.</strong> 하나님의 질서 안에서 오늘 순종할 한 가지는 무엇입니까?</li>
        <li><strong>Q2.</strong> 두 번째 성찰 질문(제외 대상)입니다.</li>
      </ol>
      <h2>리더용 해설</h2>
      <h3>말씀 질문</h3>
      <p><strong>1.</strong> 궁창을 만드사 윗물과 아랫물을 나누셨습니다.</p>
      <p><strong>2.</strong> 12절 해설(제외 대상).</p>
      <h3>삶을 성찰하기</h3>
      <p><strong>Q1.</strong> 일상의 작은 순종 한 가지를 적고 기도합니다.</p>
    `
  }
};

const MOCK_DEFAULT_STUDY = {
  id: "em_disect_gen_1_1_5",
  title: "Genesis 1:1-5",
  mainHtml: "<article><h2>Genesis 1:1-5</h2><p>In the beginning God created the heaven and the earth.</p></article>",
  leaderHtml: "<section><h3>Leader's Commentary & Answers</h3><p>Creation foundation verse.</p></section>"
};

const MOCK_LIVING_LIFE = {
  source: "duranno_living_life",
  sourceUrl: "https://www.duranno.com/qt/view/bible.asp",
  updatedAt: `${TODAY_ISO}T06:00:00Z`,
  entries: {
    [TODAY_ISO]: {
      date: TODAY_ISO,
      bookOrder: 1,
      bookKo: "창세기",
      bookEn: "Genesis",
      refKo: "창세기 1:1~10",
      refEn: "Genesis 1:1-10",
      titleKo: "태초의 빛과 질서",
      titleEn: "Light and Order in the Beginning",
      ranges: [{ chapter: 1, start: 1, end: 10 }],
      sourceUrl: "https://www.duranno.com/qt/view/bible.asp"
    }
  }
};

const MOCK_MAEIL_BIBLE = {
  source: "su_maeil_bible",
  sourceUrl: "https://sum.su.or.kr:8888/bible/today",
  updatedAt: `${TODAY_ISO}T06:00:00Z`,
  entries: MOCK_LIVING_LIFE.entries
};

const MOCK_RELEASE = { version: "0.2.9", userFacing: false };

const MOCK_BIBLE_KM = {
  bookOrder: 1,
  translation: "NKRV",
  copyright: "이 웹사이트에서 사용한 '성경전서 개역개정판'의 저작권은 재단법인 대한성서공회 소유이며 허락을 받고 사용하였음.",
  chapters: {
    "1": [
      { v: 1, heading: "천지 창조", text: "태초에 하나님이 천지를 창조하시니라" },
      { v: 2, text: "땅이 혼돈하고 공허하며 흑암이 깊음 위에 있고 하나님의 영은 수면 위에 운행하시니라" },
      { v: 3, text: "하나님이 이르시되 빛이 있으라 하시니 빛이 있었고" }
    ]
  }
};

const MOCK_BIBLE_EM = {
  bookOrder: 1,
  translation: "KJV",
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
    const id = path.basename(urlPath, ".json");
    const payload = MOCK_STUDIES_BY_ID[id] || MOCK_DEFAULT_STUDY;
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify(payload));
  }
  if (urlPath.startsWith("/data/bible/km/") && urlPath.endsWith(".json")) {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify(MOCK_BIBLE_KM));
  }
  if (urlPath.startsWith("/data/bible/em/") && urlPath.endsWith(".json")) {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify(MOCK_BIBLE_EM));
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

async function runMobileInteractiveJourneys(page) {
  const failures = [];
  const assert = (cond, msg) => {
    if (!cond) failures.push(msg);
  };

  // v0.2.0 Platform Runtime Checks (Store, Icons, Adapters, dataset.lang, JSON round-trip)
  const v020 = await page.evaluate(() => {
    const hasStore = Boolean(window.BSFA_Store && typeof window.BSFA_Store.setJSON === "function" && typeof window.BSFA_Store.getJSON === "function");
    const hasIcons = Boolean(window.BSFAIcons);
    const hasAdapters = Boolean(window.BSFAAdapters && typeof window.BSFAAdapters.getTranslation === "function");
    const dataLang = document.documentElement.dataset.lang || "";
    let roundTripOk = false;
    if (hasStore) {
      const testKey = "bsfa_ci_roundtrip_test";
      const payload = { ok: true, ver: "0.2.0", items: [1, 2] };
      window.BSFA_Store.setJSON(testKey, payload);
      const out = window.BSFA_Store.getJSON(testKey, null);
      roundTripOk = Boolean(out && out.ok === true && out.ver === "0.2.0" && Array.isArray(out.items) && out.items.length === 2);
      window.BSFA_Store.remove(testKey);
    }
    return { hasStore, hasIcons, hasAdapters, dataLang, roundTripOk };
  });
  assert(v020.hasStore, "v0.2.0: Missing window.BSFA_Store facade");
  assert(v020.hasIcons, "v0.2.0: Missing window.BSFAIcons registry");
  assert(v020.hasAdapters, "v0.2.0: Missing window.BSFAAdapters registry");
  assert(v020.dataLang === "km" || v020.dataLang === "em", `v0.2.0: Expected html[data-lang] to be 'km' or 'em', got "${v020.dataLang}"`);
  assert(v020.roundTripOk, "v0.2.0: BSFA_Store.setJSON/getJSON round-trip failed");

  // v0.1.12 (a): Today 7-Day Q.T. Rhythm Strip
  const rhythmStripVisible = await page.isVisible("#bsfa-today-rhythm-strip");
  assert(rhythmStripVisible, "v0.1.12: Missing Today 7-day Q.T. rhythm strip (#bsfa-today-rhythm-strip)");
  const rhythmDayCount = await page.$$eval("#bsfa-today-rhythm-strip .bsfa-rhythm-day", els => els.length);
  assert(rhythmDayCount === 7, `v0.1.12: Expected 7 .bsfa-rhythm-day elements, got ${rhythmDayCount}`);

  // v0.2.5 Guard 6 — Zero-PII Telemetry Guard: legacy bsfa_device_id must be purged on boot
  const telemetryCheck = await page.evaluate(() => ({
    legacyDeviceId: localStorage.getItem("bsfa_device_id"),
    ephemeralTok: sessionStorage.getItem("bsfa_ephemeral_tok")
  }));
  assert(
    telemetryCheck.legacyDeviceId === null,
    `v0.2.5 Guard 6: Expected legacy localStorage.bsfa_device_id to be purged on boot, got "${telemetryCheck.legacyDeviceId}"`
  );
  if (telemetryCheck.ephemeralTok !== null) {
    let validTok = false;
    try {
      const parsed = JSON.parse(telemetryCheck.ephemeralTok);
      validTok = Boolean(parsed && typeof parsed.token === "string" && parsed.token.length > 0);
    } catch (_) {}
    assert(validTok, `v0.2.5 Guard 6: sessionStorage.bsfa_ephemeral_tok malformed ("${telemetryCheck.ephemeralTok}")`);
  }

  // v0.2.5 Guard 3 — Continue Reading Bible Chip Guard (fallback lookup without bookKo/bookEn)
  const continueBibleChip = await page.evaluate(() => {
    const el = document.getElementById("bsfa-continue-bible-btn");
    return el ? { visible: !el.classList.contains("hidden"), text: (el.textContent || "").trim() } : { visible: false, text: "" };
  });
  assert(continueBibleChip.visible, "v0.2.5 Guard 3: Continue Reading Bible chip (#bsfa-continue-bible-btn) should be visible when bsfa_lastBible is seeded");
  assert(
    continueBibleChip.text.includes("사도행전 2장"),
    `v0.2.5 Guard 3: Expected Continue Reading Bible chip to contain "사도행전 2장", got "${continueBibleChip.text}"`
  );
  assert(
    !continueBibleChip.text.includes("#44"),
    `v0.2.5 Guard 3: Continue Reading Bible chip must not leak raw fallback "#44" (got "${continueBibleChip.text}")`
  );

  // Journey 1: Unified Multi-Study Q.T. Flow (Today -> Unified Q.T. Reader)
  await page.click("#bsfa-qt-start-btn");
  await page.waitForTimeout(800);
  const rtDoneVisible = await page.isVisible("#bsfa-rt-done-btn");
  assert(rtDoneVisible, "J1: Missing always-visible topbar completion pill (#bsfa-rt-done-btn)");
  const qtDoneCount = await page.$$eval("#qt-stepper-bar [data-qt-complete='1']", els => els.length);
  assert(qtDoneCount === 0, "J1: Duplicate Q.T. header completion pill ([data-qt-complete='1']) should remain removed");
  const qtShareVisible = await page.isVisible("#qt-stepper-bar [data-qt-share='1']");
  assert(qtShareVisible, "J7a: Missing 1-tap Share button in Q.T. Reader action bar");

  // v0.2.5 Guard 2 — One Calm Reader ⋯ Popover Guard (must remain open after outside-click bubbling window)
  const rtMoreBtnVisible = await page.isVisible("#bsfa-rt-more-btn");
  assert(rtMoreBtnVisible, "v0.2.5 Guard 2: Missing One Calm Reader more button (#bsfa-rt-more-btn)");
  if (rtMoreBtnVisible) {
    await page.click("#bsfa-rt-more-btn");
    await page.waitForTimeout(150);
    const morePopState = await page.evaluate(() => {
      const pop = document.getElementById("more-popover");
      if (!pop) return { exists: false, hasOpen: false, visible: false };
      const style = window.getComputedStyle(pop);
      const rect = pop.getBoundingClientRect();
      return {
        exists: true,
        hasOpen: pop.classList.contains("open"),
        visible: style.display !== "none" && style.visibility !== "hidden" && rect.width > 0 && rect.height > 0
      };
    });
    assert(morePopState.hasOpen && morePopState.visible, `v0.2.5 Guard 2: #more-popover did not remain open after clicking #bsfa-rt-more-btn (${JSON.stringify(morePopState)})`);
    // Close cleanly
    await page.click("#bsfa-rt-more-btn");
    await page.waitForTimeout(120);
    await page.evaluate(() => document.getElementById("more-popover")?.classList.remove("open"));
  }

  const j1 = await page.evaluate(() => {
    const badge = document.querySelector(".qt-unified-badge")?.textContent || "";
    const prayerPills = document.querySelectorAll("#opening-prayer-card .qt-opt-pill").length;
    const narrPills = document.querySelectorAll(".card-narrative .qt-opt-pill").length;
    const qTexts = [...document.querySelectorAll(".card-questions li")].map(li => li.textContent || "");
    const tItems = document.querySelectorAll(".card-thinking li").length;
    return { badge, prayerPills, narrPills, qTexts, tItems };
  });
  assert(j1.badge.includes("통합 Q.T.") || j1.badge.includes("Unified Q.T."), `J1: Missing unified QT badge (${j1.badge})`);
  assert(j1.prayerPills === 2, `J1: Expected 2 prayer option pills, got ${j1.prayerPills}`);
  assert(j1.narrPills === 2, `J1: Expected 2 narrative option pills, got ${j1.narrPills}`);
  assert(j1.qTexts.length === 3, `J1: Expected 3 verse-filtered questions (excluding v.12), got ${j1.qTexts.length}`);
  assert(!j1.qTexts.some(t => t.includes("12절")), "J1: Out-of-range v.12 question leaked into unified Q.T.");
  assert(j1.tItems === 2, `J1: Expected 2 Critical Thinking Q1 items (1 per study), got ${j1.tItems}`);

  // v0.2.6 Regression Guard: Collapsible inline Q.T. passage card present & expandable
  const hasInlineQtCard = await page.isVisible("#btn-qt-inline-passage-toggle");
  assert(hasInlineQtCard, "v0.2.6 J1: Missing collapsible inline Q.T. passage card (#btn-qt-inline-passage-toggle)");
  if (hasInlineQtCard) {
    await page.click("#btn-qt-inline-passage-toggle");
    await page.waitForTimeout(250);
    const ipExpanded = await page.evaluate(() => !document.getElementById("qt-inline-passage-body")?.classList.contains("hidden"));
    assert(ipExpanded, "v0.2.6 J1: Clicking #btn-qt-inline-passage-toggle did not expand inline passage");
    await page.click("#btn-qt-inline-passage-toggle");
    await page.waitForTimeout(100);
  }

  // Expand Prayer and switch to Option 2
  await page.click("#btn-opening-prayer-toggle");
  await page.click("#opening-prayer-card .qt-opt-pill:nth-child(2)");
  const prayer2Text = await page.textContent("#opening-prayer-card .qt-opt-content");
  assert((prayer2Text || "").includes("기도2"), "J1: Switching Prayer pill 2 did not render Prayer 2");

  // Click inline 💡 해설 chip and verify popover opens
  const ansChip = await page.$(".card-questions .q-answer-chip");
  assert(Boolean(ansChip), "J1: Missing inline 💡 해설 chip on unified Q.T. question");
  if (ansChip) {
    await ansChip.click();
    const popVisible = await page.isVisible(".q-answer-popover");
    assert(popVisible, "J1: Clicking 💡 해설 chip did not open answer popover");
  }

  // Journey 2: Family Worship (가정예배) 4-Step Flow with Selectable Prayers
  const wpBtn = await page.$("#btn-worship-mode");
  if (wpBtn && (await wpBtn.isVisible())) {
    await wpBtn.click();
    await page.waitForTimeout(350);
    const wpLocked = await page.evaluate(() => document.body.classList.contains("worship-mode-open") && document.body.style.position === "fixed");
    assert(wpLocked, "J2: Opening Family Worship did not lock background body scroll for iPad");
    const wpPrayerPills = await page.$$eval("#bsfa-worship-modal [data-wp-prayer-opt]", els => els.length);
    assert(wpPrayerPills === 2, `J2: Family Worship Step 1 expected 2 prayer pills, got ${wpPrayerPills}`);

    // v0.1.12 (c): Family Worship Living Room Big-Text Toggle
    const bigTextVisible = await page.isVisible("#bsfa-worship-modal #bsfa-wp-bigtext-btn");
    assert(bigTextVisible, "v0.1.12: Missing Family Worship big-text toggle (#bsfa-wp-bigtext-btn)");
    if (bigTextVisible) {
      const initialScale = await page.getAttribute("#bsfa-worship-modal", "data-wp-scale");
      assert(initialScale === "md", `v0.1.12: Expected initial data-wp-scale="md", got "${initialScale}"`);
      await page.click("#bsfa-wp-bigtext-btn");
      await page.waitForTimeout(150);
      const scaleLg = await page.getAttribute("#bsfa-worship-modal", "data-wp-scale");
      const lsLg = await page.evaluate(() => localStorage.getItem("bsfa_worship_bigtext"));
      assert(scaleLg === "lg", `v0.1.12: Expected data-wp-scale="lg" after 1st click, got "${scaleLg}"`);
      assert(lsLg === "lg", `v0.1.12: Expected localStorage bsfa_worship_bigtext="lg", got "${lsLg}"`);
      await page.click("#bsfa-wp-bigtext-btn");
      await page.waitForTimeout(150);
      const scaleXl = await page.getAttribute("#bsfa-worship-modal", "data-wp-scale");
      const lsXl = await page.evaluate(() => localStorage.getItem("bsfa_worship_bigtext"));
      assert(scaleXl === "xl", `v0.1.12: Expected data-wp-scale="xl" after 2nd click, got "${scaleXl}"`);
      assert(lsXl === "xl", `v0.1.12: Expected localStorage bsfa_worship_bigtext="xl", got "${lsXl}"`);
      const wpOverflow = await page.evaluate(() => {
        const modal = document.getElementById("bsfa-worship-modal");
        return Math.max(
          document.documentElement.scrollWidth - document.documentElement.clientWidth,
          modal ? modal.scrollWidth - modal.clientWidth : 0
        );
      });
      assert(wpOverflow <= 2, `v0.1.12: Family Worship big-text xl caused horizontal overflow (${wpOverflow}px)`);
    }

    // v0.1.13 (a): Family Worship Read-Aloud toggle
    const wpListenVisible = await page.isVisible("#bsfa-worship-modal #bsfa-wp-listen-btn");
    assert(wpListenVisible, "v0.1.13: Missing Family Worship Read-Aloud button (#bsfa-wp-listen-btn) inside #bsfa-worship-modal");
    if (wpListenVisible) {
      await page.click("#bsfa-worship-modal #bsfa-wp-listen-btn");
      await page.waitForTimeout(200);
      await page.click("#bsfa-worship-modal #bsfa-wp-listen-btn");
      await page.waitForTimeout(150);
    }

    await page.click("#bsfa-wp-next");
    await page.waitForTimeout(200);
    await page.click("#bsfa-wp-next");
    await page.waitForTimeout(200);
    const wpNarrPills = await page.$$eval("#bsfa-worship-modal [data-wp-narr-opt]", els => els.length);
    assert(wpNarrPills === 2, `J2: Family Worship Step 3 expected 2 narrative pills, got ${wpNarrPills}`);

    // v0.2.5 Guard 1 — Family Worship Step 4 SVG Guard (prevents textContent SVG regression)
    await page.click("#bsfa-wp-next");
    await page.waitForTimeout(200);
    const wpStep4 = await page.evaluate(() => {
      const counter = (document.getElementById("bsfa-wp-counter")?.textContent || "").trim();
      const nextBtn = document.getElementById("bsfa-wp-next");
      return {
        counter,
        hasSvg: Boolean(nextBtn && nextBtn.querySelector("svg")),
        text: nextBtn ? (nextBtn.textContent || "") : ""
      };
    });
    assert(wpStep4.counter.includes("4 / 4"), `v0.2.5 Guard 1: Expected Family Worship Step 4 counter "4 / 4", got "${wpStep4.counter}"`);
    assert(wpStep4.hasSvg, "v0.2.5 Guard 1: #bsfa-wp-next on Step 4 must contain a real <svg> element (#bsfa-wp-next svg)");
    assert(!wpStep4.text.includes("<svg"), `v0.2.5 Guard 1: #bsfa-wp-next textContent must not contain raw "<svg" (got "${wpStep4.text}")`);

    await page.click("#bsfa-wp-close");
    await page.waitForTimeout(200);
    const wpUnlocked = await page.evaluate(() => !document.body.classList.contains("worship-mode-open") && document.body.style.position === "");
    assert(wpUnlocked, "J2: Closing Family Worship did not release background body scroll lock");
  }

  // P2 #3a: Verify in-study Feedback trigger (#btn-report-footer) opens #report-modal
  const reportBtnVisible = await page.isVisible("#btn-report-footer");
  assert(reportBtnVisible, "J1: Missing in-study Feedback button (#btn-report-footer)");
  if (reportBtnVisible) {
    await page.click("#btn-report-footer");
    await page.waitForTimeout(250);
    const reportOpen = await page.evaluate(() => !document.getElementById("report-modal")?.classList.contains("hidden"));
    assert(reportOpen, "J1: Clicking #btn-report-footer did not open #report-modal");
    await page.click("#btn-close-report");
    await page.waitForTimeout(150);
  }

  // Journey 3: Bible Drawer NKRV + Mandatory (재)대한성서공회 Copyright Footer
  await page.evaluate(() => {
    if (typeof openBibleDrawer === "function") openBibleDrawer(1, 1, 1, 3);
  });
  await page.waitForTimeout(500);
  const j3 = await page.evaluate(() => {
    const badge = document.getElementById("lbl-bible-trans-badge")?.textContent || "";
    const footer = document.querySelector(".bsfa-nkrv-footer")?.textContent || "";
    return { badge, footer };
  });
  assert(j3.badge.includes("개역개정"), `J3: Bible Drawer badge expected 개역개정, got "${j3.badge}"`);
  assert(j3.footer.includes("대한성서공회"), `J3: Missing mandatory 대한성서공회 copyright footer`);
  // v0.2.5 Regression Guard: Bible Audio Bar zero right-edge clipping (even in widest 한/영 state)
  const audioLayout = await page.evaluate(() => {
    const bar = document.getElementById("bible-audio-bar");
    const langBtn = document.getElementById("btn-bible-audio-lang");
    if (!bar) return { missing: true };
    const wasHidden = langBtn ? langBtn.classList.contains("hidden") : false;
    if (langBtn) langBtn.classList.remove("hidden");
    const barRect = bar.getBoundingClientRect();
    const overflowX = Math.max(0, Math.round(bar.scrollWidth - bar.clientWidth));
    const clipped = [];
    bar.querySelectorAll("button").forEach((btn) => {
      if (btn.classList.contains("hidden")) return;
      const r = btn.getBoundingClientRect();
      if (r.width > 0 && r.right > barRect.right + 1.5) {
        clipped.push({ id: btn.id, text: (btn.textContent || "").trim(), overPx: Math.round(r.right - barRect.right) });
      }
    });
    if (langBtn && wasHidden) langBtn.classList.add("hidden");
    return { missing: false, overflowX, clipped };
  });
  assert(!audioLayout.missing, "v0.2.5 J3: #bible-audio-bar missing");
  assert(audioLayout.overflowX <= 1, `v0.2.5 J3: #bible-audio-bar horizontal overflow ${audioLayout.overflowX}px`);
  assert(
    audioLayout.clipped.length === 0,
    `v0.2.5 J3: Bible audio button(s) clipped past right edge: ${JSON.stringify(audioLayout.clipped)}`
  );
  // v0.2.6 Regression Guard: Bible Half-Sheet Split toggle works on mobile
  const halfBtnVisible = await page.isVisible("#btn-bible-half-sheet");
  assert(halfBtnVisible, "v0.2.6 J3: Missing mobile Half-Sheet toggle (#btn-bible-half-sheet)");
  if (halfBtnVisible) {
    await page.click("#btn-bible-half-sheet");
    await page.waitForTimeout(150);
    const isHalf = await page.evaluate(() => document.getElementById("bible-drawer-backdrop")?.classList.contains("is-half-sheet"));
    assert(isHalf, "v0.2.6 J3: Clicking #btn-bible-half-sheet did not activate .is-half-sheet split mode");
    await page.click("#btn-bible-half-sheet");
    await page.waitForTimeout(100);
  }
  // v0.2.8 QC Gate: Zero 84px dead grey bottom gap + visible drag handle + swipe-down-to-dismiss
  const drawerLayout = await page.evaluate(() => {
    const backdrop = document.getElementById("bible-drawer-backdrop");
    const sheet = backdrop?.querySelector(".bible-drawer");
    const foot = backdrop?.querySelector(".bible-drawer-foot");
    const handle = backdrop?.querySelector(".drawer-drag-handle");
    if (!sheet || !foot || !handle) return null;
    const cs = getComputedStyle(sheet);
    const sr = sheet.getBoundingClientRect();
    const fr = foot.getBoundingClientRect();
    const hr = handle.getBoundingClientRect();
    return {
      paddingBottom: parseFloat(cs.paddingBottom) || 0,
      bottomGapPx: Math.round(sr.bottom - fr.bottom),
      handleHeight: Math.round(hr.height),
      handleWidth: Math.round(hr.width)
    };
  });
  assert(Boolean(drawerLayout), "v0.2.8 J3: Missing .bible-drawer / .bible-drawer-foot / .drawer-drag-handle");
  if (drawerLayout) {
    assert(drawerLayout.paddingBottom <= 1, `v0.2.8 J3: Expected .bible-drawer padding-bottom <= 1px (no 84px dead gap), got ${drawerLayout.paddingBottom}px`);
    assert(Math.abs(drawerLayout.bottomGapPx) <= 2, `v0.2.8 J3: .bible-drawer-foot not flush with drawer bottom (gap=${drawerLayout.bottomGapPx}px)`);
    assert(drawerLayout.handleHeight > 0 && drawerLayout.handleWidth > 0, "v0.2.8 J3: .drawer-drag-handle not visible on mobile viewport");
  }
  const swipedClosed = await page.evaluate(async () => {
    const backdrop = document.getElementById("bible-drawer-backdrop");
    const handle = backdrop?.querySelector(".drawer-drag-handle");
    if (!backdrop || !handle) return false;
    const makeTouchEvent = (type, y) => {
      const t = { clientX: 195, clientY: y, identifier: 1, target: handle };
      const ev = new Event(type, { bubbles: true, cancelable: true });
      Object.defineProperty(ev, "touches", { value: type === "touchend" ? [] : [t] });
      Object.defineProperty(ev, "changedTouches", { value: [t] });
      return ev;
    };
    handle.dispatchEvent(makeTouchEvent("touchstart", 120));
    handle.dispatchEvent(makeTouchEvent("touchmove", 170));
    handle.dispatchEvent(makeTouchEvent("touchmove", 250));
    handle.dispatchEvent(makeTouchEvent("touchend", 250));
    await new Promise((r) => setTimeout(r, 320));
    return backdrop.classList.contains("hidden");
  });
  assert(swipedClosed, "v0.2.8 J3: Swipe-down on .drawer-drag-handle did not dismiss #bible-drawer-backdrop");
  if (!swipedClosed) {
    await page.click("#btn-close-bible-drawer");
  }
  await page.waitForTimeout(200);

  // Journey 4: Journal Tab -> + 새 메모 -> Back Button Tab Retention
  await page.evaluate(() => window.BSFA_Shell?.setTab("journal"));
  await page.waitForTimeout(250);
  // v0.1.13 (b): Single canonical Journal search input (#bsfa-jfeed-search, zero duplicates)
  const journalSearchCount = await page.evaluate(() => document.querySelectorAll('#bsfa-v1-journal input[type="search"]').length);
  assert(journalSearchCount === 1, `v0.1.13: Expected exactly 1 Journal search input, got ${journalSearchCount}`);
  await page.click("#bsfa-jfeed-new-btn");
  await page.waitForTimeout(300);
  const notesOpen = await page.evaluate(() => !document.getElementById("notes-drawer-backdrop")?.classList.contains("hidden"));
  assert(notesOpen, "J4: Clicking + 새 메모 did not open Notes drawer");
  await page.evaluate(() => history.back());
  await page.waitForTimeout(350);
  const j4After = await page.evaluate(() => ({
    notesClosed: document.getElementById("notes-drawer-backdrop")?.classList.contains("hidden"),
    activeTab: document.body.getAttribute("data-v1-tab")
  }));
  assert(j4After.notesClosed, "J4: Back button did not close Notes drawer");
  assert(j4After.activeTab === "journal", `J4: Back button jumped away from journal to "${j4After.activeTab}"`);
  const emptyNoteCount = await page.evaluate(() => {
    try {
      const raw = JSON.parse(localStorage.getItem("bsfa_notes_v2") || '{"notes":[]}');
      return (raw.notes || []).length;
    } catch (_) { return -1; }
  });
  assert(emptyNoteCount === 0, `J4: Opening & closing Notes without typing leaked ${emptyNoteCount} empty draft(s)`);

  // Journey 5: Progress Modal Book Click -> Switches to Study Tab
  await page.click("#bsfa-journal-prog-card");
  await page.waitForTimeout(350);
  await page.click("#tab-prog-bible");
  await page.waitForTimeout(300);
  const progBookBtn = await page.$("#progress-modal [data-prog-book]");
  assert(Boolean(progBookBtn), "J5: Missing [data-prog-book] button in Progress Bible tab");
  if (progBookBtn) {
    await progBookBtn.click();
    await page.waitForTimeout(350);
    const activeTabAfterProg = await page.evaluate(() => document.body.getAttribute("data-v1-tab"));
    assert(activeTabAfterProg === "study", `J5: Clicking book in Progress expected study tab, got "${activeTabAfterProg}"`);
  } else {
    await page.click("#btn-close-progress-modal");
  }

  // Journey 6: More Tab -> About (with 대한성서공회) & App Guide Modal
  await page.evaluate(() => window.BSFA_Shell?.setTab("more"));
  await page.waitForTimeout(250);
  // v0.1.13 (b): More Export Markdown button visible
  const moreExportMdVisible = await page.isVisible("#bsfa-more-export-md-btn");
  assert(moreExportMdVisible, "v0.1.13: Missing More Export Markdown button (#bsfa-more-export-md-btn) in More tab");
  await page.click("#bsfa-more-about-btn");
  await page.waitForTimeout(300);
  const aboutText = await page.textContent("#left-about-content");
  assert((aboutText || "").includes("대한성서공회"), "J6: More -> About panel missing 대한성서공회 copyright credit");
  await page.evaluate(() => {
    if (typeof window.closeLeftDrawer === "function") window.closeLeftDrawer(false);
  });
  await page.waitForTimeout(200);

  await page.click("#bsfa-more-tips-btn");
  await page.waitForTimeout(300);
  const guideOpen = await page.evaluate(() => !document.getElementById("bsfa-app-guide-modal")?.classList.contains("hidden"));
  assert(guideOpen, "J6: More -> App Guide button did not open #bsfa-app-guide-modal");
  await page.click("#bsfa-ag-done-btn");
  await page.waitForTimeout(200);

  // v0.2.5 Guard 4 — Bilingual Privacy Notice Guard (KM & EM in More tab)
  await page.evaluate(() => window.BSFA_Shell?.setTab("more"));
  await page.waitForTimeout(200);
  const privacyKm = await page.evaluate(() => {
    const titleEl = document.getElementById("bsfa-more-privacy-title");
    const bodyEl = document.getElementById("bsfa-more-privacy-body");
    const isVis = (el) => {
      if (!el) return false;
      const st = window.getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return st.display !== "none" && st.visibility !== "hidden" && r.width > 0 && r.height > 0;
    };
    return {
      titleVisible: isVis(titleEl),
      bodyVisible: isVis(bodyEl),
      title: (titleEl?.textContent || "").trim(),
      body: (bodyEl?.textContent || "").trim()
    };
  });
  assert(
    privacyKm.titleVisible && privacyKm.title.includes("개인정보"),
    `v0.2.5 Guard 4 (KM): Expected visible #bsfa-more-privacy-title containing "개인정보", got "${privacyKm.title}" (visible=${privacyKm.titleVisible})`
  );
  assert(
    privacyKm.bodyVisible && privacyKm.body.length > 0,
    `v0.2.5 Guard 4 (KM): Expected visible non-empty #bsfa-more-privacy-body (visible=${privacyKm.bodyVisible}, len=${privacyKm.body.length})`
  );

  // Switch to EM mode for Guard 4 (EM) and Guard 5
  await page.click('#bsfa-v1-more [data-v1-lang="em"]');
  await page.waitForTimeout(450);
  const privacyEm = await page.evaluate(() => {
    const titleEl = document.getElementById("bsfa-more-privacy-title");
    const bodyEl = document.getElementById("bsfa-more-privacy-body");
    const isVis = (el) => {
      if (!el) return false;
      const st = window.getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return st.display !== "none" && st.visibility !== "hidden" && r.width > 0 && r.height > 0;
    };
    return {
      titleVisible: isVis(titleEl),
      bodyVisible: isVis(bodyEl),
      title: (titleEl?.textContent || "").trim(),
      body: (bodyEl?.textContent || "").trim()
    };
  });
  assert(
    privacyEm.titleVisible && privacyEm.title.includes("Privacy Notice"),
    `v0.2.5 Guard 4 (EM): Expected visible #bsfa-more-privacy-title containing "Privacy Notice", got "${privacyEm.title}" (visible=${privacyEm.titleVisible})`
  );
  assert(
    privacyEm.bodyVisible && privacyEm.body.length > 0,
    `v0.2.5 Guard 4 (EM): Expected visible non-empty #bsfa-more-privacy-body (visible=${privacyEm.bodyVisible}, len=${privacyEm.body.length})`
  );

  // v0.2.5 Guard 5 — EM Full (66) Dead-End & "Disect" Typo Guard in Progress Modal
  await page.evaluate(() => window.BSFA_Shell?.setTab("journal"));
  await page.waitForTimeout(250);
  await page.click("#bsfa-journal-prog-card");
  await page.waitForTimeout(350);
  await page.click("#tab-prog-bible");
  await page.waitForTimeout(300);
  const progEmCheck = await page.evaluate(() => {
    const modal = document.getElementById("progress-modal");
    const fullBtns = modal ? [...modal.querySelectorAll('[data-prog-mode="full"]')].filter(el => {
      const st = window.getComputedStyle(el);
      return st.display !== "none" && st.visibility !== "hidden";
    }) : [];
    const text = modal ? (modal.innerText || modal.textContent || "") : "";
    return {
      fullBtnCount: fullBtns.length,
      hasDisectTypo: /\bDisect\b/i.test(text),
      hasFull66Label: text.includes("Full (66)")
    };
  });
  assert(
    progEmCheck.fullBtnCount === 0 && !progEmCheck.hasFull66Label,
    `v0.2.5 Guard 5: EM Progress Modal should hide Full (66) when EM has 0 full studies (fullBtnCount=${progEmCheck.fullBtnCount}, hasFull66Label=${progEmCheck.hasFull66Label})`
  );
  assert(
    !progEmCheck.hasDisectTypo,
    `v0.2.5 Guard 5: EM Progress Modal visible text must not contain typo "Disect"`
  );
  await page.click("#btn-close-progress-modal");
  await page.waitForTimeout(200);
  // Restore KM mode for remaining journeys
  await page.evaluate(() => window.BSFA_Shell?.setTab("more"));
  await page.waitForTimeout(150);
  await page.click('#bsfa-v1-more [data-v1-lang="km"]');
  await page.waitForTimeout(350);

  // Journey 7: Journal Cloud Sync Pill + Seeded Note 1-Tap Share Button
  await page.evaluate(() => {
    localStorage.setItem("bsfa_notes_v2", JSON.stringify({
      notes: [{
        id: "e2e-note-1",
        type: "qt",
        title: "창세기 1:1-3 묵상",
        text: "태초에 말씀으로 창조하신 하나님께 감사드립니다.",
        date: "2026-12-24",
        updatedAt: Date.now()
      }]
    }));
    window.BSFA_Shell?.setTab("journal");
  });
  await page.waitForTimeout(300);
  const j7 = await page.evaluate(() => ({
    syncPillVisible: Boolean(document.getElementById("bsfa-journal-sync-pill")),
    shareBtnCount: document.querySelectorAll("#bsfa-jfeed-list .bsfa-jfeed-share-btn").length
  }));
  assert(j7.syncPillVisible, "J7b: Missing live Cloud Sync status pill (#bsfa-journal-sync-pill) in Journal header");
  assert(j7.shareBtnCount >= 1, `J7c: Expected >=1 inline Share button on Journal notes, got ${j7.shareBtnCount}`);

  // Journey 8: Live Offline Banner toggles cleanly on offline/online events
  const j8 = await page.evaluate(() => {
    const orig = Object.getOwnPropertyDescriptor(Navigator.prototype, "onLine");
    Object.defineProperty(navigator, "onLine", { configurable: true, get: () => false });
    window.dispatchEvent(new Event("offline"));
    const shownWhenOffline = !document.getElementById("bsfa-offline-banner")?.classList.contains("hidden");
    Object.defineProperty(navigator, "onLine", { configurable: true, get: () => true });
    window.dispatchEvent(new Event("online"));
    const hiddenWhenOnline = document.getElementById("bsfa-offline-banner")?.classList.contains("hidden");
    if (orig) Object.defineProperty(Navigator.prototype, "onLine", orig);
    return { shownWhenOffline, hiddenWhenOnline };
  });
  assert(j8.shownWhenOffline, "J8: Offline banner did not appear on offline event");
  assert(j8.hiddenWhenOnline, "J8: Offline banner did not hide on online event");

  // v0.2.6 Regression Guard: Topbar Refresh + 1-Tap Feedback (zero clipping on 375px) + Reader More Feedback tile
  await page.evaluate(() => window.BSFA_Shell?.setTab("today"));
  await page.waitForTimeout(200);
  const topbarCheck = await page.evaluate(() => {
    const bar = document.getElementById("bsfa-v1-topbar");
    const refBtn = document.getElementById("bsfa-v1-refresh-btn");
    const fbBtn = document.getElementById("bsfa-v1-feedback-btn");
    const moreFb = document.getElementById("more-feedback-btn");
    const ptr = document.getElementById("bsfa-ptr-indicator");
    if (!bar) return { missing: true };
    const barRect = bar.getBoundingClientRect();
    const clipped = [];
    bar.querySelectorAll("button").forEach((b) => {
      const r = b.getBoundingClientRect();
      if (r.width > 0 && r.right > barRect.right + 1.5) {
        clipped.push({ id: b.id, overPx: Math.round(r.right - barRect.right) });
      }
    });
    return {
      missing: false,
      hasRefresh: Boolean(refBtn && typeof window.bsfaAppRefresh === "function"),
      hasTopbarFb: Boolean(fbBtn),
      hasMoreFb: Boolean(moreFb),
      hasPtr: Boolean(ptr),
      clipped
    };
  });
  assert(!topbarCheck.missing, "v0.2.6: #bsfa-v1-topbar missing");
  assert(topbarCheck.hasRefresh, "v0.2.6: Missing #bsfa-v1-refresh-btn or window.bsfaAppRefresh");
  assert(topbarCheck.hasTopbarFb, "v0.2.6: Missing #bsfa-v1-feedback-btn in topbar");
  assert(topbarCheck.hasMoreFb, "v0.2.6: Missing #more-feedback-btn tile in Reader #more-popover");
  assert(topbarCheck.hasPtr, "v0.2.6: Missing #bsfa-ptr-indicator for PWA Pull-to-Refresh");
  assert(topbarCheck.clipped.length === 0, `v0.2.6: Topbar button(s) clipped on 375px: ${JSON.stringify(topbarCheck.clipped)}`);
  await page.click("#bsfa-v1-feedback-btn");
  await page.waitForTimeout(200);
  const fbModalOpen = await page.evaluate(() => !document.getElementById("report-modal")?.classList.contains("hidden"));
  assert(fbModalOpen, "v0.2.6: Clicking topbar #bsfa-v1-feedback-btn did not open #report-modal");
  await page.click("#btn-close-report");
  await page.waitForTimeout(150);

  // v0.2.9 QC Gate: iOS Left-Edge Swipe-Back pill, bsfaHaptic, and unified overlay back-stack
  const v029Check = await page.evaluate(async () => {
    const hasPill = Boolean(document.getElementById("bsfa-edge-back-pill"));
    const hasHaptic = typeof window.bsfaHaptic === "function";
    const qtHist = document.getElementById("bsfa-qt-history-modal");
    let overlayClosed = false;
    if (qtHist && typeof window.bsfaCloseTopActiveOverlay === "function") {
      qtHist.classList.remove("hidden");
      window.bsfaCloseTopActiveOverlay(false);
      overlayClosed = qtHist.classList.contains("hidden");
    }
    return { hasPill, hasHaptic, overlayClosed };
  });
  assert(v029Check.hasPill, "v0.2.9: Missing #bsfa-edge-back-pill for iOS left-edge swipe-back");
  assert(v029Check.hasHaptic, "v0.2.9: Missing window.bsfaHaptic helper");
  assert(v029Check.overlayClosed, "v0.2.9: bsfaCloseTopActiveOverlay did not close #bsfa-qt-history-modal");

  return failures;
}

let browser;
try {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/`;

  console.log("[smoke_test] Launching Chromium for 3-viewport + 8-journey E2E gate...");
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
    await context.addInitScript(() => {
      try {
        localStorage.setItem("bsfa_lang", "km");
        localStorage.setItem("bsfa_tips_tour_done", "1");
        localStorage.setItem("bsfa_sync_prompt_dismissed", "1");
        localStorage.setItem("bsfa_device_id", "legacy-test-uuid");
        localStorage.setItem("bsfa_lastBible", JSON.stringify({ bookOrder: 44, chapter: 2, ts: Date.now() }));
      } catch (_) {}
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
      let payload = MOCK_MANIFEST_ALL;
      if (reqUrl.includes("living_life.json")) payload = MOCK_LIVING_LIFE;
      else if (reqUrl.includes("maeil_bible.json")) payload = MOCK_MAEIL_BIBLE;
      else if (reqUrl.includes("release.json")) payload = MOCK_RELEASE;
      else if (reqUrl.includes("/studies/")) {
        const id = path.basename(reqUrl.split("?")[0], ".json");
        payload = MOCK_STUDIES_BY_ID[id] || MOCK_DEFAULT_STUDY;
      } else if (reqUrl.includes("/bible/km/")) payload = MOCK_BIBLE_KM;
      else if (reqUrl.includes("/bible/em/")) payload = MOCK_BIBLE_EM;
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

    let journeyFailures = [];
    if (vp.name === "mobile") {
      journeyFailures = await runMobileInteractiveJourneys(page);
      console.log(`[smoke_test] mobile E2E 8-journey click-through: ${journeyFailures.length === 0 ? "PASS" : `FAIL (${journeyFailures.length})`}`);
    }

    const overflowPx = metrics.scrollWidth - metrics.clientWidth;
    console.log(
      `[smoke_test] ${vp.name} (${vp.width}x${vp.height}): stylesheets=${metrics.stylesheetCount}, overflow=${overflowPx}px, errors=${consoleErrors.length + pageErrors.length + localFailedResponses.length}, journeyFailures=${journeyFailures.length}`
    );

    if (
      !metrics.hasBody ||
      metrics.stylesheetCount === 0 ||
      overflowPx > 2 ||
      consoleErrors.length > 0 ||
      pageErrors.length > 0 ||
      localFailedResponses.length > 0 ||
      journeyFailures.length > 0
    ) {
      viewportFailures.push({
        viewport: `${vp.name} (${vp.width}x${vp.height})`,
        metrics,
        overflowPx,
        consoleErrors,
        pageErrors,
        localFailedResponses,
        journeyFailures
      });
    }
    await context.close();
  }

  if (viewportFailures.length > 0) {
    console.error("SMOKE TEST FAILED", JSON.stringify(viewportFailures, null, 2));
    process.exitCode = 1;
  } else {
    console.log("PASS: 3-viewport + 8-journey E2E click-through smoke test passed with 0 errors and 0 overflow.");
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
