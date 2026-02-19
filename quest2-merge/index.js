require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

const path = require('path');
const fs = require('fs-extra');
const { PDFDocument } = require('pdf-lib');
const { ensureDir } = require('../shared/utils/fileHelper');
const Timer = require('../shared/utils/timer');

const INPUT_A = process.argv[2] || path.resolve('./input/A.pdf');
const INPUT_B = process.argv[3] || path.resolve('./input/B.pdf');
const OUTPUT_DIR = path.resolve(process.env.OUTPUT_DIR || './output', 'quest2');
const OUTPUT_PATH = process.argv[4] || path.join(OUTPUT_DIR, 'merged.pdf');

async function mergePDFs(pathA, pathB, outputPath) {
  const [bytesA, bytesB] = await Promise.all([
    fs.readFile(pathA),
    fs.readFile(pathB),
  ]);

  const [docA, docB] = await Promise.all([
    PDFDocument.load(bytesA),
    PDFDocument.load(bytesB),
  ]);

  const merged = await PDFDocument.create();

  const pagesA = await merged.copyPages(docA, docA.getPageIndices());
  const pagesB = await merged.copyPages(docB, docB.getPageIndices());

  pagesA.forEach((p) => merged.addPage(p));
  pagesB.forEach((p) => merged.addPage(p));

  console.log(
    `Merge A: ${docA.getPageCount()} pages  +  B: ${docB.getPageCount()} pages  =  ${merged.getPageCount()} total pages`
  );

  const mergedBytes = await merged.save();
  await ensureDir(path.dirname(outputPath));
  await fs.writeFile(outputPath, mergedBytes);

  return outputPath;
}

async function main() {
  const timer = new Timer('Quest 2 — PDF Merge');

  for (const p of [INPUT_A, INPUT_B]) {
    if (!(await fs.pathExists(p))) {
      console.error(`Quest2 File not found: ${p}`);
      console.error('  Place your PDF files at input A.pdf and input B.pdf, or pass paths as arguments.');
      process.exit(1);
    }
  }

  try {
    const out = await mergePDFs(INPUT_A, INPUT_B, OUTPUT_PATH);
    console.log(`Quest2 Merged PDF saved to: ${out}`);
  } catch (err) {
    console.error('Quest2 Error:', err.message);
    process.exit(1);
  }

  timer.stop();
}

main();