FROM node:24-alpine3.23 AS build
RUN apk upgrade --no-cache
WORKDIR /app
COPY package*.json ./
RUN npm ci --ignore-scripts --omit=dev --no-audit --no-fund && npm cache clean --force
FROM alpine:3.23
RUN apk upgrade --no-cache && apk add --no-cache ca-certificates libstdc++ && addgroup -g 1000 node && adduser -D -u 1000 -G node node
COPY --from=build /usr/local/bin/node /usr/local/bin/node
WORKDIR /app
COPY --from=build /app/node_modules ./node_modules
COPY package.json knexfile.js ./
COPY src ./src
RUN mkdir /app/server_assets && chown node:node /app/server_assets
USER node
CMD ["node","src/server.js"]
