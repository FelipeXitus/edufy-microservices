FROM node:22-alpine AS base

FROM base AS builder
WORKDIR /app
COPY . .
RUN npm ci
RUN npm run build --workspace=apps/support-api
RUN mkdir -p /app/apps/support-api/node_modules

FROM base AS runner
WORKDIR /app
COPY --from=builder /app/package.json /app/package.json
COPY --from=builder /app/package-lock.json /app/package-lock.json
COPY --from=builder /app/node_modules /app/node_modules
COPY --from=builder /app/apps/support-api/node_modules /app/apps/support-api/node_modules
COPY --from=builder /app/apps/support-api/dist /app/apps/support-api/dist
COPY --from=builder /app/apps/support-api/package.json /app/apps/support-api/package.json

WORKDIR /app/apps/support-api
CMD ["node", "dist/main"]
