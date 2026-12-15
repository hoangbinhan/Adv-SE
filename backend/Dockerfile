# Build context: repository root (docker compose sets it), so the Neo4j seed files can be copied in.
FROM node:22-alpine AS build
WORKDIR /app/backend
COPY backend/package.json backend/package-lock.json ./
RUN npm ci
COPY backend/ ./
RUN npx prisma generate && npm run build && npm prune --omit=dev

FROM node:22-alpine
WORKDIR /app/backend
ENV NODE_ENV=production PORT=3000 NEO4J_SEED_DIR=/app/neo4j/seed
COPY --from=build /app/backend/node_modules ./node_modules
COPY --from=build /app/backend/dist ./dist
COPY --from=build /app/backend/prisma ./prisma
COPY backend/package.json ./
COPY backend/docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
COPY neo4j/seed /app/neo4j/seed
# Windows checkouts may turn the script into CRLF, which breaks the shebang: strip it
RUN sed -i 's/\r$//' /usr/local/bin/docker-entrypoint.sh && chmod +x /usr/local/bin/docker-entrypoint.sh
USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=5s --start-period=60s --retries=5 \
  CMD wget -qO- http://127.0.0.1:3000/api/time >/dev/null || exit 1
ENTRYPOINT ["sh", "/usr/local/bin/docker-entrypoint.sh"]
CMD ["node", "dist/src/main.js"]
