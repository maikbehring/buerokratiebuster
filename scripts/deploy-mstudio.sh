#!/usr/bin/env bash
#
# Deployt BürokratieBuster auf den bestehenden mStudio-Container.
#
# Warum nicht `mw experimental deploy`?
# Docker Desktop auf macOS ARM scheitert beim buildx-Export mit
#   header key "x-docker-expose-session-sharedkey" contains value with
#   non-printable ASCII characters
# Der Bug betrifft Railpack- und Dockerfile-Builds, überlebt Docker-Neustarts
# und ist unabhängig von der BuildKit-Version. Normales `docker build`
# funktioniert. Dieses Skript baut deshalb ohne buildx-Export, pusht in die
# Projekt-Registry und erstellt den bestehenden Container neu.
#
# Voraussetzungen: docker, mw (authentifiziert), node, curl.
# Der Service muss bereits existieren (Erst-Deploy auf einem Host ohne den Bug
# oder über GitHub Actions).

set -euo pipefail
cd "$(dirname "$0")/.."

PROJECT_ID="${MITTWALD_PROJECT_ID:-p-n561xp}"
SERVICE_NAME="${MITTWALD_SERVICE_NAME:-buerokratiebuster}"
IMAGE_NAME="${MITTWALD_IMAGE_NAME:-buerokratiebuster}"
TAG="${MITTWALD_IMAGE_TAG:-latest}"
DOMAIN="${MITTWALD_DOMAIN:-${SERVICE_NAME}.${PROJECT_ID}.project.space}"
REGISTRY="registry.${PROJECT_ID}.project.space"

for tool in docker mw node curl; do
  command -v "$tool" >/dev/null || { echo "Fehlt: $tool"; exit 1; }
done

echo "→ Lade Container- und Registry-Daten (Projekt $PROJECT_ID)"
LIST_JSON="$(mw container list -p "$PROJECT_ID" -o json)"

CONTAINER_ID="$(printf '%s' "$LIST_JSON" | SERVICE_NAME="$SERVICE_NAME" node -e '
let s = "";
process.stdin.on("data", (d) => (s += d)).on("end", () => {
  const list = JSON.parse(s);
  const svc = list.find((c) => c.serviceName === process.env.SERVICE_NAME);
  if (!svc) {
    console.error("Service nicht gefunden: " + process.env.SERVICE_NAME);
    process.exit(1);
  }
  process.stdout.write(svc.id);
});
')"

CREDS="$(printf '%s' "$LIST_JSON" | node -e '
let s = "";
process.stdin.on("data", (d) => (s += d)).on("end", () => {
  const reg = JSON.parse(s).find((c) => c.serviceName === "project-registry");
  if (!reg) {
    console.error("Registry-Container project-registry nicht gefunden.");
    process.exit(1);
  }
  const env = reg.deployedState.envs;
  console.log(env.REGISTRY_USER);
  console.log(env.REGISTRY_PASSWORD);
});
')"
REG_USER="$(printf '%s\n' "$CREDS" | sed -n '1p')"
REG_PASS="$(printf '%s\n' "$CREDS" | sed -n '2p')"
[ -n "$REG_USER" ] && [ -n "$REG_PASS" ] || { echo "Registry-Zugangsdaten fehlen."; exit 1; }

echo "→ Docker-Login bei $REGISTRY"
printf '%s' "$REG_PASS" | docker login "$REGISTRY" -u "$REG_USER" --password-stdin >/dev/null

echo "→ Baue Image (linux/amd64, ohne buildx-Export)"
docker build --platform linux/amd64 -f Dockerfile.deploy -t "$REGISTRY/$IMAGE_NAME:$TAG" .

echo "→ Push nach $REGISTRY/$IMAGE_NAME:$TAG"
docker push "$REGISTRY/$IMAGE_NAME:$TAG"

echo "→ Erstelle Container $CONTAINER_ID mit dem neuen Image neu"
# Achtung: `mw container recreate` behält die Umgebung. Ein späteres
# `mw container update -e ...` ersetzt sie vollständig – deshalb setzen wir
# die nötigen Variablen bei jedem Deploy erneut, sonst bindet der Server nur
# an Loopback und nginx liefert 502.
ENV_ARGS=(--env "PORT=4173" --env "HOST=0.0.0.0" --env "ALLOWED_HOSTS=$DOMAIN")
if [ -n "${MITTWALD_API_KEY:-}" ]; then
  ENV_ARGS+=(--env "MITTWALD_API_KEY=$MITTWALD_API_KEY")
else
  echo "  Hinweis: MITTWALD_API_KEY nicht gesetzt – Live-Modelle brauchen den Key im Browser."
fi
mw container update "$CONTAINER_ID" -p "$PROJECT_ID" "${ENV_ARGS[@]}" --recreate

echo "→ Prüfe https://$DOMAIN/"
code=""
for _ in $(seq 1 12); do
  code="$(curl -sS -o /dev/null -w '%{http_code}' "https://$DOMAIN/" || true)"
  [ "$code" = "200" ] && break
  sleep 5
done

if [ "$code" = "200" ]; then
  echo "✓ Deployment erfolgreich: https://$DOMAIN/"
else
  echo "✗ Deployment lief, aber $DOMAIN antwortet mit HTTP ${code:-?}."
  echo "  Logs: mw container logs $CONTAINER_ID -p $PROJECT_ID"
  exit 1
fi
