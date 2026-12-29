import puppeteer from "puppeteer-core";
import { mkdirSync } from "node:fs";

const BASE = "http://127.0.0.1:3000";
const OUT = "/opt/cursor/artifacts";
mkdirSync(OUT, { recursive: true });

const viewports = [
  { name: "phone", width: 390, height: 844 },
  { name: "tablet", width: 1340, height: 800 },
  { name: "desktop", width: 1440, height: 900 },
];

const pages = [
  { path: "/", name: "command" },
  { path: "/missions", name: "missions" },
  { path: "/finance", name: "finance" },
  { path: "/smoking", name: "smoking" },
  { path: "/challenges", name: "challenges" },
  { path: "/commander", name: "commander" },
  { path: "/settings", name: "settings" },
];

const browser = await puppeteer.launch({
  executablePath: "/usr/bin/google-chrome",
  headless: "new",
  args: ["--no-sandbox", "--disable-gpu"],
});

const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844 });
await page.goto(`${BASE}/login`, { waitUntil: "networkidle0" });
await page.screenshot({ path: `${OUT}/login_phone.png`, fullPage: true });

await page.type('input[type="password"]', "limitbreak");
await Promise.all([
  page.click('button[type="submit"]'),
  page.waitForNavigation({ waitUntil: "networkidle0" }),
]);

for (const vp of viewports) {
  await page.setViewport({ width: vp.width, height: vp.height });
  for (const route of pages) {
    await page.goto(`${BASE}${route.path}`, { waitUntil: "networkidle0" });
    await new Promise((r) => setTimeout(r, 400));
    await page.screenshot({
      path: `${OUT}/${route.name}_${vp.name}.png`,
      fullPage: true,
    });
  }
}

await browser.close();
console.log("screenshots written");
