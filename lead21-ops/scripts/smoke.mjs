import { chromium } from "playwright";
import fs from "fs";
import path from "path";

const BASE = process.env.SMOKE_BASE || "http://127.0.0.1:4173";
const MEDIA = "/cursor/stores/bc-a6ef9bdd-7880-433a-9b98-7cc3ecc4f799/media";
fs.mkdirSync(MEDIA, { recursive: true });

const ROUTES = [
  "/",
  "/hub",
  "/puan",
  "/yogunluk-takvimi",
  "/fellows",
  "/fellows/Atakan%20Turp%C3%A7u",
  "/mentorler",
  "/mail",
  "/plan",
  "/rapor",
  "/gorevler",
  "/takvim",
  "/sss",
  "/gizlilik",
];

const failures = [];

function record(msg) {
  failures.push(msg);
  console.error("FAIL:", msg);
}

async function checkOverflow(page, label) {
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    return {
      scrollWidth: doc.scrollWidth,
      clientWidth: doc.clientWidth,
      bodyScroll: document.body.scrollWidth,
    };
  });
  if (overflow.scrollWidth > overflow.clientWidth + 2) {
    record(`${label}: horizontal overflow ${overflow.scrollWidth} > ${overflow.clientWidth}`);
  }
}

async function assertNoWarnCounter(page, label) {
  const hit = await page.evaluate(() => {
    const text = document.body?.innerText || "";
    const patterns = [/uyarı sayacı/i, /uyarı\s*×/i, /uyarı\s*\+/i, /doz sayac/i];
    return patterns.filter((re) => re.test(text)).map((re) => String(re));
  });
  if (hit.length) record(`${label}: warn-counter copy still visible (${hit.join(", ")})`);
}

