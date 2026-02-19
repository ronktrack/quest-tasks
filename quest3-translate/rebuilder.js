const { PDFDocument, rgb, StandardFonts } = require("pdf-lib");
const fs = require("fs-extra");

const FONT_SIZE = 10;
const LINE_HEIGHT = 14;
const MARGIN = 40;
const MAX_CHARS_PER_LINE = 90;

function wrapText(text, maxChars) {
  const words = text.split(" ");
  const lines = [];
  let current = "";

  for (const word of words) {
    if ((current + " " + word).trim().length > maxChars) {
      if (current) lines.push(current.trim());
      current = word;
    } else {
      current = current ? current + " " + word : word;
    }
  }
  if (current) lines.push(current.trim());
  return lines;
}

async function buildTranslatedPDF(inputPath, translatedPages, outputPath) {
  const originalBytes = await fs.readFile(inputPath);
  const pdfDoc = await PDFDocument.load(originalBytes);
  const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);

  const pages = pdfDoc.getPages();

  for (let i = 0; i < pages.length; i++) {
    const page = pages[i];
    const { width, height } = page.getSize();
    const text = translatedPages[i] || "";

    if (!text.trim()) continue;

    page.drawRectangle({
      x: MARGIN / 2,
      y: MARGIN / 2,
      width: width - MARGIN,
      height: height - MARGIN,
      color: rgb(1, 1, 1),
      opacity: 0.92,
    });

    const lines = wrapText(text, MAX_CHARS_PER_LINE);
    let y = height - MARGIN - FONT_SIZE;

    for (const line of lines) {
      if (y < MARGIN) break;

      page.drawText(line, {
        x: MARGIN,
        y,
        size: FONT_SIZE,
        font: helvetica,
        color: rgb(0, 0, 0),
      });

      y -= LINE_HEIGHT;
    }

    page.drawText(`[Page ${i + 1} — Translated from Korean]`, {
      x: MARGIN,
      y: MARGIN / 2,
      size: 8,
      font: helvetica,
      color: rgb(0.5, 0.5, 0.5),
    });

    console.log(`Rebuilder Page ${i + 1}/${pages.length} overlaid`);
  }

  const outputBytes = await pdfDoc.save();
  await fs.ensureDir(require("path").dirname(outputPath));
  await fs.writeFile(outputPath, outputBytes);

  return outputPath;
}

module.exports = { buildTranslatedPDF };
