#!/usr/bin/env bash
# Deploys the Ambara website to the staging server, with automatic rollback.
#
# Runs ON the server. GitHub Actions pipes this file over SSH, so the copy that runs is the one from the commit
# being deployed and a git reset during the deploy cannot change the script while it runs:
#   ssh root@server "bash -s -- <commit sha>" < scripts/deploy/deploy-staging.sh
#
# Steps: fetch -> keep a copy of the current build -> reset to the commit -> npm ci -> npm run build ->
# pm2 restart -> health check. If any step or the health check fails, it puts back the previous commit and its
# saved build (no rebuild needed) and exits non-zero, so the GitHub Actions run shows as failed.
# Settings (PORT, API_URL, ...) come from .env through node's --env-file, set when the pm2 app was created; .env
# is not in git, so neither the reset nor the rollback touches it.

set -uo pipefail

APP_DIR=/home/ambara/ambara_frontend_staging
PM2_NAME=ambara-web-staging
HEALTH_URL=http://127.0.0.1:3011/
BRANCH=Staging
HISTORY_FILE=/home/ambara/deploy-history-staging.log

TARGET_SHA="${1:-}"

log() { echo "[deploy $(date '+%Y-%m-%d %H:%M:%S')] $*"; }

# One deploy at a time on this server
exec 9>"/tmp/deploy-${PM2_NAME}.lock"
if ! flock -n 9; then
	log "Another deploy of ${PM2_NAME} is running; stopping"
	exit 1
fi

cd "$APP_DIR" || { log "Missing ${APP_DIR}"; exit 1; }

# Passes when the site answers 200, and still answers 200 twenty seconds later
health_check() {
	local code=""
	for _ in $(seq 1 30); do
		code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 10 "$HEALTH_URL" || true)
		[ "$code" = "200" ] && break
		sleep 3
	done
	if [ "$code" != "200" ]; then
		log "Health check failed: ${HEALTH_URL} answered '${code}'"
		return 1
	fi
	sleep 20
	code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 10 "$HEALTH_URL" || true)
	if [ "$code" != "200" ]; then
		log "Health check failed after 20 s: ${HEALTH_URL} answered '${code}'"
		return 1
	fi
	log "Health check passed"
}

release() {
	local sha="$1"
	log "Switching to ${sha}"
	git reset --hard "$sha" || return 1
	log "Installing packages"
	npm ci --no-audit --no-fund || return 1
	log "Building"
	npm run build || return 1
	log "Restarting ${PM2_NAME}"
	pm2 restart "$PM2_NAME" || return 1
	health_check || return 1
}

rollback() {
	local sha="$1"
	log "Switching back to ${sha}"
	git reset --hard "$sha" || return 1
	npm ci --no-audit --no-fund || return 1
	if [ -d build.prev ]; then
		log "Restoring the saved build of ${sha}"
		rm -rf build && mv build.prev build || return 1
	else
		log "No saved build; rebuilding ${sha}"
		npm run build || return 1
	fi
	pm2 restart "$PM2_NAME" || return 1
	health_check || return 1
}

PREV_SHA=$(git rev-parse HEAD)
log "Running now: ${PREV_SHA}"

git fetch --prune origin "$BRANCH" || { log "git fetch failed; nothing changed"; exit 1; }
NEW_SHA=$(git rev-parse "${TARGET_SHA:-origin/$BRANCH}") || { log "Unknown commit ${TARGET_SHA}; nothing changed"; exit 1; }

# Keep the build that is running now, for an instant rollback
rm -rf build.prev
if [ -d build ]; then
	cp -a build build.prev
fi

if release "$NEW_SHA"; then
	rm -rf build.prev
	pm2 save >/dev/null
	echo "$(date -Is) OK       ${PM2_NAME} ${NEW_SHA}" >> "$HISTORY_FILE"
	log "Deployed ${NEW_SHA}"
	exit 0
fi

log "Deploy of ${NEW_SHA} failed; rolling back to ${PREV_SHA}"
pm2 logs "$PM2_NAME" --lines 40 --nostream --err || true
if rollback "$PREV_SHA"; then
	echo "$(date -Is) ROLLBACK ${PM2_NAME} ${NEW_SHA} -> ${PREV_SHA}" >> "$HISTORY_FILE"
	log "Rolled back to ${PREV_SHA}; staging runs the previous version"
	exit 1
fi

echo "$(date -Is) BROKEN   ${PM2_NAME} ${NEW_SHA}, rollback to ${PREV_SHA} failed" >> "$HISTORY_FILE"
log "Rollback failed too: staging is down. Check: pm2 logs ${PM2_NAME}"
exit 2
