require("dotenv").config({
  path: require("path").resolve(__dirname, "../.env"),
});

const path = require("path");
const fs = require("fs-extra");
const { extractText } = require("./extractor");
const { translatePages } = require("./translator");
const { buildTranslatedPDF } = require("./rebuilder");
const Timer = require("../shared/utils/timer");

const INPUT_PDF = process.argv[2] || path.resolve("./input/korean.pdf");
const OUTPUT_DIR = path.resolve(process.env.OUTPUT_DIR || "./output", "quest3");
const OUTPUT_PDF =
  process.argv[3] || path.join(OUTPUT_DIR, "translated_english.pdf");

async function main() {
  const timer = new Timer("Quest 3 — Korean → English PDF");

  if (!(await fs.pathExists(INPUT_PDF))) {
    console.error(`Quest3 Input not found: ${INPUT_PDF}`);
    console.error(
      "  Place your Korean PDF at input/korean.pdf or pass the path as an argument.",
    );
    process.exit(1);
  }

  console.log(`Quest3 Extracting text from: ${INPUT_PDF}`);
  const { totalPages, pages } = await extractText(INPUT_PDF);
  console.log(`Quest3 Extracted ${totalPages} pages`);
  timer.lap("Text extraction");

  console.log("Quest3 Translating...");
  const translated = await translatePages(pages);
  timer.lap("Translation");

  console.log("Quest3 Building translated PDF...");
  const out = await buildTranslatedPDF(INPUT_PDF, translated, OUTPUT_PDF);
  timer.lap("PDF rebuild");

  console.log(`Quest3 Translated PDF saved to: ${out}`);
  timer.stop();
}

main().catch((err) => {
  console.error("Quest3 Fatal error:", err);
  process.exit(1);
});
