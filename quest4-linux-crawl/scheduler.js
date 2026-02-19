const { execSync, exec } = require('child_process');
const path = require('path');

const SCRIPT = path.resolve(__dirname, 'index.js');
const LOG = path.resolve('./logs/cron.log');
const CRON_COMMENT = '# rpa-project quest4 crawler';

const CRON_EXPR = `0 * * * * node ${SCRIPT} >> ${LOG} 2>&1 ${CRON_COMMENT}`;

function getCurrentCrontab() {
  try {
    return execSync('crontab -l 2>/dev/null || echo ""').toString();
  } catch {
    return '';
  }
}

function install() {
  const current = getCurrentCrontab();
  if (current.includes(CRON_COMMENT)) {
    console.log('Cron job already installed.');
    return;
  }
  const updated = current.trimEnd() + '\n' + CRON_EXPR + '\n';
  execSync(`echo "${updated.replace(/"/g, '\\"')}" | crontab -`);
  console.log('Cron job installed — runs every hour.');
  console.log(`Log file: ${LOG}`);
}

function uninstall() {
  const current = getCurrentCrontab();
  if (!current.includes(CRON_COMMENT)) {
    console.log('No cron job found to remove.');
    return;
  }
  const updated = current
    .split('\n')
    .filter((l) => !l.includes(CRON_COMMENT))
    .join('\n');
  execSync(`echo "${updated.replace(/"/g, '\\"')}" | crontab -`);
  console.log('Cron job removed.');
}

function status() {
  const current = getCurrentCrontab();
  const installed = current.includes(CRON_COMMENT);
  console.log(installed ? 'Cron job is ACTIVE.' : 'Cron job is NOT installed.');
  if (installed) {
    const line = current.split('\n').find((l) => l.includes(CRON_COMMENT));
    console.log('   Entry:', line);
  }
}

const arg = process.argv[2];
if (arg === '--install') install();
else if (arg === '--uninstall') uninstall();
else if (arg === '--status') status();
else {
  console.log('Usage: node scheduler.js [--install | --uninstall | --status]');
}