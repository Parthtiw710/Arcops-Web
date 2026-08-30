FROM oven/bun:alpine
WORKDIR /app

COPY package.json bun.lock ./
RUN bun install

COPY . .
RUN bun run build

EXPOSE 3000
CMD ["bun", "x", "vite", "preview", "--host", "0.0.0.0", "--port", "3000"]
