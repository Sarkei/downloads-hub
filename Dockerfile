# Downloads-Seite: zwei Stufen, Prüfung im Bau.
#
# Die Prüfstufe ist Absicht: Typecheck, Tests und Bundle laufen im Image, damit
# ein roter Test gar nicht bis zum Deploy kommt. Kein `latest`, kein Bauen als root.

FROM node:20-alpine AS pruefen
WORKDIR /app
ENV NODE_OPTIONS=--max-old-space-size=2048
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY tsconfig.json ./
COPY server ./server
COPY test ./test
COPY public ./public
COPY scripts ./scripts
ARG APP_VERSION=0.0.0
ARG GIT_SHA=unknown
ENV APP_VERSION=$APP_VERSION GIT_SHA=$GIT_SHA
RUN npm run check

FROM node:20-alpine
ARG APP_VERSION=0.0.0
ARG GIT_SHA=unknown
WORKDIR /app
RUN apk add --no-cache wget \
 && mkdir -p /data \
 && chown -R node:node /data
ENV NODE_ENV=production \
    PORT=3000 \
    TZ=Europe/Berlin \
    DATA_DIR=/data \
    APP_VERSION=$APP_VERSION \
    GIT_SHA=$GIT_SHA
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund && npm cache clean --force
COPY --from=pruefen /app/build/server.cjs ./build/server.cjs
COPY --from=pruefen /app/public ./public
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/healthz || exit 1
CMD ["node", "build/server.cjs"]