async function run() {
  const browser = await chromium.launch({ headless: true });
  const desktop = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const page = await desktop.newPage();
  const consoleErrors = [];
  page.on("pageerror", (e) => consoleErrors.push(String(e)));
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });

  // Seed prefs so invite doesn't steal focus unexpectedly mid-route
  await page.addInitScript(() => {
    localStorage.setItem("lead21-tour-invite-v1", "1");
    localStorage.setItem("lead21-theme-v1", "dark");
    // Drop legacy demo caches so Excel v7 seed boots clean
    for (const k of [
      "lead21-ops-v8",
      "lead21-ops-v7",
      "lead21-ops-v6",
      "lead21-ops-v5",
      "lead21-ops-v4",
      "lead21-ops-v3",
      "lead21-ops-v2",
    ]) {
      localStorage.removeItem(k);
    }
  });

  for (const route of ROUTES) {
    const res = await page.goto(BASE + route, { waitUntil: "networkidle" });
    if (!res || res.status() >= 400) record(`${route}: HTTP ${res?.status()}`);
    await page.waitForTimeout(250);
    await checkOverflow(page, `desktop ${route}`);
    await assertNoWarnCounter(page, `desktop ${route}`);
    const broken = await page.evaluate(() =>
      [...document.images].filter((img) => !img.complete || img.naturalWidth === 0).map((i) => i.src),
    );
    if (broken.length) record(`${route}: broken images ${broken.join(", ")}`);
  }

  // Theme toggle dark → light → dark
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  const lightBtn = page.locator('.theme-toggle:not(.compact) button:has-text("Açık")').first();
  await lightBtn.click();
  await page.waitForTimeout(200);
  const themeLight = await page.evaluate(() => document.documentElement.getAttribute("data-theme"));
  if (themeLight !== "light") record(`theme: expected light, got ${themeLight}`);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(150);
  await checkOverflow(page, "desktop light /");
  // Light surfaces must not keep dark row gradients
  const darkRows = await page.evaluate(() => {
    const rows = [...document.querySelectorAll(".pick-row")].slice(0, 6);
    return rows.filter((el) => {
      const bg = getComputedStyle(el).backgroundColor;
      // rgb(r,g,b) — reject near-black cards in light mode
      const m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      if (!m) return false;
      const [, r, g, b] = m.map(Number);
      return r + g + b < 120;
    }).length;
  });
  if (darkRows > 0) record(`light theme: ${darkRows} pick-row(s) still dark`);
  await page.screenshot({
    path: path.join(MEDIA, "polish-light.png"),
    fullPage: false,
  });
  await page.locator('.theme-toggle:not(.compact) button:has-text("Koyu")').first().click();
  await page.waitForTimeout(150);
  const themeDark = await page.evaluate(() => document.documentElement.getAttribute("data-theme"));
  if (themeDark !== "dark") record(`theme: expected dark, got ${themeDark}`);

  // Live tour open / next / finish
  await page.getByRole("button", { name: "Canlı Rehber" }).first().click();
  await page.waitForTimeout(400);
  const tourOpen = await page.locator(".tour-root").count();
  if (!tourOpen) record("tour: overlay did not open");
  await page.screenshot({
    path: path.join(MEDIA, "polish-guide.png"),
    fullPage: false,
  });
  await page.getByRole("button", { name: "İleri" }).click();
  await page.waitForTimeout(500);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(200);
  const tourClosed = await page.locator(".tour-root").count();
  if (tourClosed) record("tour: Escape did not close overlay");

  // Yoğunluk interactions
  await page.goto(BASE + "/yogunluk-takvimi", { waitUntil: "networkidle" });
  await page.getByRole("tab", { name: /Fellow/i }).click();
  await page.waitForTimeout(200);
  const dayBtn = page.locator(".ybl-day").nth(10);
  await dayBtn.click();
  await page.getByRole("tab", { name: /Erşen/i }).click();
  await page.waitForTimeout(200);
  await page.locator(".ybl-suggest-card").first().click();
  const cards = await page.locator(".ybl-person-card").count();
  if (cards === 0) {
    const busy = page.locator(".ybl-mini-day").nth(20);
    await busy.click();
  }
  await page.waitForTimeout(200);

  // Bonus hover tooltip on Puan Durumu
  await page.goto(BASE + "/puan", { waitUntil: "networkidle" });
  const bonusAnchor = page.locator(".bonus-tip-anchor").first();
  if ((await bonusAnchor.count()) === 0) {
    record("scores: no bonus tip anchors (seed bonuses missing?)");
  } else {
    await bonusAnchor.hover();
    await page.waitForTimeout(200);
    const tip = page.locator(".bonus-tip-pop");
    if ((await tip.count()) === 0) record("scores: bonus tooltip did not open on hover");
    else {
      const tipText = await tip.innerText();
      if (!/p\b/i.test(tipText) || tipText.length < 8) record("scores: bonus tooltip empty/weak");
    }
  }

  await page.goto(BASE + "/mail", { waitUntil: "networkidle" });
  await assertNoWarnCounter(page, "mail");
  const sendLabel = await page.locator("[data-tour='mail-send']").innerText();
  if (/uyarı|sayac|\+1/i.test(sendLabel)) record(`mail send label polluted: ${sendLabel}`);
  const planOpt = await page.locator("select.select option").first().textContent();
  if (planOpt && /^\d{4}-\d{2}-\d{2}/.test(planOpt.trim())) {
    record(`mail: plan deadline still ISO (${planOpt.trim()})`);
  }
  await page.screenshot({
    path: path.join(MEDIA, "polish-mail.png"),
    fullPage: false,
  });

  await page.goto(BASE + "/fellows", { waitUntil: "networkidle" });
  await page.screenshot({
    path: path.join(MEDIA, "polish-fellows.png"),
    fullPage: false,
  });

  await page.goto(BASE + "/fellows/Atakan%20Turp%C3%A7u", { waitUntil: "networkidle" });
  await assertNoWarnCounter(page, "fellow-detail");
  await page.screenshot({
    path: path.join(MEDIA, "polish-fellow-detail.png"),
    fullPage: false,
  });

  await page.goto(BASE + "/mentorler", { waitUntil: "networkidle" });
  await assertNoWarnCounter(page, "mentors");
  await page.screenshot({
    path: path.join(MEDIA, "polish-mentors.png"),
    fullPage: false,
  });

  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.screenshot({
    path: path.join(MEDIA, "polish-home.png"),
    fullPage: false,
  });

  // Mobile
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await checkOverflow(page, "mobile /");
  const topbar = await page.locator(".mobile-topbar").isVisible();
  if (!topbar) record("mobile topbar missing");
  await page.locator(".nav-toggle").click();
  await page.waitForTimeout(250);
  const open = await page.locator(".app-shell.nav-open").count();
  if (!open) record("mobile drawer did not open");
  const brandInDrawer = await page.locator("#side-nav .brand-mark").isVisible();
  if (!brandInDrawer) record("mobile drawer missing LEAD21 brand mark");
  const closeBtn = await page.locator("#side-nav .nav-close").isVisible();
  if (!closeBtn) record("mobile drawer missing close button");
  const guideInDrawer = await page.locator("#side-nav .tour-trigger").isVisible();
  if (!guideInDrawer) record("mobile drawer missing Canlı Rehber");
  await page.screenshot({
    path: path.join(MEDIA, "polish-mobile.png"),
    fullPage: false,
  });

  for (const route of ["/puan", "/yogunluk-takvimi", "/plan", "/mentorler", "/mail", "/fellows"]) {
    await page.goto(BASE + route, { waitUntil: "networkidle" });
    await page.waitForTimeout(200);
    await checkOverflow(page, `mobile ${route}`);
    await assertNoWarnCounter(page, `mobile ${route}`);
  }

  if (consoleErrors.length) {
    for (const e of consoleErrors.slice(0, 20)) record(`console: ${e}`);
  }

  await browser.close();

  // Source scan
  const srcRoot = path.resolve("src");
  const re = /uyarı sayacı|uyarı\s*×|uyarı\s*\+/;
  function walk(dir) {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(p);
      else if (/\.(tsx?|css|mjs|md)$/.test(ent.name)) {
        const txt = fs.readFileSync(p, "utf8");
        if (re.test(txt)) record(`source hit ${p}`);
      }
    }
  }
  walk(srcRoot);

  if (failures.length) {
    console.log(`\n${failures.length} failure(s)`);
    process.exit(1);
  }
  console.log("SMOKE OK", ROUTES.length, "routes + mobile + theme + tour");
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
