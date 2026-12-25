FROM caddy:2-alpine@sha256:003a97808e781aa9f7e75cc2f43d34d461099031faf5e20faefb9f61126836f0
RUN apk upgrade --no-cache
COPY caddy /usr/bin/caddy
# Reject a stale binary left in the build context by a previous deployment.
RUN echo 'c8e6a44ea9128a79988b8c96b81a13cd990c92f37d83c700ce6c6c180bbb6aa1  /usr/bin/caddy' | sha256sum -c - && \
    chmod 755 /usr/bin/caddy && caddy version
