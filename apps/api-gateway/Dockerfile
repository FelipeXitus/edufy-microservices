FROM node:22-alpine AS base

FROM base AS builder
WORKDIR /app
COPY . .
RUN npm ci
RUN npm run build --workspace=apps/api-gateway
RUN mkdir -p /app/apps/api-gateway/node_modules

FROM base AS runner
WORKDIR /app
COPY --from=builder /app/package.json /app/package.json
COPY --from=builder /app/package-lock.json /app/package-lock.json
COPY --from=builder /app/node_modules /app/node_modules
COPY --from=builder /app/apps/api-gateway/node_modules /app/apps/api-gateway/node_modules
COPY --from=builder /app/apps/api-gateway/dist /app/apps/api-gateway/dist
COPY --from=builder /app/apps/api-gateway/package.json /app/apps/api-gateway/package.json

WORKDIR /app/apps/api-gateway
CMD ["node", "dist/main"]
