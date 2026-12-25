import fs from 'node:fs';
import { spawn } from 'node:child_process';
import type { VoiceCapabilities, VoiceNarrationConfig } from '../../shared/types';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function detectVoiceCapabilities(): VoiceCapabilities {
  const azureKey = process.env.AZURE_SPEECH_KEY?.trim();
  const azureRegion = process.env.AZURE_SPEECH_REGION?.trim();
  if (azureKey && azureRegion) {
    return {
      serverSynthesisAvailable: true,
      providerLabel: `Azure Neural Speech (${azureRegion})`,
      supportedLanguages: ['en', 'ta'],
      browserPreviewSupported: true,
      note: 'Neural English and Tamil voice narration is configured and will be mixed cleanly into exported MP4 videos with VRM lip-sync.',
    };
  }

  const piperBin = process.env.PIPER_BIN?.trim();
  const piperEn = process.env.PIPER_MODEL_EN?.trim();
  const piperTa = process.env.PIPER_MODEL_TA?.trim();
  if (piperBin && fs.existsSync(piperBin) && (piperEn || piperTa)) {
    const langs: Array<'en' | 'ta'> = [];
    if (piperEn) langs.push('en');
    if (piperTa) langs.push('ta');
    return {
      serverSynthesisAvailable: true,
      providerLabel: 'Local Piper Neural TTS',
      supportedLanguages: langs,
      browserPreviewSupported: true,
      note: `Local Piper offline TTS enabled for: ${langs.join(', ').toUpperCase()}.`,
    };
  }

  return {
    serverSynthesisAvailable: false,
    providerLabel: 'Not configured on server (Browser Live Preview only)',
    supportedLanguages: ['en', 'ta'],
    browserPreviewSupported: true,
    note: 'Baked MP4 voice narration requires a free-tier TTS configuration (e.g., AZURE_SPEECH_KEY + AZURE_SPEECH_REGION for 500K free chars/month in English & Tamil, or local PIPER_BIN). You can still preview voices live in your browser and drive silent 3D VRM dialogue lip-sync cleanly.',
  };
}

/**
 * Extracts per-frame lip-sync openness curve [0..1] from a PCM 16-bit WAV file.
 */
export function extractLipSyncEnvelopeFromWav(wavPath: string, totalFrames: number, fps: number): number[] {
  const frames = Math.max(1, totalFrames);
  const out = new Array<number>(frames).fill(0);
  if (!fs.existsSync(wavPath)) return out;
  const buf = fs.readFileSync(wavPath);
  if (buf.length < 44) return out;

  // Locate 'data' chunk robustly
  let offset = 12;
  let dataStart = 44;
  let dataSize = Math.max(0, buf.length - 44);
  const sampleRate = buf.readUInt32LE(24) || 16000;
  const channels = Math.max(1, buf.readUInt16LE(22) || 1);
  while (offset + 8 < buf.length) {
    const tag = buf.toString('ascii', offset, offset + 4);
    const sz = buf.readUInt32LE(offset + 4);
    if (tag === 'data') {
      dataStart = offset + 8;
      dataSize = Math.min(sz, buf.length - dataStart);
      break;
    }
    offset += 8 + sz;
  }

  const samplesPerFrame = Math.max(1, Math.floor(sampleRate / Math.max(1, fps)));
  const bytesPerSample = 2 * channels;

  for (let f = 0; f < frames; f++) {
    const startSample = f * samplesPerFrame;
    let sumSq = 0;
    let count = 0;
    for (let s = 0; s < samplesPerFrame; s += 4) {
      const byteIdx = dataStart + (startSample + s) * bytesPerSample;
      if (byteIdx + 1 >= dataStart + dataSize) break;
      const sample = buf.readInt16LE(byteIdx) / 32768;
      sumSq += sample * sample;
      count++;
    }
    const rms = count > 0 ? Math.sqrt(sumSq / count) : 0;
    out[f] = Math.max(0, Math.min(1, Number((rms * 4.2).toFixed(3))));
  }
  return out;
}

export async function synthesizeNarrationWav(params: {
  text: string;
  config: VoiceNarrationConfig;
  outputWavPath: string;
  fps: number;
  totalFrames: number;
}): Promise<{ ok: boolean; reason?: string; lipSyncFrames?: number[] }> {
  const cleanText = params.text.trim();
  if (!cleanText) {
    return { ok: false, reason: 'No narration script text provided.' };
  }

  const caps = detectVoiceCapabilities();
  if (!caps.serverSynthesisAvailable) {
    return { ok: false, reason: caps.note };
  }

  const azureKey = process.env.AZURE_SPEECH_KEY?.trim();
  const azureRegion = process.env.AZURE_SPEECH_REGION?.trim();
  if (azureKey && azureRegion) {
    const voiceName =
      params.config.language === 'ta'
        ? params.config.gender === 'male'
          ? 'ta-IN-ValluvarNeural'
          : 'ta-IN-PallaviNeural'
        : params.config.gender === 'male'
          ? 'en-IN-PrabhatNeural'
          : 'en-IN-NeerjaNeural';

    const ratePct = Math.round((Math.max(0.75, Math.min(1.25, params.config.speed)) - 1) * 100);
    const rateAttr = `${ratePct >= 0 ? '+' : ''}${ratePct}%`;
    const ssml = `<speak version="1.0" xml:lang="${params.config.language === 'ta' ? 'ta-IN' : 'en-IN'}"><voice name="${voiceName}"><prosody rate="${rateAttr}">${escapeXml(cleanText)}</prosody></voice></speak>`;

    const endpoint = `https://${azureRegion}.tts.speech.microsoft.com/cognitiveservices/v1`;
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': azureKey,
        'Content-Type': 'application/ssml+xml',
        'X-Microsoft-OutputFormat': 'riff-24khz-16bit-mono-pcm',
      },
      body: ssml,
    });
    if (!resp.ok) {
      return { ok: false, reason: `Azure TTS responded with status ${resp.status}.` };
    }
    const arr = Buffer.from(await resp.arrayBuffer());
    fs.writeFileSync(params.outputWavPath, arr);
    const lipSyncFrames = extractLipSyncEnvelopeFromWav(params.outputWavPath, params.totalFrames, params.fps);
    return { ok: true, lipSyncFrames };
  }

  const piperBin = process.env.PIPER_BIN?.trim();
  const modelPath =
    params.config.language === 'ta' ? process.env.PIPER_MODEL_TA?.trim() : process.env.PIPER_MODEL_EN?.trim();
  if (piperBin && modelPath && fs.existsSync(piperBin) && fs.existsSync(modelPath)) {
    await new Promise<void>((resolve, reject) => {
      const child = spawn(piperBin, ['--model', modelPath, '--output_file', params.outputWavPath], {
        stdio: ['pipe', 'ignore', 'pipe'],
      });
      const timer = setTimeout(() => {
        child.kill('SIGKILL');
        reject(new Error('Piper TTS timed out'));
      }, 30_000);
      child.on('error', (err) => {
        clearTimeout(timer);
        reject(err);
      });
      child.on('close', (code) => {
        clearTimeout(timer);
        if (code === 0) resolve();
        else reject(new Error(`Piper TTS exited with code ${code}`));
      });
      child.stdin.write(cleanText);
      child.stdin.end();
    });
    const lipSyncFrames = extractLipSyncEnvelopeFromWav(params.outputWavPath, params.totalFrames, params.fps);
    return { ok: true, lipSyncFrames };
  }

  return { ok: false, reason: 'Requested language/voice is not configured on the server TTS engine.' };
}
