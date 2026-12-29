FROM node:22-alpine AS base

FROM base AS builder
WORKDIR /app
COPY . .
RUN npm ci
RUN npm run build --workspace=apps/users-api
RUN mkdir -p /app/apps/users-api/node_modules

FROM base AS runner
WORKDIR /app
COPY --from=builder /app/package.json /app/package.json
COPY --from=builder /app/package-lock.json /app/package-lock.json
COPY --from=builder /app/node_modules /app/node_modules
COPY --from=builder /app/apps/users-api/node_modules /app/apps/users-api/node_modules
COPY --from=builder /app/apps/users-api/dist /app/apps/users-api/dist
COPY --from=builder /app/apps/users-api/package.json /app/apps/users-api/package.json
COPY --from=builder /app/apps/users-api/kysely.config.ts /app/apps/users-api/kysely.config.ts
COPY --from=builder /app/apps/users-api/database /app/apps/users-api/database

WORKDIR /app/apps/users-api
CMD ["node", "dist/main"]
