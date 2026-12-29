FROM node:22-alpine AS base

FROM base AS builder
WORKDIR /app
COPY . .
RUN npm ci
RUN npm run build --workspace=apps/enrollments-api
RUN mkdir -p /app/apps/enrollments-api/node_modules

FROM base AS runner
WORKDIR /app
COPY --from=builder /app/package.json /app/package.json
COPY --from=builder /app/package-lock.json /app/package-lock.json
COPY --from=builder /app/node_modules /app/node_modules
COPY --from=builder /app/apps/enrollments-api/node_modules /app/apps/enrollments-api/node_modules
COPY --from=builder /app/apps/enrollments-api/dist /app/apps/enrollments-api/dist
COPY --from=builder /app/apps/enrollments-api/package.json /app/apps/enrollments-api/package.json
COPY --from=builder /app/apps/enrollments-api/kysely.config.ts /app/apps/enrollments-api/kysely.config.ts
COPY --from=builder /app/apps/enrollments-api/tsconfig.json /app/apps/enrollments-api/tsconfig.json
COPY --from=builder /app/apps/enrollments-api/src/libs/database /app/apps/enrollments-api/src/libs/database

WORKDIR /app/apps/enrollments-api
CMD ["node", "dist/main"]
