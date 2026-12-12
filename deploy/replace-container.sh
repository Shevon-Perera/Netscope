#!/usr/bin/env bash
# Executed by AWS Systems Manager on the dedicated EC2 host (root).
set -euo pipefail
image=${1:?image reference required}
region=${2:?AWS region required}
version=${3:?version required}
[[ "$image" =~ ^[0-9]{12}\.dkr\.ecr\.[a-z0-9-]+\.amazonaws\.com/[a-z0-9._/-]+@sha256:[0-9a-f]{64}$ ]]
[[ "$region" =~ ^[a-z0-9-]+$ && "$version" =~ ^[0-9a-f]{40}$ ]]
registry=${image%%/*}
aws ecr get-login-password --region "$region" | docker login --username AWS --password-stdin "$registry"
trap 'docker logout "$registry" >/dev/null 2>&1 || true' EXIT
docker pull "$image"
name=netscope-probe
backup=netscope-probe-previous
# Do not overwrite an unresolved backup from an interrupted deployment.
if docker container inspect "$backup" >/dev/null 2>&1; then echo 'Previous backup exists; inspect host before retrying' >&2; exit 1; fi
had_previous=0
if docker container inspect "$name" >/dev/null 2>&1; then
  docker stop "$name"
  docker rename "$name" "$backup"
  had_previous=1
fi
rollback(){
  docker rm -f "$name" >/dev/null 2>&1 || true
  if (( had_previous )); then docker rename "$backup" "$name" && docker start "$name"; fi
}
if ! docker run -d --name "$name" --restart unless-stopped --read-only --cap-drop ALL --security-opt no-new-privileges --memory 256m --cpus 0.5 --pids-limit 100 --log-opt max-size=5m --log-opt max-file=3 -p 127.0.0.1:8080:8080 "$image"; then rollback; exit 1; fi
for attempt in $(seq 1 20); do
  if curl -fsS --max-time 2 http://127.0.0.1:8080/health | python3 -c 'import json,sys; d=json.load(sys.stdin); sys.exit(0 if d.get("status")=="ok" and d.get("version")==sys.argv[1] else 1)' "$version"; then
    if (( had_previous )); then docker rm "$backup"; fi
    echo "Deployment verified: $version"; exit 0
  fi
  sleep 2
done
docker logs --tail 30 "$name" >&2 || true
rollback
exit 1
