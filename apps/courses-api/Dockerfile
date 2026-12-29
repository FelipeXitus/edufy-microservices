FROM node:22-alpine AS base

FROM base AS builder
WORKDIR /app
COPY . .
RUN npm ci
RUN npm run build --workspace=apps/courses-api
RUN mkdir -p /app/apps/courses-api/node_modules

FROM base AS runner
WORKDIR /app
COPY --from=builder /app/package.json /app/package.json
COPY --from=builder /app/package-lock.json /app/package-lock.json
COPY --from=builder /app/node_modules /app/node_modules
COPY --from=builder /app/apps/courses-api/node_modules /app/apps/courses-api/node_modules
COPY --from=builder /app/apps/courses-api/dist /app/apps/courses-api/dist
COPY --from=builder /app/apps/courses-api/package.json /app/apps/courses-api/package.json
COPY --from=builder /app/apps/courses-api/kysely.config.ts /app/apps/courses-api/kysely.config.ts
COPY --from=builder /app/apps/courses-api/tsconfig.json /app/apps/courses-api/tsconfig.json
COPY --from=builder /app/apps/courses-api/src/libs/database /app/apps/courses-api/src/libs/database

WORKDIR /app/apps/courses-api
CMD ["node", "dist/main"]
