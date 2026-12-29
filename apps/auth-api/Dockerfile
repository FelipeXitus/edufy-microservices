FROM node:22-alpine AS base

FROM base AS builder
WORKDIR /app
COPY . .
RUN npm ci
RUN npm run build --workspace=apps/auth-api
RUN mkdir -p /app/apps/auth-api/node_modules

FROM base AS runner
WORKDIR /app
COPY --from=builder /app/package.json /app/package.json
COPY --from=builder /app/package-lock.json /app/package-lock.json
COPY --from=builder /app/node_modules /app/node_modules
COPY --from=builder /app/apps/auth-api/node_modules /app/apps/auth-api/node_modules
COPY --from=builder /app/apps/auth-api/dist /app/apps/auth-api/dist
COPY --from=builder /app/apps/auth-api/package.json /app/apps/auth-api/package.json
COPY --from=builder /app/apps/auth-api/kysely.config.ts /app/apps/auth-api/kysely.config.ts
COPY --from=builder /app/apps/auth-api/database /app/apps/auth-api/database

WORKDIR /app/apps/auth-api
CMD ["node", "dist/main"]
