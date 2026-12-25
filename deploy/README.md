# Mnema deployment

This folder contains templates for the installed Compose layout. Run Compose from the deployment directory on the server. Its app/ subdirectory contains the API Dockerfile, package manifests, knexfile.js and src/ from the repository root. Keep the existing private .env and /etc/mnema/credentials.env on the server. Use both compose.yaml and proxy.yaml. Keep the MySQL, assets and Caddy volumes across deployments.

For API-only releases, keep the deployed db and edge tags and update only the API image tag. Check the resolved images with `docker compose config --images`. Avoid printing the full configuration, which may contain secrets.

## Rebuild the database and proxy

From the repository root on the build Mac, run `bash deploy/build-edge.sh`. The script uses the locked Go dependencies and builds Caddy for Linux amd64. Review changes to the module files separately. When deliberately upgrading, verify the new binary and update its expected SHA-256 in Edge.Dockerfile. Review the pinned base image digests as part of security updates.

Transfer only edge-build/caddy, Edge.Dockerfile and MySQL.Dockerfile from this folder into the server's builds/ directory. Set DB_IMAGE and EDGE_IMAGE to fresh local tags. From builds/ run the checks below.

```sh
docker build --no-cache -t "${DB_IMAGE:?}" - < MySQL.Dockerfile
docker build --no-cache -t "${EDGE_IMAGE:?}" -f Edge.Dockerfile .
docker run --rm --network none --entrypoint mysqld "$DB_IMAGE" --validate-config
docker run --rm --network none -v "$PWD/../Caddyfile:/etc/caddy/Caddyfile:ro" "$EDGE_IMAGE" caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
```

Scan both images with Trivy before promotion. Keep the RPM minimum versions and checksum checks in place. Update the corresponding Compose tags in this repository and on the server together. Run `docker compose config --quiet` before switching services. Use `--pull never` for the local images. Check /api/health-check and /api/db-health-check over HTTPS after deployment.
