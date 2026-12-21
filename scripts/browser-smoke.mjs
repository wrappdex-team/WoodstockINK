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

function decodeSmsBody(href) {
  const url = new URL(href);
  const body = url.searchParams.get("body");
  assert(body, `SMS href missing body: ${href}`);
  return body;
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

async function assertSmsLink(page, testId, phone, expectedBits) {
  const href = await page.locator(`[data-testid='${testId}']`).getAttribute("href");
  assert(href, `Missing ${testId} sms: link`);
  assert(href.startsWith(`sms:${phone}`), `${testId} should text ${phone}, got ${href}`);
  const body = decodeSmsBody(href);
  for (const bit of expectedBits) {
    assert(body.includes(bit), `${testId} SMS body missing "${bit}": ${body}`);
  }
  return href;
}

async function runViewport(browser, viewport, label) {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const page = await context.newPage();
  const errors = await collectPage(page);

  await page.goto(BASE_URL, { waitUntil: "networkidle" });
  await page.waitForSelector("[data-testid='header-book']");
  assert(
    (await page.locator("header img[src='/favicon.svg']").count()) > 0,
    "Header is missing the studio mark",
  );
  assert(
    /WOODSTOCK INK/.test(await page.locator("header").innerText()),
    "Header is missing the WOODSTOCK INK wordmark",
  );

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

  const dateField = page.locator("[data-testid='book-dialog'] input[name='targetDate']");
  assert(await dateField.isVisible(), "Date selector is missing");
  assert((await dateField.getAttribute("type")) === "date", "Target date field is not type=date");

  await page.locator("[data-testid='book-dialog'] input[name='name']").fill("Smoke Test");
  await page.locator("[data-testid='book-dialog'] input[name='phone']").fill("2265550100");
  await dateField.fill("2026-12-28");
  assert((await dateField.inputValue()) === "2026-12-28", "Date selector did not accept a date");
  await page.locator("[data-testid='book-dialog'] textarea[name='idea']").fill("Small forearm piece");

  const reminder = await page.locator("[data-testid='photo-reminder']").innerText();
  assert(
    /attach any photos of the area you want tattooed/i.test(reminder),
    "Pre-send reminder missing placement-area photo copy",
  );
  assert(/design/i.test(reminder), "Pre-send reminder missing design photo copy");

  const dialogText = await page.locator("[data-testid='book-dialog']").innerText();
  assert(/chair is not held/i.test(dialogText), "Dialog missing 'chair is not held'");
  assert(
    /does not submit anything automatically/i.test(dialogText),
    "Dialog missing automatic-submit disclaimer",
  );

  const expectedBits = ["Smoke Test", "Dec 28, 2026", "Small forearm piece"];

  await page.locator("[data-testid='book-dialog'] select[name='artist']").selectOption("luke");
  await assertSmsLink(page, "sms-luke", "+12269887405", expectedBits);
  assert(
    (await page.locator("[data-testid='sms-nate']").count()) === 0,
    "Nate SMS action should hide when Luke is selected",
  );

  await page.locator("[data-testid='book-dialog'] select[name='artist']").selectOption("nate");
  await assertSmsLink(page, "sms-nate", "+12265817014", expectedBits);
  assert(
    (await page.locator("[data-testid='sms-luke']").count()) === 0,
    "Luke SMS action should hide when Nate is selected",
  );

  await page.locator("[data-testid='book-dialog'] select[name='artist']").selectOption("either");
  await assertSmsLink(page, "sms-luke", "+12269887405", expectedBits);
  await assertSmsLink(page, "sms-nate", "+12265817014", expectedBits);

  await page.locator("[data-testid='copy-message']").click();
  await page.waitForSelector("[data-testid='book-confirmation']");

  const confirmation = await page.locator("[data-testid='book-confirmation']").innerText();
  assert(/nothing was sent/i.test(confirmation), "Confirmation missing 'nothing was sent'");
  assert(/chair is not held/i.test(confirmation), "Confirmation missing 'chair is not held'");

  const stored = await page.evaluate(() => localStorage.getItem("woodstock-ink-booking-requests"));
  assert(stored && stored.includes("Smoke Test"), "Booking request was not saved to localStorage");
  assert(stored && stored.includes("2026-12-28"), "Saved booking request missing target date");

  const draft = await page.evaluate(() => localStorage.getItem("woodstock-ink-booking-draft"));
  assert(draft && draft.includes("Smoke Test"), "Booking draft was not saved to localStorage");

  const dialogOverflow = await overflowX(page);
  assert(dialogOverflow <= 1, `${label} booking dialog has horizontal overflow of ${dialogOverflow}px`);

  await mkdir(OUT_DIR, { recursive: true });
  if (label.startsWith("phone")) {
    await page.locator("[data-testid='book-dialog'] select[name='artist']").selectOption("luke");
    await page.locator("[data-testid='book-dialog']").evaluate((dialog) => {
      dialog.scrollTop = 0;
    });
    const dialogShot = path.join(OUT_DIR, `woodstock-ink-booking-${label}.png`);
    await page.screenshot({ path: dialogShot, fullPage: false });
  }

  await page.locator("[data-testid='book-dialog'] button", { hasText: "Close" }).click();
  await page.waitForSelector("[data-testid='book-dialog']", { state: "hidden" });

  await page.locator("[data-testid='work-photo']").first().click();
  await page.waitForSelector("[data-testid='photo-viewer']");
  assert(await page.locator("[data-testid='photo-viewer'] img").isVisible(), "Photo viewer did not open");
  await page.locator("[data-testid='photo-viewer'] button", { hasText: "Close" }).click();
  await page.waitForSelector("[data-testid='photo-viewer']", { state: "hidden" });

  await page.locator("#visit").scrollIntoViewIfNeeded();
  const visitText = await page.locator("#visit").innerText();
  assert(/Find the shop/.test(visitText), "Visit section missing heading");
  assert(/354 Dundas St, Woodstock, Ontario/.test(visitText), "Visit section missing address");
  assert(await page.locator("#visit svg").count() >= 6, "Visit section is missing icons");

  if (label.startsWith("phone")) {
    const visitShot = path.join(OUT_DIR, `woodstock-ink-visit-${label}.png`);
    await page.screenshot({ path: visitShot, fullPage: false });
  }

  const overflow = await overflowX(page);
  assert(overflow <= 1, `${label} has horizontal overflow of ${overflow}px`);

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
