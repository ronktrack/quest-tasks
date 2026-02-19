const fs = require('fs');
const path = require('path');

const LOG_DIR = path.resolve('./logs');
const LOG_FILE = path.join(LOG_DIR, `crawl_${new Date().toISOString().slice(0, 10)}.log`);

fs.mkdirSync(LOG_DIR, { recursive: true });
const stream = fs.createWriteStream(LOG_FILE, { flags: 'a' });

function write(level, message, meta = {}) {
  const entry = {
    ts: new Date().toISOString(),
    level,
    message,
    ...meta,
  };
  const line = JSON.stringify(entry);
  stream.write(line + '\n');

  const prefix = { INFO: 'INFO', WARN: 'WARN ', ERROR: 'ERROR', DEBUG: 'DEBUG' }[level] || '  ';
  console.log(`${prefix} [${entry.ts}] ${message}`, Object.keys(meta).length ? meta : '');
}

const logger = {
  info: (msg, meta) => write('INFO', msg, meta),
  warn: (msg, meta) => write('WARN', msg, meta),
  error: (msg, meta) => write('ERROR', msg, meta),
  debug: (msg, meta) => write('DEBUG', msg, meta),
  logFile: LOG_FILE,
};

module.exports = logger;