FROM oven/bun:1.2.15-alpine AS builder

WORKDIR /app

COPY package.json ./
RUN bun install
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN bun --bun next build --webpack

FROM oven/bun:1.2.15-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/next.config.ts ./next.config.ts

EXPOSE 3000

CMD ["bun", "--bun", "next", "start", "--hostname", "0.0.0.0", "--port", "3000"]
