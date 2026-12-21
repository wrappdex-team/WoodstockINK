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
  await page.evaluate(() => window.scrollTo(0, 0));
  const fold = await page.evaluate(() => {
    const hero = document.querySelector("#top");
    const artists = document.querySelector("#artists");
    const chairs = [...document.querySelectorAll("#artists h2")].find(
      (el) => el.textContent?.trim() === "The chairs",
    );
    return {
      scrollY: window.scrollY,
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
      heroBottom: hero?.getBoundingClientRect().bottom ?? Number.NEGATIVE_INFINITY,
      artistsTop: artists?.getBoundingClientRect().top ?? Number.NEGATIVE_INFINITY,
      chairsTop: chairs?.getBoundingClientRect().top ?? Number.NEGATIVE_INFINITY,
    };
  });
  assert(fold.scrollY === 0, `${label} fold check must run at scrollY === 0, got ${fold.scrollY}`);
  assert(
    fold.heroBottom >= fold.innerHeight - 1,
    `${label} hero bottom should reach the viewport edge, got ${fold.heroBottom} vs innerHeight ${fold.innerHeight}`,
  );
  assert(
    fold.artistsTop >= fold.innerHeight - 1,
    `${label} Artists & Work should start below the fold, top ${fold.artistsTop} vs innerHeight ${fold.innerHeight}`,
  );
  assert(
    fold.chairsTop >= fold.innerHeight - 1,
    `${label} "The chairs" should start below the fold, top ${fold.chairsTop} vs innerHeight ${fold.innerHeight}`,
  );
  await page.locator("[data-testid='hero-call']").click();
  const callMenu = await page.evaluate(() => {
    const links = [...document.querySelectorAll("#top a[href^='tel:']")];
    return links.map((el) => {
      const box = el.getBoundingClientRect();
      return {
        text: el.textContent?.trim() ?? "",
        left: box.left,
        right: box.right,
        top: box.top,
        bottom: box.bottom,
      };
    });
  });
  assert(callMenu.length === 2, `${label} Call menu should show both artist numbers`);
  for (const item of callMenu) {
    assert(
      item.left >= 0 &&
        item.right <= fold.innerWidth &&
        item.top >= 0 &&
        item.bottom <= fold.innerHeight,
      `${label} Call menu item "${item.text}" should stay fully on screen, got ${JSON.stringify(item)}`,
    );
  }
  await page.locator("[data-testid='hero-call']").click();
  const heroHeadline = page.locator("[data-testid='hero-headline']");
  const heroText = await heroHeadline.innerText();
  assert(
    heroText.includes("Quiet machines, serious tattoos,"),
    `Hero headline missing first line, got ${heroText}`,
  );
  assert(
    heroText.includes("felt less."),
    `Hero headline missing second beat, got ${heroText}`,
  );
  assert(
    !/Custom tattoos/.test(heroText) && !/Walk-ins welcome/.test(heroText),
    "Hero still shows the old headline",
  );
  const heroAlign = await page.evaluate(() => {
    const plaque = document.querySelector("[data-testid='hero-headline']");
    const beat = document.querySelector(".hero-hologram-beat");
    const actions = document.querySelector("[data-testid='hero-actions']");
    if (!plaque || !beat || !actions) return null;
    const plaqueBox = plaque.getBoundingClientRect();
    const actionsBox = actions.getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(beat);
    const beatBox = range.getBoundingClientRect();
    const line = document.querySelector(".hero-hologram-line");
    const lineRange = document.createRange();
    if (line) lineRange.selectNodeContents(line);
    const lineBox = line ? lineRange.getBoundingClientRect() : beatBox;
    const viewportCenter = window.innerWidth / 2;
    const plaqueCenter = plaqueBox.left + plaqueBox.width / 2;
    return {
      plaqueOffset: Math.abs(plaqueCenter - viewportCenter),
      beatOffset: Math.abs(beatBox.left + beatBox.width / 2 - plaqueCenter),
      lineOffset: Math.abs(lineBox.left + lineBox.width / 2 - plaqueCenter),
      actionsOffset: Math.abs(actionsBox.left + actionsBox.width / 2 - viewportCenter),
      textAlign: getComputedStyle(beat).textAlign,
    };
  });
  assert(heroAlign, "Hero alignment boxes are missing");
  assert(
    heroAlign.plaqueOffset <= 2,
    `Hero plaque should be centered, offset ${heroAlign.plaqueOffset}`,
  );
  assert(
    heroAlign.beatOffset <= 2 &&
      heroAlign.lineOffset <= 2 &&
      heroAlign.textAlign === "center",
    `Hero lines should be centered in the plaque, felt less offset ${heroAlign.beatOffset}, first line offset ${heroAlign.lineOffset}, align ${heroAlign.textAlign}`,
  );
  assert(
    heroAlign.actionsOffset <= 2,
    `Hero actions should be centered, offset ${heroAlign.actionsOffset}`,
  );
  const damaskResponse = await page.request.get(`${BASE_URL}/damask-bg.webp`);
  assert(
    damaskResponse.status() === 200,
    `Damask backdrop should load with 200, got ${damaskResponse.status()}`,
  );
  assert(
    (await page.locator("[data-testid='damask-backdrop']").count()) === 1,
    "Damask backdrop is missing",
  );
  const damaskLayer = page.locator("[data-testid='damask-layer']");
  const damaskBefore = await damaskLayer.evaluate((el) => {
    const style = getComputedStyle(el);
    return {
      transform: style.transform,
      backgroundImage: style.backgroundImage,
    };
  });
  assert(
    damaskBefore.backgroundImage.includes("damask-bg.webp"),
    `Damask layer is missing the backdrop image, got ${damaskBefore.backgroundImage}`,
  );
  assert(
    (await page.locator("header img[src='/favicon.svg']").count()) > 0,
    "Header is missing the studio mark",
  );
  assert(
    /WOODSTOCK INK/.test(await page.locator("header").innerText()),
    "Header is missing the WOODSTOCK INK wordmark",
  );
  const headerSkullOpacity = await page
    .locator("[data-testid='header-skull']")
    .evaluate((el) => Number.parseFloat(getComputedStyle(el).opacity));
  assert(
    headerSkullOpacity === 1,
    `Header skull should sit at full opacity, got ${headerSkullOpacity}`,
  );
  assert(
    (await page.locator("[data-testid='skull-mascot']").count()) === 0,
    "Floating skull mascot should stay hidden while the header is in view",
  );

  await mkdir(OUT_DIR, { recursive: true });
  const foldShot = path.join(OUT_DIR, `woodstock-ink-fold-${label}.png`);
  await page.screenshot({ path: foldShot, fullPage: false });
  if (label.startsWith("phone")) {
    const headerShot = path.join(OUT_DIR, `woodstock-ink-header-${label}.png`);
    await page.screenshot({ path: headerShot, fullPage: false });
  }

  const lukeTel = page.locator("a[href='tel:+12269887405']");
  const nateTel = page.locator("a[href='tel:+12265817014']");
  assert((await lukeTel.count()) > 0, "Missing Luke tel: link");
  assert((await nateTel.count()) > 0, "Missing Nate tel: link");
  const mapLink = page.locator("[data-testid='map-link']");
  const facebookLink = page.locator("[data-testid='facebook-link']");
  assert(
    (await mapLink.getAttribute("href"))?.includes("354+Dundas+St"),
    "Missing Google Maps link for 354 Dundas St, Woodstock, Ontario",
  );
  assert(
    (await mapLink.getAttribute("aria-label")) === "Open in Google Maps",
    "Google Maps button is missing its accessible name",
  );
  assert(
    (await facebookLink.getAttribute("href")) ===
      "https://www.facebook.com/share/1E68nREBzZ/",
    "Missing Facebook link",
  );
  assert(
    (await facebookLink.getAttribute("aria-label")) === "Woodstock Ink on Facebook",
    "Facebook button is missing its accessible name",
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

  await page.evaluate(() => window.scrollTo(0, 640));
  await page.waitForFunction(() => {
    const layer = document.querySelector("[data-testid='damask-layer']");
    if (!layer) return false;
    const transform = getComputedStyle(layer).transform;
    if (!transform || transform === "none") return false;
    const matrix = transform.match(/matrix(3d)?\((.+)\)/);
    if (!matrix) return false;
    const values = matrix[2].split(",").map((part) => Number.parseFloat(part.trim()));
    const translateY = matrix[1] ? values[13] : values[5];
    return Number.isFinite(translateY) && Math.abs(translateY) > 1;
  });
  const damaskAfter = await damaskLayer.evaluate((el) => getComputedStyle(el).transform);
  assert(
    damaskAfter !== damaskBefore.transform,
    `Damask parallax should update on scroll, before ${damaskBefore.transform} after ${damaskAfter}`,
  );

  await page.locator("#artists").scrollIntoViewIfNeeded();
  const pageText = await page.locator("body").innerText();
  assert(!/uncredited/i.test(pageText), "Visible UI still contains uncredited attribution copy");
  assert(!/Uncredited pieces/.test(pageText), "Studio work still shows the uncredited subtitle");
  assert(!/· Luke Lessard/.test(pageText), "Photo tiles still show Luke Lessard caption bars");
  assert(!/Crowned lion/.test(pageText), "Studio photos still show caption bars");
  assert(!/Nothing is forever ·/.test(pageText), "Studio photos still show caption bars");
  assert(!/Owl ·/.test(pageText), "Luke photos still show caption bars");
  assert(!/Koi cover-up ·/.test(pageText), "Luke photos still show caption bars");

  async function assertSideBySide(gridSelector, labelText) {
    const tiles = page.locator(`${gridSelector} [data-testid='work-photo']`);
    assert((await tiles.count()) === 2, `${labelText} should show two photo tiles`);
    const first = await tiles.nth(0).boundingBox();
    const second = await tiles.nth(1).boundingBox();
    assert(first && second, `${labelText} photo tiles are missing layout boxes`);
    assert(
      Math.abs(first.y - second.y) <= 4,
      `${labelText} photos should sit side by side, got y ${first.y} and ${second.y}`,
    );
    assert(
      second.x >= first.x + first.width - 2,
      `${labelText} photos should sit in two columns`,
    );
  }

  if (label.startsWith("phone")) {
    await assertSideBySide("[data-testid='luke-work']", "Luke");
    await assertSideBySide("[data-testid='studio-work']", "Studio work");
    await page.locator("#artists").scrollIntoViewIfNeeded();
    const artistsShot = path.join(OUT_DIR, `woodstock-ink-artists-${label}.png`);
    await page.screenshot({ path: artistsShot, fullPage: false });
    await page.locator("[data-testid='studio-work']").scrollIntoViewIfNeeded();
    const studioShot = path.join(OUT_DIR, `woodstock-ink-studio-${label}.png`);
    await page.screenshot({ path: studioShot, fullPage: false });
  } else {
    await assertSideBySide("[data-testid='luke-work']", "Luke");
    await assertSideBySide("[data-testid='studio-work']", "Studio work");
  }

  async function assertGallery(testId, artistName) {
    await page.locator(`[data-testid='${testId}']`).click();
    await page.waitForSelector("[data-testid='gallery-dialog']");
    const dialog = page.locator("[data-testid='gallery-dialog']");
    assert(await dialog.isVisible(), `${artistName} gallery dialog did not open`);
    assert(
      (await dialog.innerText()).includes(artistName),
      `${artistName} gallery is missing the artist name`,
    );
    assert(
      /No gallery photos yet/.test(await dialog.innerText()),
      `${artistName} gallery is missing the empty-roll label`,
    );
    assert(
      (await page.locator("[data-testid='gallery-empty-frame']").count()) >= 3,
      `${artistName} gallery should show empty photo-booth frames`,
    );
    const roll = page.locator("[data-testid='gallery-roll']");
    const overflow = await roll.evaluate((el) => {
      const style = getComputedStyle(el);
      return {
        overflowX: style.overflowX,
        overflowY: style.overflowY,
        scrollWidth: el.scrollWidth,
        clientWidth: el.clientWidth,
      };
    });
    assert(
      overflow.overflowY === "auto" || overflow.overflowY === "scroll",
      `${artistName} gallery roll should scroll vertically, got ${overflow.overflowY}`,
    );
    assert(
      overflow.overflowX === "hidden" || overflow.scrollWidth <= overflow.clientWidth + 1,
      `${artistName} gallery roll should not scroll sideways`,
    );
    assert(
      (await page.locator("[data-testid='skull-mascot']").count()) === 0,
      "Floating skull mascot should hide while the gallery roll is open",
    );
    return dialog;
  }

  await page.locator("[data-testid='gallery-luke']").scrollIntoViewIfNeeded();
  await assertGallery("gallery-luke", "Luke Lessard");
  if (label.startsWith("phone")) {
    const galleryShot = path.join(OUT_DIR, `woodstock-ink-gallery-${label}.png`);
    await page.screenshot({ path: galleryShot, fullPage: false });
  }
  await page.locator("[data-testid='gallery-dialog'] button", { hasText: "Close" }).click();
  await page.waitForSelector("[data-testid='gallery-dialog']", { state: "hidden" });

  await assertGallery("gallery-nate", "Nate");
  await page.keyboard.press("Escape");
  await page.waitForSelector("[data-testid='gallery-dialog']", { state: "hidden" });

  await page.locator("[data-testid='work-photo']").first().click();
  await page.waitForSelector("[data-testid='photo-viewer']");
  assert(await page.locator("[data-testid='photo-viewer'] img").isVisible(), "Photo viewer did not open");
  await page.locator("[data-testid='photo-viewer'] button", { hasText: "Close" }).click();
  await page.waitForSelector("[data-testid='photo-viewer']", { state: "hidden" });

  await page.locator("#visit").scrollIntoViewIfNeeded();
  const visitText = await page.locator("#visit").innerText();
  assert(/Find the shop/.test(visitText), "Visit section missing heading");
  assert(/354 Dundas St, Woodstock, Ontario/.test(visitText), "Visit section missing address");
  assert(
    !/Open in Google Maps/.test(visitText) && !/\bFacebook\b/.test(visitText),
    "Visit section still shows full-width Maps or Facebook text labels",
  );
  assert(
    (await page.locator("#visit a.action-row[data-testid='map-link'], #visit a.action-row[data-testid='facebook-link']").count()) === 0,
    "Maps and Facebook links should no longer be full-width text rows",
  );
  assert(
    (await mapLink.locator("img[src='/google-maps.svg']").count()) === 1,
    "Google Maps button is missing the official pin icon",
  );
  assert(
    (await facebookLink.locator("img[src='/facebook.svg']").count()) === 1,
    "Facebook button is missing the official Facebook icon",
  );
  const mapBox = await mapLink.boundingBox();
  const facebookBox = await facebookLink.boundingBox();
  assert(
    mapBox && mapBox.width >= 48 && mapBox.height >= 48 && mapBox.width <= 56,
    `Google Maps button should be a compact icon target, got ${JSON.stringify(mapBox)}`,
  );
  assert(
    facebookBox &&
      facebookBox.width >= 48 &&
      facebookBox.height >= 48 &&
      facebookBox.width <= 56,
    `Facebook button should be a compact icon target, got ${JSON.stringify(facebookBox)}`,
  );
  assert(
    (await page.locator("#visit").innerText()).includes("354 Dundas St, Woodstock, Ontario"),
    "Address should sit directly above the icon buttons",
  );

  await page.waitForSelector("[data-testid='skull-mascot']");
  const mascot = page.locator("[data-testid='skull-mascot']");
  assert(await mascot.isVisible(), "Floating skull mascot did not appear after scrolling");
  const mascotOpacity = await mascot.evaluate((el) =>
    Number.parseFloat(getComputedStyle(el).opacity),
  );
  assert(
    Math.abs(mascotOpacity - 0.2) < 0.03,
    `Floating skull mascot should be about 80% transparent, got opacity ${mascotOpacity}`,
  );
  const mascotBox = await mascot.boundingBox();
  assert(
    mascotBox && mascotBox.x <= 24 && mascotBox.y <= 24,
    `Floating skull mascot should sit in the top-left corner, got ${JSON.stringify(mascotBox)}`,
  );

  if (label.startsWith("phone")) {
    const visitShot = path.join(OUT_DIR, `woodstock-ink-visit-pass2-${label}.png`);
    await page.screenshot({ path: visitShot, fullPage: false });
    await page.evaluate(() => {
      const max = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight,
      );
      window.scrollTo(0, Math.round(max * 0.48));
    });
    await page.waitForTimeout(80);
    const midShot = path.join(OUT_DIR, `woodstock-ink-damask-mid-${label}.png`);
    await page.screenshot({ path: midShot, fullPage: false });
  }

  await page.locator("[data-testid='visit-book']").click();
  await page.waitForSelector("[data-testid='book-dialog']");
  assert(
    (await page.locator("[data-testid='skull-mascot']").count()) === 0,
    "Floating skull mascot should hide while the booking dialog is open",
  );
  await page.locator("[data-testid='book-dialog'] button", { hasText: "Close" }).click();
  await page.waitForSelector("[data-testid='book-dialog']", { state: "hidden" });
  await page.waitForSelector("[data-testid='skull-mascot']");

  await page.locator("[data-testid='work-photo']").first().scrollIntoViewIfNeeded();
  await page.locator("[data-testid='work-photo']").first().click();
  await page.waitForSelector("[data-testid='photo-viewer']");
  assert(
    (await page.locator("[data-testid='skull-mascot']").count()) === 0,
    "Floating skull mascot should hide while the photo viewer is open",
  );
  await page.locator("[data-testid='photo-viewer'] button", { hasText: "Close" }).click();
  await page.waitForSelector("[data-testid='photo-viewer']", { state: "hidden" });

  await page.locator("#visit").scrollIntoViewIfNeeded();
  await page.waitForSelector("[data-testid='skull-mascot']");
  await page.locator("[data-testid='skull-mascot']").click();
  await page.waitForFunction(() => window.scrollY < 8);
  await page.waitForSelector("[data-testid='skull-mascot']", { state: "hidden" });
  assert(
    (await page.locator("[data-testid='skull-mascot']").count()) === 0,
    "Floating skull mascot should hide after returning to the top",
  );

  const overflow = await overflowX(page);
  assert(overflow <= 1, `${label} has horizontal overflow of ${overflow}px`);

  await page.evaluate(() => window.scrollTo(0, 0));
  const shot = path.join(OUT_DIR, `woodstock-ink-${label}.png`);
  await page.screenshot({ path: shot, fullPage: false });
  const heroShot = path.join(OUT_DIR, `woodstock-ink-hero-hologram-${label}.png`);
  await page.screenshot({ path: heroShot, fullPage: false });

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
