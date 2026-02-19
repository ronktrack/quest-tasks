const puppeteer = require("puppeteer");

const BLOCKED_TYPES = new Set(["image", "media", "font", "stylesheet"]);

const BLOCKED_HOSTS = [
  "google-analytics.com",
  "googletagmanager.com",
  "doubleclick.net",
  "hotjar.com",
  "clarity.ms",
];

async function launchBrowser() {
  return puppeteer.launch({
    headless: "new",
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
      "--disable-gpu",
      "--disable-extensions",
      "--disable-background-networking",
      "--disable-default-apps",
      "--disable-sync",
      "--no-first-run",
      "--mute-audio",
      "--disable-notifications",
    ],
    defaultViewport: { width: 1280, height: 800 },
  });
}

async function enableInterception(page) {
  await page.setRequestInterception(true);
  page.on("request", (req) => {
    const type = req.resourceType();
    const url = req.url();

    if (BLOCKED_TYPES.has(type)) {
      return req.abort();
    }
    if (BLOCKED_HOSTS.some((h) => url.includes(h))) {
      return req.abort();
    }
    req.continue();
  });
}

async function crawlPDFLinks(targetUrl, address) {
  const browser = await launchBrowser();
  const page = await browser.newPage();

  try {

    page.setDefaultNavigationTimeout(20000);
    page.setDefaultTimeout(10000);

    await enableInterception(page);

    // 1: Navigate to the target site
    await page.goto(targetUrl, { waitUntil: "domcontentloaded" });

    // 2: Type the address into the search box
    await page.waitForSelector("#address", { timeout: 8000 });
    await page.click("#address");
    await page.keyboard.type(address, { delay: 30 }); // small delay avoids drops

    // 3: Submit the search form
    await Promise.all([
      page.waitForNavigation({ waitUntil: "domcontentloaded" }),
      page.click("#searchBtn"),
    ]);

    // 4: Collect PDF links from results
    const pdfUrls = await page.evaluate(() => {
      const links = Array.from(
        document.querySelectorAll('a[href$=".pdf"], a[href*="download"]'),
      );
      return links.map((a) => a.href).filter(Boolean);
    });

    return [...new Set(pdfUrls)];
  } finally {
    await browser.close();
  }
}

module.exports = { crawlPDFLinks };
