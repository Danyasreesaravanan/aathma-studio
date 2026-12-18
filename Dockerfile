FROM node:22-bookworm-slim

# Install FFmpeg for fast low-RAM audio muxing (-c:v copy + AAC)
RUN apt-get update && apt-get install -y --no-install-recommends \
    ffmpeg \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

ENV FFMPEG_PATH=/usr/bin/ffmpeg
ENV NODE_ENV=production
ENV PORT=10000
ENV HOME=/home/node

WORKDIR /app

COPY --chown=node:node package*.json ./
RUN npm ci --ignore-scripts

COPY --chown=node:node . .
RUN npm run build && mkdir -p /app/data/objects && chown -R node:node /app

USER node

EXPOSE 10000
CMD ["node", "node_modules/tsx/dist/cli.mjs", "server/index.ts"]
