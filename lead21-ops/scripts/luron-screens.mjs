import { chromium } from "playwright";
import fs from "fs";
import path from "path";

const BASE = process.env.SCREEN_BASE || "http://127.0.0.1:5173";
const OUT = "/cursor/stores/bc-a6ef9bdd-7880-433a-9b98-7cc3ecc4f799/media/luron-platform";
fs.mkdirSync(OUT, { recursive: true });

const SHOTS = [
  { file: "home.png", route: "/" },
  { file: "puan.png", route: "/puan" },
  { file: "fellows.png", route: "/fellows" },
  { file: "mentorler.png", route: "/mentorler" },
  { file: "takvim.png", route: "/yogunluk-takvimi" },
  { file: "mail.png", route: "/mail" },
];

async function dismissChrome(page) {
  await page.evaluate(() => {
    try {
      localStorage.setItem("lead21-theme-v1", "light");
      localStorage.setItem("lead21-tour-invite-v1", "1");
      localStorage.setItem("lead21-tour-seen-v1", "1");
    } catch {
      /* ignore */
    }
    document.documentElement.setAttribute("data-theme", "light");
    document.querySelectorAll(".tour-invite, .tour-root, .tour-scrim").forEach((el) => el.remove());
  });
}

async function waitReady(page) {
  await page.waitForSelector(".app-shell", { timeout: 20000 });
  await page.waitForTimeout(500);
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();

  // Seed theme before first paint
  await page.addInitScript(() => {
    try {
      localStorage.setItem("lead21-theme-v1", "light");
      localStorage.setItem("lead21-tour-invite-v1", "1");
      localStorage.setItem("lead21-tour-seen-v1", "1");
    } catch {
      /* ignore */
    }
  });

  for (const shot of SHOTS) {
    await page.goto(`${BASE}${shot.route}`, { waitUntil: "networkidle", timeout: 60000 });
    await waitReady(page);
    await dismissChrome(page);

    if (shot.file === "mentorler.png") {
      const expand = page.locator('button:has-text("Tümünü aç")');
      if (await expand.count()) {
        await expand.first().click();
        await page.waitForTimeout(400);
      }
    }

    if (shot.file === "takvim.png") {
      // Prefer admin heatmap view
      const admin = page.locator(".ybl-role-btn").filter({ hasText: /Admin|sıcaklık/i }).first();
      if (await admin.count()) {
        try {
          await admin.click({ timeout: 3000 });
          await page.waitForTimeout(700);
        } catch {
          /* already on view */
        }
      }
    }

    // Sanity: no Aras Kargo copy
    const body = await page.locator("body").innerText();
    if (/aras\s*kargo/i.test(body)) {
      throw new Error(`Aras Kargo text found on ${shot.route}`);
    }
    if (/LEAD21|Yenibirlider/i.test(await page.locator(".brand-lead-text, .brand-org, .ybl-brand-text strong").allInnerTexts().then((a) => a.join(" ")))) {
      throw new Error(`LEAD21/Yenibirlider branding still visible on ${shot.route}`);
    }

    const dest = path.join(OUT, shot.file);
    await page.screenshot({ path: dest, fullPage: false });
    console.log("wrote", dest);
  }

  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
