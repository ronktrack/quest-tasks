require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

const axios = require('axios');
const cheerio = require('cheerio');
const path = require('path');
const fs = require('fs-extra');
const logger = require('./logger');
const { saveJSON } = require('../shared/utils/fileHelper');
const Timer = require('../shared/utils/timer');

const TARGET_URL = process.env.CRAWL_TARGET_URL || process.argv[2];
const OUTPUT_DIR = path.resolve(process.env.OUTPUT_DIR || './output', 'quest4');
const MAX_PAGES = parseInt(process.env.MAX_PAGES || '20', 10);
const CONCURRENCY = parseInt(process.env.CRAWL_CONCURRENCY || '5', 10);
const DELAY_MS = parseInt(process.env.CRAWL_DELAY_MS || '300', 10);

const http = axios.create({
  timeout: 15000,
  headers: {
    'User-Agent':
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36',
    Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    'Accept-Language': 'en-US,en;q=0.5',
    Connection: 'keep-alive',
  },
});

async function fetchWithRetry(url, retries = 3) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await http.get(url);
      return res;
    } catch (err) {
      const isLast = attempt === retries;
      logger.warn(`Fetch attempt ${attempt}/${retries} failed: ${url}`, { error: err.message });
      if (isLast) throw err;
      await new Promise((r) => setTimeout(r, attempt * 1000)); // exponential back-off
    }
  }
}

async function scrapePage(url, baseUrl) {
  const res = await fetchWithRetry(url);
  const $ = cheerio.load(res.data);

  const title = $('title').text().trim();
  const metaDesc = $('meta[name="description"]').attr('content') || '';
  const h1 = $('h1').first().text().trim();

  const links = [];
  $('a[href]').each((_, el) => {
    const href = $(el).attr('href');
    try {
      const absolute = new URL(href, baseUrl).href;
      if (absolute.startsWith(baseUrl)) links.push(absolute);
    } catch {
      // ignore 
    }
  });

  const paragraphs = [];
  $('p').each((_, el) => {
    const text = $(el).text().trim();
    if (text.length > 40) paragraphs.push(text);
  });

  const images = [];
  $('img[src]').each((_, el) => {
    try {
      images.push(new URL($(el).attr('src'), baseUrl).href);
    } catch {}
  });

  return {
    url,
    title,
    metaDesc,
    h1,
    paragraphs: paragraphs.slice(0, 5),
    imageCount: images.length,
    childLinks: [...new Set(links)],
    scrapedAt: new Date().toISOString(),
    statusCode: res.status,
  };
}

async function crawl() {
  const baseUrl = new URL(TARGET_URL).origin;
  const visited = new Set();
  const queue = [TARGET_URL];
  const results = [];

  const { default: pLimit } = await import('p-limit');
  const limit = pLimit(CONCURRENCY);

  while (queue.length && results.length < MAX_PAGES) {
    const batch = queue.splice(0, CONCURRENCY).filter((u) => !visited.has(u));
    if (!batch.length) continue;

    batch.forEach((u) => visited.add(u));

    const scraped = await Promise.all(
      batch.map((url) =>
        limit(async () => {
          try {
            logger.info(`Crawling: ${url}`);
            const data = await scrapePage(url, baseUrl);
            data.childLinks
              .filter((l) => !visited.has(l) && !queue.includes(l))
              .forEach((l) => queue.push(l));
            return data;
          } catch (err) {
            logger.error(`Failed: ${url}`, { error: err.message });
            return { url, error: err.message, scrapedAt: new Date().toISOString() };
          }
        })
      )
    );

    results.push(...scraped.filter(Boolean));

    if (queue.length && DELAY_MS > 0) {
      await new Promise((r) => setTimeout(r, DELAY_MS));
    }
  }

  return results;
}

async function main() {
  const timer = new Timer('Quest 4 — Linux Crawl');

  logger.info('Starting crawl', { target: TARGET_URL, maxPages: MAX_PAGES });
  await fs.ensureDir(OUTPUT_DIR);

  let results;
  try {
    results = await crawl();
  } catch (err) {
    logger.error('Crawl aborted', { error: err.message });
    process.exit(1);
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const jsonPath = path.join(OUTPUT_DIR, `crawl_results_${timestamp}.json`);
  await saveJSON({ meta: { target: TARGET_URL, totalPages: results.length }, results }, jsonPath);

  const csvPath = path.join(OUTPUT_DIR, `crawl_results_${timestamp}.csv`);
  const csvHeader = 'url,title,h1,statusCode,imageCount,scrapedAt\n';
  const csvRows = results
    .map((r) => `"${r.url}","${(r.title||'').replace(/"/g,'""')}","${(r.h1||'').replace(/"/g,'""')}",${r.statusCode||''},${r.imageCount||0},"${r.scrapedAt}"`)
    .join('\n');
  await fs.writeFile(csvPath, csvHeader + csvRows);

  logger.info('Crawl complete', {
    pages: results.length,
    json: jsonPath,
    csv: csvPath,
    logFile: require('./logger').logFile,
  });

  timer.stop();
}

main();