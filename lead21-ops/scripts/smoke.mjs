import { chromium } from "playwright";
import fs from "fs";
import path from "path";

const BASE = process.env.SMOKE_BASE || "http://127.0.0.1:4173";
const MEDIA = "/cursor/stores/bc-a6ef9bdd-7880-433a-9b98-7cc3ecc4f799/media";
fs.mkdirSync(MEDIA, { recursive: true });

const ROUTES_11 = [
  "/",
  "/hub",
  "/puan",
  "/yogunluk-takvimi",
  "/fellows",
  "/mentorler",
  "/mail",
  "/plan",
  "/rapor",
  "/gorevler",
  "/takvim",
];

const EXTRA_ROUTES = ["/fellows/Atakan%20Turp%C3%A7u", "/sss", "/gizlilik"];

const TOUR_PAGES = [
  { step: 1, route: "/", page: "Bu ay" },
  { step: 2, route: "/puan", page: "Puan Durumu" },
  { step: 3, route: "/yogunluk-takvimi", page: "Yoğunluk Takvimi" },
  { step: 4, route: "/fellows", page: "Fellow’lar" },
  { step: 5, route: "/mentorler", page: "Mentörler" },
  { step: 6, route: "/mail", page: "Mail zinciri" },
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

/** Reject near-black surfaces that still carry near-black text in light mode. */
async function assertLightContrast(page, label) {
  const bad = await page.evaluate(() => {
    const issues = [];
    const pick = [
      ".month-pill.active",
      ".theme-btn.active",
      ".filter-chip.active",
      ".chip.active",
      ".ybl-role-btn.active",
      ".btn:not(.ghost)",
      ".stat",
      ".panel",
      ".pick-row",
      ".input",
      ".select",
      ".month-strip",
    ];
    for (const sel of pick) {
      for (const el of [...document.querySelectorAll(sel)].slice(0, 8)) {
        const cs = getComputedStyle(el);
        const bg = cs.backgroundColor;
        const fg = cs.color;
        const bm = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
        const fm = fg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
        if (!bm || !fm) continue;
        const [, br, bg_, bb] = bm.map(Number);
        const [, fr, fg_, fb] = fm.map(Number);
        const bSum = br + bg_ + bb;
        const fSum = fr + fg_ + fb;
        // Dark-on-dark or light-on-light
        if (bSum < 140 && fSum < 140) {
          issues.push(`${sel} dark-on-dark bg=${bg} fg=${fg}`);
        }
        if (bSum > 600 && fSum > 600) {
          issues.push(`${sel} light-on-light bg=${bg} fg=${fg}`);
        }
      }
    }
    // Month strip must be ivory-ish; active pill brand red + white
    const strip = document.querySelector(".month-strip");
    if (strip) {
      const bg = getComputedStyle(strip).backgroundColor;
      const m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      if (m) {
        const sum = Number(m[1]) + Number(m[2]) + Number(m[3]);
        if (sum < 500) issues.push(`month-strip still dark (${bg})`);
      }
    }
    const active = document.querySelector(".month-pill.active");
    if (active) {
      const cs = getComputedStyle(active);
      const bg = cs.backgroundColor;
      const fg = cs.color;
      const bm = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      const fm = fg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      if (bm && fm) {
        const br = Number(bm[1]);
        const fSum = Number(fm[1]) + Number(fm[2]) + Number(fm[3]);
        if (br < 150 || fSum < 600) {
          issues.push(`month-pill.active not brand-red/white (bg=${bg} fg=${fg})`);
        }
      }
    }
    return issues.slice(0, 12);
  });
  for (const i of bad) record(`${label}: ${i}`);
}

async function assertGlobalToolsVisible(page, label) {
  const ok = await page.evaluate(() => {
    const tools = document.querySelector(".main-topbar .global-tools, .mobile-topbar .global-tools");
    if (!tools) return { ok: false, reason: "global-tools missing" };
    const r = tools.getBoundingClientRect();
    if (r.bottom < 0 || r.top > 120) return { ok: false, reason: `tools not in top strip top=${r.top}` };
    const theme = tools.querySelector('[data-tour="theme"]');
    const guide = tools.querySelector('[data-tour="guide-btn"]');
    if (!theme || !guide) return { ok: false, reason: "theme or guide missing in tools" };
    return { ok: true };
  });
  if (!ok.ok) record(`${label}: ${ok.reason}`);
}

async function assertTourStep(page, expected) {
  await page.waitForTimeout(450);
  const path = new URL(page.url()).pathname;
  if (path !== expected.route) {
    record(`tour step ${expected.step}: route ${path} != ${expected.route}`);
  }
  const pageLabel = await page.locator("[data-tour-page]").first().getAttribute("data-tour-page");
  if (pageLabel !== expected.page) {
    record(`tour step ${expected.step}: page label "${pageLabel}" != "${expected.page}"`);
  }
  const stepAttr = await page.locator("[data-tour-step]").first().getAttribute("data-tour-step");
  if (stepAttr !== `${expected.step}/6`) {
    record(`tour step ${expected.step}: step attr ${stepAttr}`);
  }
  const geom = await page.evaluate(() => {
    const spot = document.querySelector("[data-tour-spotlight]");
    const card = document.querySelector("[data-tour-card]");
    const sr = spot?.getBoundingClientRect();
    const cr = card?.getBoundingClientRect();
    const vh = window.innerHeight;
    const vw = window.innerWidth;
    return {
      hasSpot: !!spot,
      spotInView: sr
        ? sr.bottom > 0 && sr.top < vh && sr.right > 0 && sr.left < vw && sr.width > 8 && sr.height > 8
        : false,
      cardInView: cr
        ? cr.top >= -2 && cr.left >= -2 && cr.bottom <= vh + 2 && cr.right <= vw + 2
        : false,
      card: cr ? { t: cr.top, l: cr.left, b: cr.bottom, r: cr.right } : null,
    };
  });
  if (!geom.hasSpot) record(`tour step ${expected.step}: spotlight missing`);
  else if (!geom.spotInView) record(`tour step ${expected.step}: spotlight not in viewport`);
  if (!geom.cardInView) record(`tour step ${expected.step}: card overflows viewport ${JSON.stringify(geom.card)}`);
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

  await page.addInitScript(() => {
    localStorage.setItem("lead21-tour-invite-v1", "1");
    localStorage.setItem("lead21-theme-v1", "dark");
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

  for (const route of [...ROUTES_11, ...EXTRA_ROUTES]) {
    const res = await page.goto(BASE + route, { waitUntil: "networkidle" });
    if (!res || res.status() >= 400) record(`${route}: HTTP ${res?.status()}`);
    await page.waitForTimeout(200);
    await checkOverflow(page, `desktop ${route}`);
    await assertNoWarnCounter(page, `desktop ${route}`);
    const broken = await page.evaluate(() =>
      [...document.images].filter((img) => !img.complete || img.naturalWidth === 0).map((i) => i.src),
    );
    if (broken.length) record(`${route}: broken images ${broken.join(", ")}`);
  }

  // Global tools visible at scrollY=0
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.evaluate(() => window.scrollTo(0, 0));
  await assertGlobalToolsVisible(page, "desktop home");

  // Brand block: flame + Yenibirlider + 10. Dönem, no Ideal/Ops clutter
  const brandCheck = await page.evaluate(() => {
    const side = document.querySelector("#side-nav");
    const text = side?.innerText || "";
    const org = side?.querySelector(".brand-org")?.textContent?.trim() || "";
    return {
      hasFlame: !!side?.querySelector(".brand-flame-svg"),
      org,
      hasOrg: org === "Yenibirlider",
      hasPeriod: /10\.\s*Dönem/.test(text),
      hasOps: /Ops\s*·/.test(text),
      hasIdeal: /Ideal\s*925/i.test(text) || /baraj\s*%80/i.test(text),
      spacedOrg: /YENİ\s+BİR\s+LİDER/.test(text),
      allCaps: org === "YENİBİRLİDER",
    };
  });
  if (!brandCheck.hasFlame) record("brand: flame svg missing in side nav");
  if (!brandCheck.hasOrg) record(`brand: Yenibirlider missing (got "${brandCheck.org}")`);
  if (brandCheck.allCaps) record("brand: still all-caps YENİBİRLİDER");
  if (!brandCheck.hasPeriod) record("brand: 10. Dönem missing");
  if (brandCheck.hasOps) record("brand: Ops · still present");
  if (brandCheck.hasIdeal) record("brand: Ideal/baraj note still present");
  if (brandCheck.spacedOrg) record("brand: spaced YENİ BİR LİDER still present");

  // Theme toggle dark → light
  const lightBtn = page.locator('.main-topbar .theme-toggle button:has-text("Açık")').first();
  await lightBtn.click();
  await page.waitForTimeout(200);
  const themeLight = await page.evaluate(() => document.documentElement.getAttribute("data-theme"));
  if (themeLight !== "light") record(`theme: expected light, got ${themeLight}`);

  // Light mode: all 11 pages + fellow detail
  for (const route of [...ROUTES_11, "/fellows/Atakan%20Turp%C3%A7u"]) {
    await page.goto(BASE + route, { waitUntil: "networkidle" });
    await page.evaluate(() => {
      document.documentElement.setAttribute("data-theme", "light");
      localStorage.setItem("lead21-theme-v1", "light");
      window.scrollTo(0, 0);
    });
    await page.waitForTimeout(180);
    await assertLightContrast(page, `light ${route}`);
    await checkOverflow(page, `light ${route}`);
    const errsBefore = consoleErrors.length;
    await page.waitForTimeout(50);
    if (consoleErrors.length > errsBefore) {
      record(`light ${route}: console errors after visit`);
    }
  }

  // Required light screenshots
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.locator('.main-topbar .theme-toggle button:has-text("Açık")').first().click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(MEDIA, "polish-light-home.png"), fullPage: false });
  await page.screenshot({ path: path.join(MEDIA, "polish-light.png"), fullPage: false });

  await page.goto(BASE + "/puan", { waitUntil: "networkidle" });
  await page.locator('.main-topbar .theme-toggle button:has-text("Açık")').first().click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(250);
  const puanTheme = await page.evaluate(() => ({
    attr: document.documentElement.getAttribute("data-theme"),
    active: document.querySelector(".main-topbar .theme-btn.active")?.textContent?.trim(),
    wrapBg: getComputedStyle(document.querySelector(".table-wrap")).backgroundColor,
    monoFg: getComputedStyle(document.querySelector(".table td.mono")).color,
  }));
  if (puanTheme.attr !== "light") record(`puan screenshot: theme attr ${puanTheme.attr}`);
  if (puanTheme.active !== "Açık") record(`puan screenshot: active theme btn "${puanTheme.active}"`);
  {
    const m = puanTheme.wrapBg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if (m && Number(m[1]) + Number(m[2]) + Number(m[3]) < 500) {
      record(`puan: table-wrap still dark (${puanTheme.wrapBg})`);
    }
  }
  await page.screenshot({ path: path.join(MEDIA, "polish-light-puan.png"), fullPage: false });

  await page.goto(BASE + "/yogunluk-takvimi", { waitUntil: "networkidle" });
  await page.evaluate(() => localStorage.setItem("lead21-ybl-role-v1", "fellow"));
  await page.reload({ waitUntil: "networkidle" });
  await page.locator('.main-topbar .theme-toggle button:has-text("Açık")').first().click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByRole("tab", { name: /Fellow/i }).click();
  await page.waitForTimeout(250);
  const heatTheme = await page.evaluate(() => {
    const activeBtn = document.querySelector(".main-topbar .theme-btn.active")?.textContent?.trim();
    const chip = document.querySelector(".ybl-date-chip");
    const onDay = document.querySelector(".ybl-day.on");
    const sub = document.querySelector(".ybl-role-btn.active .ybl-role-sub");
    return {
      activeBtn,
      chipBg: chip ? getComputedStyle(chip).backgroundColor : null,
      chipFg: chip ? getComputedStyle(chip).color : null,
      onBg: onDay ? getComputedStyle(onDay).backgroundColor : null,
      onFg: onDay ? getComputedStyle(onDay).color : null,
      subFg: sub ? getComputedStyle(sub).color : null,
    };
  });
  if (heatTheme.activeBtn !== "Açık") record(`heatmap screenshot: active theme btn "${heatTheme.activeBtn}"`);
  if (heatTheme.chipBg) {
    const m = heatTheme.chipBg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if (m && Number(m[1]) + Number(m[2]) + Number(m[3]) < 400) {
      record(`heatmap: date chip still dark (${heatTheme.chipBg})`);
    }
  }
  if (heatTheme.onBg) {
    const m = heatTheme.onBg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if (m && Number(m[1]) < 150) record(`heatmap: marked day not crimson (${heatTheme.onBg})`);
  }
  if (heatTheme.subFg) {
    const m = heatTheme.subFg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if (m && Number(m[1]) + Number(m[2]) + Number(m[3]) < 500) {
      record(`heatmap: active Fellow sub still dark (${heatTheme.subFg})`);
    }
  }
  const topbarMetrics = await page.evaluate(() => {
    const bar = document.querySelector("[data-ybl-topbar]");
    const listOpen = document.querySelector(".ybl-topbar .ybl-fellow-list");
    const combo = document.querySelector(".ybl-combo-trigger");
    const r = bar?.getBoundingClientRect();
    return {
      h: r?.height ?? 0,
      hasOpenList: !!listOpen,
      hasCombo: !!combo,
    };
  });
  if (!topbarMetrics.hasCombo) record("ybl: fellow combobox trigger missing");
  if (topbarMetrics.hasOpenList) record("ybl: fellow list still open in topbar (should be combobox)");
  if (topbarMetrics.h < 48 || topbarMetrics.h > 72) {
    record(`ybl: topbar height ${topbarMetrics.h}px not in ~56–64px band`);
  }
  await page.locator(".ybl-combo-trigger").click();
  await page.waitForTimeout(150);
  if ((await page.locator(".ybl-combo-pop").count()) === 0) {
    record("ybl: combobox popover did not open");
  }
  await page.keyboard.press("Escape");
  await page.waitForTimeout(100);
  await page.screenshot({ path: path.join(MEDIA, "polish-light-heatmap.png"), fullPage: false });
  await page.screenshot({ path: path.join(MEDIA, "polish-fellow-cal.png"), fullPage: false });

  // Admin heat map in light mode (month cards + Boş cells must stay light)
  await page.getByRole("tab", { name: /Erşen|Admin/i }).click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(280);
  const adminHeat = await page.evaluate(() => {
    const month = document.querySelector(".ybl-mini-month");
    const empty = [...document.querySelectorAll(".ybl-mini-day")].find((el) => {
      const bg = getComputedStyle(el).backgroundColor;
      const m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      if (!m) return false;
      const sum = Number(m[1]) + Number(m[2]) + Number(m[3]);
      return sum > 650; // light empty cell ~ #f0f0f3
    });
    const monthBg = month ? getComputedStyle(month).backgroundColor : null;
    const emptyBg = empty ? getComputedStyle(empty).backgroundColor : null;
    const tip = document.querySelector(".main-topbar-hint")?.textContent?.trim() || "";
    const org = document.querySelector(".brand-org")?.textContent?.trim() || "";
    return { monthBg, emptyBg, tip, org, months: document.querySelectorAll(".ybl-mini-month").length };
  });
  if (adminHeat.months < 12) record(`admin heatmap: expected 12 months, got ${adminHeat.months}`);
  if (adminHeat.monthBg) {
    const m = adminHeat.monthBg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if (m && Number(m[1]) + Number(m[2]) + Number(m[3]) < 600) {
      record(`admin heatmap: month card still dark (${adminHeat.monthBg})`);
    }
  }
  if (!adminHeat.emptyBg) record("admin heatmap: no light Boş cell found");
  if (!/Erşen İkibudak/.test(adminHeat.tip)) record(`topbar hint missing Erşen (${adminHeat.tip})`);
  if (adminHeat.org !== "Yenibirlider") record(`brand org casing: "${adminHeat.org}"`);
  await page.screenshot({ path: path.join(MEDIA, "polish-light-admin-heatmap.png"), fullPage: false });

  // Scores column sort: first click numeric = desc, second = asc
  await page.goto(BASE + "/puan", { waitUntil: "networkidle" });
  await page.locator('.main-topbar .theme-toggle button:has-text("Açık")').first().click();
  await page.locator('[data-sort="total"]').click();
  await page.waitForTimeout(120);
  const totalsDesc = await page.locator("tbody tr td[data-total]").evaluateAll((els) =>
    els.map((el) => Number(el.getAttribute("data-total"))),
  );
  if (totalsDesc.length < 3) record("sort: too few total rows");
  else {
    const descOk = totalsDesc.every((v, i) => i === 0 || totalsDesc[i - 1] >= v);
    if (!descOk) record(`sort total desc failed: ${totalsDesc.slice(0, 5).join(",")}`);
  }
  await page.locator('[data-sort="total"]').click();
  await page.waitForTimeout(120);
  const totalsAsc = await page.locator("tbody tr td[data-total]").evaluateAll((els) =>
    els.map((el) => Number(el.getAttribute("data-total"))),
  );
  {
    const ascOk = totalsAsc.every((v, i) => i === 0 || totalsAsc[i - 1] <= v);
    if (!ascOk) record(`sort total asc failed: ${totalsAsc.slice(0, 5).join(",")}`);
  }
  const modSort = page.locator("button.th-sort[data-sort]").nth(1);
  if ((await modSort.count()) > 0) {
    await modSort.click();
    await page.waitForTimeout(100);
    const aria = await page.locator("th[aria-sort='descending']").count();
    if (!aria) record("sort: module column missing aria-sort descending");
  }

  // Light fellows / plan / program
  await page.goto(BASE + "/fellows", { waitUntil: "networkidle" });
  await page.locator('.main-topbar .theme-toggle button:has-text("Açık")').first().click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(200);
  const avatarOk = await page.evaluate(() => {
    const av = document.querySelector(".fellow-avatar.danger, .fellow-avatar.ok, .fellow-avatar.warn");
    if (!av) return { ok: false, reason: "no avatar" };
    const fg = getComputedStyle(av).color;
    const bg = getComputedStyle(av).backgroundColor;
    const fm = fg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    const bm = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if (!fm || !bm) return { ok: false, reason: "parse" };
    const fSum = Number(fm[1]) + Number(fm[2]) + Number(fm[3]);
    const bSum = Number(bm[1]) + Number(bm[2]) + Number(bm[3]);
    return { ok: Math.abs(fSum - bSum) > 180, fg, bg };
  });
  if (!avatarOk.ok) record(`fellows avatar low contrast (${avatarOk.fg} on ${avatarOk.bg})`);
  if ((await page.locator(".select-menu").count()) === 0) record("fellows: custom SelectMenu missing");
  await page.locator(".fellow-card .select-menu-trigger").first().click();
  await page.waitForTimeout(120);
  if ((await page.locator(".select-menu-list").count()) === 0) record("fellows: select menu did not open");
  await page.keyboard.press("Escape");
  await page.screenshot({ path: path.join(MEDIA, "polish-light-fellows.png"), fullPage: false });

  await page.goto(BASE + "/plan", { waitUntil: "networkidle" });
  await page.locator('.main-topbar .theme-toggle button:has-text("Açık")').first().click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(200);
  const planBg = await page.evaluate(() => {
    const row = document.querySelector(".plan-row");
    if (!row) return { ok: false, bg: "missing" };
    const bg = getComputedStyle(row).backgroundColor;
    const m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if (!m) return { ok: false, bg };
    return { ok: Number(m[1]) + Number(m[2]) + Number(m[3]) > 600, bg };
  });
  if (!planBg.ok) record(`plan light row still dark (${planBg.bg})`);
  await page.screenshot({ path: path.join(MEDIA, "polish-light-plan.png"), fullPage: false });

  await page.goto(BASE + "/takvim", { waitUntil: "networkidle" });
  await page.locator('.main-topbar .theme-toggle button:has-text("Açık")').first().click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(200);
  const calBg = await page.evaluate(() => {
    const card = document.querySelector(".month-card");
    if (!card) return { ok: false, bg: "missing" };
    const bg = getComputedStyle(card).backgroundColor;
    const m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if (!m) return { ok: false, bg };
    return { ok: Number(m[1]) + Number(m[2]) + Number(m[3]) > 600, bg };
  });
  if (!calBg.ok) record(`program light month-card still dark (${calBg.bg})`);
  await page.screenshot({ path: path.join(MEDIA, "polish-light-program.png"), fullPage: false });

  // Dark graphite screenshots
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.locator('.main-topbar .theme-toggle button:has-text("Koyu")').first().click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(200);
  const darkBg = await page.evaluate(() => {
    const bg = getComputedStyle(document.body).backgroundColor;
    const m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if (!m) return { ok: false, bg };
    const [, r, g, b] = m.map(Number);
    const warmBias = r - b > 12 && r > g;
    return { ok: !warmBias && r + g + b < 80, bg, r, g, b, warmBias };
  });
  if (!darkBg.ok) record(`dark palette still warm/non-graphite (${darkBg.bg})`);
  await page.screenshot({ path: path.join(MEDIA, "polish-dark-home.png"), fullPage: false });

  await page.goto(BASE + "/puan", { waitUntil: "networkidle" });
  await page.locator('.main-topbar .theme-toggle button:has-text("Koyu")').first().click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(MEDIA, "polish-dark-puan.png"), fullPage: false });

  await page.goto(BASE + "/yogunluk-takvimi", { waitUntil: "networkidle" });
  await page.locator('.main-topbar .theme-toggle button:has-text("Koyu")').first().click();
  await page.getByRole("tab", { name: /Erşen|Admin/i }).click().catch(() => {});
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(MEDIA, "polish-dark-heatmap.png"), fullPage: false });

  await page.goto(BASE + "/plan", { waitUntil: "networkidle" });
  await page.locator('.main-topbar .theme-toggle button:has-text("Koyu")').first().click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(MEDIA, "polish-dark-plan.png"), fullPage: false });

  await page.goto(BASE + "/takvim", { waitUntil: "networkidle" });
  await page.locator('.main-topbar .theme-toggle button:has-text("Koyu")').first().click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(MEDIA, "polish-dark-program.png"), fullPage: false });

  // Mentors fellow tree
  await page.goto(BASE + "/mentorler", { waitUntil: "networkidle" });
  await page.locator('.main-topbar .theme-toggle button:has-text("Koyu")').first().click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(200);
  const treeCheck = await page.evaluate(() => {
    const heads = [...document.querySelectorAll(".mentor-fellow-head .mentor-fellow-name")].map(
      (el) => el.textContent?.trim() || "",
    );
    return { count: heads.length, unique: new Set(heads).size };
  });
  if (!treeCheck.count) record("mentors: no fellow tree rows");
  if (treeCheck.count !== treeCheck.unique) {
    record(`mentors: duplicate fellow heads (${treeCheck.count} vs ${treeCheck.unique})`);
  }
  // caret should not be visible on th-like / heads (caret-color transparent)
  const caretOk = await page.evaluate(() => {
    const el = document.querySelector(".mentor-fellow-head, h1, th");
    if (!el) return true;
    return getComputedStyle(el).caretColor === "transparent" || getComputedStyle(el).caretColor === "rgba(0, 0, 0, 0)";
  });
  if (!caretOk) record("mentors: caret-color not transparent on non-editable chrome");
  await page.locator(".mentor-fellow-head").first().click();
  await page.waitForTimeout(220);
  const branches = await page.locator(".mentor-fellow.open .mentor-branch").count();
  if (branches < 1) record("mentors: expanding fellow did not reveal mentor branches");
  await page.screenshot({ path: path.join(MEDIA, "polish-mentors-dark.png"), fullPage: false });
  await page.locator('.main-topbar .theme-toggle button:has-text("Açık")').first().click();
  await page.waitForTimeout(180);
  await page.screenshot({ path: path.join(MEDIA, "polish-mentors-light.png"), fullPage: false });

  // Stay dark for tour
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.locator('.main-topbar .theme-toggle button:has-text("Koyu")').first().click();
  await page.waitForTimeout(150);

  // ——— Full Canlı Rehber walkthrough ———
  await page.locator('.main-topbar [data-tour="guide-btn"]').click();
  await page.waitForTimeout(500);
  if ((await page.locator(".tour-root").count()) === 0) record("tour: overlay did not open");

  for (const expected of TOUR_PAGES) {
    if (expected.step > 1) {
      const nextBtn = page.locator("[data-tour-next]").first();
      if ((await nextBtn.count()) === 0) record(`tour: missing next button before step ${expected.step}`);
      else await nextBtn.click();
    }
    await assertTourStep(page, expected);
    if (expected.step === 1) {
      await page.screenshot({ path: path.join(MEDIA, "polish-guide-step1.png"), fullPage: false });
      await page.screenshot({ path: path.join(MEDIA, "polish-guide.png"), fullPage: false });
    }
    if (expected.step === 3) {
      await page.screenshot({ path: path.join(MEDIA, "polish-guide-step3.png"), fullPage: false });
    }
  }

  // Geri from step 6 → 5
  await page.getByRole("button", { name: "Geri" }).click();
  await assertTourStep(page, TOUR_PAGES[4]);

  // Side nav remains visible / active during tour
  const sideOk = await page.evaluate(() => {
    const side = document.querySelector("#side-nav");
    const active = document.querySelector("#side-nav a.active");
    if (!side || !active) return false;
    const r = side.getBoundingClientRect();
    return r.width > 100 && getComputedStyle(side).visibility !== "hidden";
  });
  if (!sideOk) record("tour: side nav not visibly active during tour");

  await page.keyboard.press("Escape");
  await page.waitForTimeout(200);
  if ((await page.locator(".tour-root").count()) > 0) record("tour: Escape did not close overlay");

  // Mail count on fellow detail + mail page
  await page.goto(BASE + "/fellows/Atakan%20Turp%C3%A7u", { waitUntil: "networkidle" });
  const mailStat = page.locator("[data-mail-count]");
  if ((await mailStat.count()) === 0) record("fellow-detail: Hatırlatma/Uyarı mail count missing");
  else {
    const txt = await mailStat.innerText();
    if (!/Hatırlatma\s*\/\s*Uyar/i.test(txt)) record("fellow-detail: mail count label missing");
  }

  await page.goto(BASE + "/mail?fellow=" + encodeURIComponent("Atakan Turpçu"), {
    waitUntil: "networkidle",
  });
  await page.waitForTimeout(250);
  const total = page.locator("[data-mail-total]").first();
  if ((await total.count()) === 0) record("mail: Toplam gönderim missing for selected fellow");
  else {
    const t = await total.innerText();
    if (!/Toplam gönderim/i.test(t)) record(`mail: total label weak (${t})`);
  }
  const sendLabel = await page.locator("[data-tour='mail-send']").innerText();
  if (/uyarı|sayac|\+1/i.test(sendLabel)) record(`mail send label polluted: ${sendLabel}`);
  if (sendLabel.trim() !== "Gönder" && sendLabel.trim() !== "Gönderiliyor…") {
    record(`mail send label unexpected: ${sendLabel}`);
  }

  // Bonus hover still works
  await page.goto(BASE + "/puan", { waitUntil: "networkidle" });
  const bonusAnchor = page.locator(".bonus-tip-anchor").first();
  if ((await bonusAnchor.count()) === 0) {
    record("scores: no bonus tip anchors (seed bonuses missing?)");
  } else {
    await bonusAnchor.hover();
    await page.waitForTimeout(200);
    const tip = page.locator(".bonus-tip-pop");
    if ((await tip.count()) === 0) record("scores: bonus tooltip did not open on hover");
  }

  // Yoğunluk interactions
  await page.goto(BASE + "/yogunluk-takvimi", { waitUntil: "networkidle" });
  await page.getByRole("tab", { name: /Fellow/i }).click();
  await page.waitForTimeout(150);
  await page.locator(".ybl-day").nth(10).click();
  await page.getByRole("tab", { name: /Erşen/i }).click();
  await page.waitForTimeout(150);
  const adminChip = await page.locator(".ybl-admin-chip").innerText();
  if (!/Admin/i.test(adminChip)) record("ybl admin chip missing Admin label");

  // Mobile
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await checkOverflow(page, "mobile /");
  await assertGlobalToolsVisible(page, "mobile home");
  const topbar = await page.locator(".mobile-topbar").isVisible();
  if (!topbar) record("mobile topbar missing");
  const mobileGuide = await page.locator('.mobile-topbar [data-tour="guide-btn"]').isVisible();
  if (!mobileGuide) record("mobile topbar missing Canlı Rehber");
  const mobileBrand = await page.locator(".mobile-topbar .brand-mark-wrap").count();
  if (!mobileBrand) record("mobile topbar missing BrandMark");
  await page.locator(".nav-toggle").click();
  await page.waitForTimeout(250);
  if ((await page.locator(".app-shell.nav-open").count()) === 0) record("mobile drawer did not open");
  const drawerBrand = await page.locator("#side-nav .brand-mark-wrap .brand-org").innerText();
  if (drawerBrand.trim() !== "Yenibirlider") record(`mobile drawer brand casing: "${drawerBrand}"`);
  // Theme/guide should NOT be required in side drawer anymore
  const sideGuide = await page.locator("#side-nav .tour-trigger").count();
  if (sideGuide > 0) record("side nav still has duplicate Canlı Rehber");
  await page.screenshot({ path: path.join(MEDIA, "polish-mobile.png"), fullPage: false });

  for (const route of ["/puan", "/yogunluk-takvimi", "/plan", "/mentorler", "/mail", "/fellows"]) {
    await page.goto(BASE + route, { waitUntil: "networkidle" });
    await page.waitForTimeout(150);
    await checkOverflow(page, `mobile ${route}`);
    await assertNoWarnCounter(page, `mobile ${route}`);
  }

  if (consoleErrors.length) {
    for (const e of consoleErrors.slice(0, 20)) record(`console: ${e}`);
  }

  await browser.close();

  const srcRoot = path.resolve("src");
  const re = /uyarı sayacı|uyarı\s*×|uyarı\s*\+/;
  function walkDir(dir) {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) walkDir(p);
      else if (/\.(tsx?|css|mjs|md)$/.test(ent.name)) {
        const txt = fs.readFileSync(p, "utf8");
        if (re.test(txt)) record(`source hit ${p}`);
      }
    }
  }
  walkDir(srcRoot);

  if (failures.length) {
    console.log(`\n${failures.length} failure(s)`);
    process.exit(1);
  }
  console.log(
    "SMOKE OK",
    ROUTES_11.length,
    "pages + fellow detail + light contrast + full tour 1-6",
  );
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
