FROM node:22-bookworm-slim

# Install FFmpeg, Unicode emoji fonts, CA certs, and curl
RUN apt-get update && apt-get install -y --no-install-recommends \
    ffmpeg \
    fonts-noto-color-emoji \
    ca-certificates \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Install zero-budget offline Piper Neural TTS binary + English (female/male) & Tamil (40 speakers) ONNX models
RUN mkdir -p /opt/piper/models \
    && curl -fsSL https://github.com/rhasspy/piper/releases/download/2023.11.14-2/piper_linux_x86_64.tar.gz \
       | tar -xz --strip-components=1 -C /opt/piper \
    && curl -fsSL https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/amy/low/en_US-amy-low.onnx -o /opt/piper/models/en_US-amy-low.onnx \
    && curl -fsSL https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/amy/low/en_US-amy-low.onnx.json -o /opt/piper/models/en_US-amy-low.onnx.json \
    && curl -fsSL https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/ryan/low/en_US-ryan-low.onnx -o /opt/piper/models/en_US-ryan-low.onnx \
    && curl -fsSL https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/ryan/low/en_US-ryan-low.onnx.json -o /opt/piper/models/en_US-ryan-low.onnx.json \
    && curl -fsSL https://huggingface.co/rhasspy/piper-voices/resolve/main/ta/ta_IN/google/medium/ta_IN-google-medium.onnx -o /opt/piper/models/ta_IN-google-medium.onnx \
    && curl -fsSL https://huggingface.co/rhasspy/piper-voices/resolve/main/ta/ta_IN/google/medium/ta_IN-google-medium.onnx.json -o /opt/piper/models/ta_IN-google-medium.onnx.json \
    && node -e "const fs=require('fs'),p='/opt/piper/models/ta_IN-google-medium.onnx.json',j=JSON.parse(fs.readFileSync(p,'utf8'));for(const k of Object.keys(j.phoneme_id_map)){if([...k].length!==1)delete j.phoneme_id_map[k];}fs.writeFileSync(p,JSON.stringify(j));" \
    && chmod -R a+rX /opt/piper \
    && chmod +x /opt/piper/piper

ARG RENDER_GIT_COMMIT=""
ENV RENDER_GIT_COMMIT=${RENDER_GIT_COMMIT}
ENV FFMPEG_PATH=/usr/bin/ffmpeg
ENV PIPER_BIN=/opt/piper/piper
ENV PIPER_MODEL_EN=/opt/piper/models/en_US-amy-low.onnx
ENV PIPER_MODEL_EN_MALE=/opt/piper/models/en_US-ryan-low.onnx
ENV PIPER_MODEL_TA=/opt/piper/models/ta_IN-google-medium.onnx
ENV PORT=10000
ENV HOME=/home/node

WORKDIR /app

# Install ALL dependencies once before building client + lean ESM server bundle
COPY --chown=node:node package*.json ./
RUN npm ci --include=dev --ignore-scripts

COPY --chown=node:node . .
RUN npm run build && mkdir -p /app/data/objects && chown -R node:node /app/data /app/dist /app/dist-server

ENV NODE_ENV=production
USER node

EXPOSE 10000
CMD ["node", "dist-server/index.mjs"]
