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

  for (const route of ROUTES) {
    const res = await page.goto(BASE + route, { waitUntil: "networkidle" });
    if (!res || res.status() >= 400) record(`${route}: HTTP ${res?.status()}`);
    await page.waitForTimeout(250);
    await checkOverflow(page, `desktop ${route}`);
    const broken = await page.evaluate(() =>
      [...document.images].filter((img) => !img.complete || img.naturalWidth === 0).map((i) => i.src),
    );
    if (broken.length) record(`${route}: broken images ${broken.join(", ")}`);
  }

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
  // may be 0 if least-busy is empty day — click a busy mini day
  if (cards === 0) {
    const busy = page.locator(".ybl-mini-day").nth(20);
    await busy.click();
  }
  await page.waitForTimeout(200);
  const lonelyDash = await page.locator(".ybl-person-card").evaluateAll((nodes) =>
    nodes.some((n) => /^\s*·/.test(n.textContent || "")),
  );
  if (lonelyDash) record("admin person cards still start with lonely dash");

  await page.screenshot({
    path: path.join(MEDIA, "polish-heatmap.png"),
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
  await page.screenshot({
    path: path.join(MEDIA, "polish-mobile.png"),
    fullPage: false,
  });

  for (const route of ["/puan", "/yogunluk-takvimi", "/plan", "/mentorler"]) {
    await page.goto(BASE + route, { waitUntil: "networkidle" });
    await page.waitForTimeout(200);
    await checkOverflow(page, `mobile ${route}`);
  }

  if (consoleErrors.length) {
    for (const e of consoleErrors.slice(0, 20)) record(`console: ${e}`);
  }

  await browser.close();

  if (failures.length) {
    console.log(`\n${failures.length} failure(s)`);
    process.exit(1);
  }
  console.log("SMOKE OK", ROUTES.length, "routes + mobile");
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
