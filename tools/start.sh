#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "${ROOT_DIR}"

WEB_ENV="${ROOT_DIR}/apps/web/.env.local"
SITE_URL="http://localhost:3000"

function ensure_web_env() {
    if [[ -f "${WEB_ENV}" ]]; then
        return
    fi
    mkdir -p "$(dirname "${WEB_ENV}")"
    cat > "${WEB_ENV}" <<'EOF'
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_WS_URL=http://localhost:4000
EOF
    echo "Created apps/web/.env.local"
}

function start_docker_services() {
    if [[ ! -f "${ROOT_DIR}/docker-compose.yml" ]]; then
        return
    fi
    if ! command -v docker >/dev/null 2>&1; then
        echo "Docker not found — skipping Postgres/Redis auto-start."
        return
    fi
    echo "Starting Postgres and Redis (docker compose)..."
    if docker compose up -d; then
        return
    fi
    echo "Docker failed (often: permission denied). Trying with sudo..."
    if sudo docker compose up -d; then
        echo "Started with sudo. To fix permanently:"
        echo "  sudo usermod -aG docker \"\$USER\""
        echo "  then log out and log back in (or reboot)."
        return
    fi
    echo "Warning: could not start Docker services."
    echo "  Continuing anyway — OK if Postgres/Redis are already running."
}

function open_browser_when_ready() {
    (
        for _ in $(seq 1 120); do
            if curl -sf -o /dev/null "${SITE_URL}" 2>/dev/null; then
                echo "Opening ${SITE_URL} in your browser..."
                if command -v xdg-open >/dev/null 2>&1; then
                    xdg-open "${SITE_URL}" >/dev/null 2>&1 || true
                elif command -v open >/dev/null 2>&1; then
                    open "${SITE_URL}" || true
                else
                    echo "Open this URL manually: ${SITE_URL}"
                fi
                exit 0
            fi
            sleep 1
        done
        echo "Site is still starting. Open manually: ${SITE_URL}"
    ) &
}

echo "Vernatun Youth — starting..."
ensure_web_env
start_docker_services
open_browser_when_ready

echo "Starting web + API (Ctrl+C to stop)..."
exec pnpm dev
