import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const BASE_URL = process.env.BASE_URL ?? "http://127.0.0.1:3000";
const OUT_DIR = process.env.SMOKE_OUT ?? "/opt/cursor/artifacts";
const CHROME =
  process.env.CHROME_PATH ??
  ["/usr/bin/google-chrome", "/usr/bin/google-chrome-stable"].find(Boolean);

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

async function collectPage(page) {
  const errors = [];
  page.on("pageerror", (error) => {
    errors.push(`pageerror: ${error.message}`);
  });
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(`console: ${message.text()}`);
    }
  });
  return errors;
}

async function overflowX(page) {
  return page.evaluate(() => {
    const doc = document.documentElement;
    return Math.max(doc.scrollWidth, document.body.scrollWidth) - window.innerWidth;
  });
}

async function runViewport(browser, viewport, label) {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  const errors = await collectPage(page);

  await page.goto(BASE_URL, { waitUntil: "networkidle" });
  await page.waitForSelector("[data-testid='header-book']");

  const lukeTel = page.locator("a[href='tel:+12269887405']");
  const nateTel = page.locator("a[href='tel:+12265817014']");
  assert((await lukeTel.count()) > 0, "Missing Luke tel: link");
  assert((await nateTel.count()) > 0, "Missing Nate tel: link");
  assert(
    (await page.locator("[data-testid='map-link']").getAttribute("href"))?.includes(
      "354+Dundas+St",
    ),
    "Missing Google Maps link for 354 Dundas St, Woodstock, Ontario",
  );
  assert(
    (await page.locator("[data-testid='facebook-link']").getAttribute("href")) ===
      "https://www.facebook.com/share/1E68nREBzZ/",
    "Missing Facebook link",
  );

  await page.locator("[data-testid='header-book']").click();
  await page.waitForSelector("[data-testid='book-dialog']");
  assert(await page.locator("[data-testid='book-dialog']").isVisible(), "Book dialog did not open");

  await page.locator("[data-testid='book-dialog'] input[name='name']").fill("Smoke Test");
  await page.locator("[data-testid='book-dialog'] input[name='phone']").fill("2265550100");
  await page.locator("[data-testid='book-dialog'] textarea[name='idea']").fill("Small forearm piece");
  await page.locator("[data-testid='book-dialog'] button[type='submit']").click();
  await page.waitForSelector("[data-testid='book-confirmation']");

  const confirmation = await page.locator("[data-testid='book-confirmation']").innerText();
  assert(/nothing was sent/i.test(confirmation), "Confirmation missing 'nothing was sent'");
  assert(/chair is not held/i.test(confirmation), "Confirmation missing 'chair is not held'");

  const stored = await page.evaluate(() => localStorage.getItem("woodstock-ink-booking-requests"));
  assert(stored && stored.includes("Smoke Test"), "Booking request was not saved to localStorage");

  await page.locator("[data-testid='book-dialog'] button", { hasText: "Close" }).click();
  await page.waitForSelector("[data-testid='book-dialog']", { state: "hidden" });

  await page.locator("[data-testid='work-photo']").first().click();
  await page.waitForSelector("[data-testid='photo-viewer']");
  assert(await page.locator("[data-testid='photo-viewer'] img").isVisible(), "Photo viewer did not open");
  await page.locator("[data-testid='photo-viewer'] button", { hasText: "Close" }).click();
  await page.waitForSelector("[data-testid='photo-viewer']", { state: "hidden" });

  const overflow = await overflowX(page);
  assert(overflow <= 1, `${label} has horizontal overflow of ${overflow}px`);

  await mkdir(OUT_DIR, { recursive: true });
  await page.evaluate(() => window.scrollTo(0, 0));
  const shot = path.join(OUT_DIR, `woodstock-ink-${label}.png`);
  await page.screenshot({ path: shot, fullPage: false });

  assert(errors.length === 0, `${label} page errors:\n${errors.join("\n")}`);
  await context.close();
  return shot;
}

const browser = await chromium.launch({
  executablePath: CHROME,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});

try {
  const phone = await runViewport(browser, { width: 390, height: 844 }, "phone-390x844");
  const desktop = await runViewport(browser, { width: 1440, height: 900 }, "desktop-1440x900");
  console.log("Smoke passed");
  console.log(phone);
  console.log(desktop);
} finally {
  await browser.close();
}
