#!/bin/bash
# Update dependencies separately. The build uses the reviewed module graph.
set -euo pipefail
cd "$(dirname "$0")/edge-build"
export GOTOOLCHAIN=go1.27.5 GOWORK=off GOOS=linux GOARCH=amd64 CGO_ENABLED=0
go mod verify
go build -trimpath -mod=readonly -o caddy github.com/caddyserver/caddy/v2/cmd/caddy
go version -m ./caddy | grep -E 'caddy:|golang.org/x/net|klauspost/compress|jose/go-jose|caddyserver/caddy/v2|smallstep/certificates|go.step.sm/crypto|otel/sdk'
shasum -a 256 ./caddy
