const axios = require('axios');
const path = require('path');
const { saveBuffer } = require('../shared/utils/fileHelper');

async function downloadPDF(url, outputDir, index) {
  const response = await axios.get(url, {
    responseType: 'arraybuffer',
    timeout: 15000,
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36',
    },
  });

  const disposition = response.headers['content-disposition'] || '';
  const match = disposition.match(/filename[^;=\n]*=(['"]?)([^\1;]+)\1/);
  const fileName = match ? match[2].trim() : `document_${index + 1}.pdf`;

  const filePath = path.join(outputDir, fileName);
  await saveBuffer(Buffer.from(response.data), filePath);
  return filePath;
}

async function downloadAll(urls, outputDir, concurrency = 5) {
  const { default: pLimit } = await import('p-limit');
  const limit = pLimit(concurrency);

  const tasks = urls.map((url, i) =>
    limit(() =>
      downloadPDF(url, outputDir, i).catch((err) => {
        console.error(`[Downloader] Failed: ${url} — ${err.message}`);
        return null;
      })
    )
  );

  const results = await Promise.all(tasks);
  return results.filter(Boolean);
}

module.exports = { downloadAll };