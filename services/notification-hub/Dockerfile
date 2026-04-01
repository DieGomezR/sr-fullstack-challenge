FROM oven/bun:1.2.15-alpine

WORKDIR /app

COPY package.json package-lock.json* ./
RUN bun install

COPY . .

ENV HUB_HOST=0.0.0.0
ENV HUB_PORT=4001

EXPOSE 4001

CMD ["bun", "run", "services/notification-hub/index.ts"]
