set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"
LOG_DIR="$ROOT_DIR/logs"
mkdir -p "$LOG_DIR"

check_env() {
  echo "Checking environment..."

  if ! command -v node &>/dev/null; then
    echo "Node.js not found. Install from https://nodejs.org"
    exit 1
  fi
  echo "Node.js: $(node --version)"

  if ! command -v npm &>/dev/null; then
    echo "npm not found."
    exit 1
  fi
  echo "npm: $(npm --version)"

  if [ ! -d "$ROOT_DIR/node_modules" ]; then
    echo "Installing dependencies..."
    cd "$ROOT_DIR" && npm install
  fi
  echo "Dependencies installed"

  if [ ! -f "$ROOT_DIR/.env" ]; then
    echo ".env file not found — copying from .env.example"
    cp "$ROOT_DIR/.env.example" "$ROOT_DIR/.env"
    echo "   Edit $ROOT_DIR/.env and set CRAWL_TARGET_URL"
  fi
}

setup_cron() {
  check_env
  node "$SCRIPT_DIR/scheduler.js" --install
}

run_crawl() {
  check_env
  echo ""
  echo "Starting crawl at $(date '+%Y-%m-%d %H:%M:%S')"
  echo "   Target: ${CRAWL_TARGET_URL:-https://example.com}"
  echo "   Logs:   $LOG_DIR"
  echo ""

  cd "$ROOT_DIR"
  node "$SCRIPT_DIR/index.js" 2>&1 | tee -a "$LOG_DIR/crawl_$(date +%Y-%m-%d).log"
}

case "${1:-}" in
  --setup-cron)  setup_cron ;;
  --check-env)   check_env ;;
  --cron-status) node "$SCRIPT_DIR/scheduler.js" --status ;;
  --remove-cron) node "$SCRIPT_DIR/scheduler.js" --uninstall ;;
  *)             run_crawl ;;
esac