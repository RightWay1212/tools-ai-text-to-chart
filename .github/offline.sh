#!/usr/bin/env bash
set -euo pipefail
snapshot=$(mktemp -d)
trap 'rm -rf "$snapshot" "$snapshot.image"' EXIT
git archive "$(git write-tree)" | tar -x -C "$snapshot"
chmod 755 "$snapshot"
limits=(--rm --network none --read-only --cap-drop ALL --security-opt no-new-privileges --pids-limit 256 --cpus 2)
timeout 120 docker run "${limits[@]}" --user 65534:65534 --memory 512m --tmpfs /tmp:rw,size=64m \
  -v "$snapshot:/project:ro" -w /project python:3.12-slim python -B .github/check.py
# Build dependency layer from a maintainer-controlled manifest only.
tar -cf - .github/deps.Dockerfile package.json | docker build --progress=plain --iidfile "$snapshot.image" -f .github/deps.Dockerfile -
image=$(cat "$snapshot.image")
timeout 420 docker run "${limits[@]}" --user node --memory 4g --tmpfs /tmp:rw,exec,size=2g \
  -v "$snapshot:/input:ro" "$image" sh -ec '
    mkdir /tmp/app
    cp -R /input/. /tmp/app/
    cd /tmp/app
    cp -R /deps/node_modules .
    npm test
    npm run typecheck
    npm run build'
