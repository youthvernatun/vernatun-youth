#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENV_FILE="${ROOT_DIR}/.env"

function print_usage() {
    cat <<'EOF'
Vernatun helper

Usage:
  pnpm helper <command>

Commands:
  help         Show this menu
  start        Start everything and open the site in your browser
  run          Run full project (api + web)
  run:api      Run only API
  run:web      Run only Web
  studio       Open Prisma Studio with root .env
  users        List all users (id, email, name, role, createdAt)
  admins       List admin users only

Notes:
  - users/admins require psql installed and a valid DATABASE_URL in root .env
  - This helper strips '?schema=...' from DATABASE_URL for psql compatibility
EOF
}

function require_env_file() {
    if [[ ! -f "${ENV_FILE}" ]]; then
        echo "Error: ${ENV_FILE} not found."
        echo "Create it from .env.example first."
        exit 1
    fi
}

function load_env() {
    require_env_file
    set -a
    # shellcheck disable=SC1090
    source "${ENV_FILE}"
    set +a
    if [[ -z "${DATABASE_URL:-}" ]]; then
        echo "Error: DATABASE_URL is missing in ${ENV_FILE}."
        exit 1
    fi
}

function require_psql() {
    if ! command -v psql >/dev/null 2>&1; then
        echo "Error: psql is not installed."
        echo "Install PostgreSQL client tools and retry."
        exit 1
    fi
}

function psql_url() {
    local raw_url="$1"
    printf '%s' "${raw_url%%\?*}"
}

function list_users() {
    load_env
    require_psql
    local db_url
    db_url="$(psql_url "${DATABASE_URL}")"
    psql "${db_url}" -c 'SELECT id, email, name, role, "createdAt" FROM "User" ORDER BY "createdAt" ASC;'
}

function list_admins() {
    load_env
    require_psql
    local db_url
    db_url="$(psql_url "${DATABASE_URL}")"
    psql "${db_url}" -c 'SELECT id, email, name, role, "createdAt" FROM "User" WHERE role = '"'"'ADMIN'"'"' ORDER BY "createdAt" ASC;'
}

COMMAND="${1:-help}"

case "${COMMAND}" in
    help)
        print_usage
        ;;
    start)
        bash "${ROOT_DIR}/tools/start.sh"
        ;;
    run)
        pnpm dev
        ;;
    run:api)
        pnpm --filter @vernatun/api dev
        ;;
    run:web)
        pnpm --filter @vernatun/web dev
        ;;
    studio)
        pnpm --filter @vernatun/database exec dotenv -e ../../.env -- prisma studio
        ;;
    users)
        list_users
        ;;
    admins)
        list_admins
        ;;
    *)
        echo "Unknown command: ${COMMAND}"
        echo
        print_usage
        exit 1
        ;;
esac
