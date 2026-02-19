require("dotenv").config({
  path: require("path").resolve(__dirname, "../.env"),
});

const path = require("path");
const { crawlPDFLinks } = require("./crawler");
const { downloadAll } = require("./downloader");
const { ensureDir } = require("../shared/utils/fileHelper");
const Timer = require("../shared/utils/timer");

const TARGET_URL = process.env.TARGET_URL || "https://www.iros.go.kr";
const ADDRESS =
  process.env.SEARCH_ADDRESS ||
  process.argv[2];
const OUTPUT_DIR = path.resolve(process.env.OUTPUT_DIR || "./output", "quest1");

async function main() {
  const timer = new Timer("Quest 1 — PDF Crawl");

  await ensureDir(OUTPUT_DIR);

  console.log(`Quest1 Searching for: "${ADDRESS}" on ${TARGET_URL}`);
  let pdfUrls;
  try {
    pdfUrls = await crawlPDFLinks(TARGET_URL, ADDRESS);
  } catch (err) {
    console.error("Quest1 Crawl failed =>", err.message);
    process.exit(1);
  }

  timer.lap("Crawl phase");

  if (!pdfUrls.length) {
    console.warn("Quest1 No PDF links found. Check selectors in crawler.js.");
    return;
  }
  console.log(`Quest1 Found ${pdfUrls.length} PDF link(s).`);

  const saved = await downloadAll(pdfUrls, OUTPUT_DIR, 5);
  timer.lap("Download phase");

  console.log(`Quest1 Saved ${saved.length} PDF(s) to ${OUTPUT_DIR}`);
  saved.forEach((f, i) => console.log(`  ${i + 1}. ${path.basename(f)}`));

  timer.stop();
}

main();
