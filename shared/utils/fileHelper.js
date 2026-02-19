const fs = require("fs-extra");
const path = require("path");

async function ensureDir(dir) {
  await fs.ensureDir(dir);
  return dir;
}

async function saveBuffer(buffer, filePath) {
  await fs.ensureDir(path.dirname(filePath));
  await fs.writeFile(filePath, buffer);
  console.log(`FileHelper Saved: ${filePath}`);
  return filePath;
}

async function saveJSON(data, filePath) {
  await fs.ensureDir(path.dirname(filePath));
  await fs.writeJSON(filePath, data, { spaces: 2 });
  console.log(`FileHelper JSON saved: ${filePath}`);
  return filePath;
}

module.exports = { ensureDir, saveBuffer, saveJSON };
