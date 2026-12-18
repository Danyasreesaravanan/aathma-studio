# Aathma Studio — AI Emotional Animated Video Creator (₹0 Architecture)

A full-stack, bilingual (English & தமிழ்) web application that transforms a user's exact, unaltered personal message into genuinely animated MP4 cinema with synthesized stereo music, versioned selective editing, My Videos Library management, and password-protected recipient experiences.

## Key Guarantees & Implemented Features

1. **100% Exact Original Message Preservation (`shared/messageIntegrity.ts`)**:
   - Never rewrites, translates, summarizes, corrects spelling/grammar, modifies punctuation/emojis, or removes line breaks.
   - Losslessly segments sentences for kinetic animation (`segments.map(s => s.raw).join('') === originalMessage`) and verifies SHA-256 + drawn Canvas2D text strings post-render.
   - Displays the complete exact original message in the emotional ending alongside a **clearly separated** AI closing line.
2. **Contextual Emotion Understanding (`server/ai/emotionAnalyzer.ts`)**:
   - Analyzes English, Tamil Unicode (`தமிழ்`), and Tanglish across 17 emotional dimensions with clause-level negation awareness and relationship-driven visual choreography (e.g., *Lover/Partner* vs *Best friend* vs *Parent* vs *Teacher*).
   - Optional local Ollama integration (`OLLAMA_URL`, `OLLAMA_MODEL`) at ₹0.
3. **Genuine Animated Video Rendering (`shared/sceneRenderer.ts`, `src/utils/clientVideoRenderer.ts`, `server/render/videoRenderer.ts`)**:
   - Uses browser WebCodecs (`VideoEncoder` + `mp4-muxer`) for fast 30fps hardware-accelerated H.264 Canvas2D rendering + server FFmpeg AAC audio muxing (`-c:v copy`, <35MB RAM), with automatic headless Chromium server fallback when available on high-RAM hosts.
   - Supports `9:16`, `16:9`, and `1:1` formats and `720p` / `1080p` (plus `4k` on high-RAM local machines).
4. **Procedural Royalty-Free Music & Audio Mixing (`server/audio/synthesizer.ts`)**:
   - Synthesizes original 44.1kHz stereo WAV soundtracks + ambient rain/ocean textures + gentle SFX cues, plus `None (Silent)` option, volume control, and live in-browser audio preview.
5. **Selective & Full Regeneration**:
   - Music-only updates remux the audio stream without re-rendering video frames (`-c:v copy`).
   - Visual/style/palette/lighting/format/duration updates or full regenerations save numbered versions cleanly.
6. **Password-Protected Share URLs & Independent Library Removal**:
   - Host passwords and per-video recipient passwords are hashed with salted `scrypt` (never stored in plain text).
   - Shared video streams enforce signed `HttpOnly` recipient session cookies and support HTTP `206 Partial Content` Range requests.
   - Removing a video from **My Videos Library** only hides it from the host's library display—the shared video file and recipient URL remain active.

## Running Locally

```bash
npm install
npm run build
npm start          # Serves built app & API on http://localhost:3001
```

## Deploying Remotely at ₹0 (24/7 Public URL, No Credit Card)

1. **Neon Free PostgreSQL (`DATABASE_URL`)** — 1 GB free Postgres, auto-wakes transparently on query.
2. **Backblaze B2 (`S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`)** — 10 GB free S3-compatible object storage for `.mp4` and `.jpg` files.
3. **Render Free Web Service (`render.yaml` + `Dockerfile`)** — 512 MB RAM, 750 free hours/month, no credit card. Set `APP_SECRET`, `DATABASE_URL`, `S3_*`, and `PUBLIC_BASE_URL` in Render Environment Variables. *(Note: Hugging Face Docker Spaces require a paid PRO plan `$9/mo`, so Render Free is recommended for strict ₹0 deployments.)*

No ₹0 free service provides an unconditional multi-year lifetime guarantee; always keep downloaded MP4 backups of treasured videos.
