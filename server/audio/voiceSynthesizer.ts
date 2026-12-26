import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import type { SceneBeat, VoiceCapabilities, VoiceNarrationConfig } from '../../shared/types';

export const NARRATION_MUX_DELAY_SECONDS = 0.8;

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

interface ResolvedPiperSetup {
  bin: string | null;
  enFemale: string | null;
  enMale: string | null;
  taModel: string | null;
  taMaleModel: string | null;
}

function firstExistingFile(candidates: Array<string | undefined>): string | null {
  for (const c of candidates) {
    const trimmed = c?.trim();
    if (!trimmed) continue;
    try {
      if (fs.existsSync(trimmed) && fs.statSync(trimmed).isFile()) {
        return trimmed;
      }
    } catch {
      // ignore inaccessible candidate paths
    }
  }
  return null;
}

function resolvePiperSetup(): ResolvedPiperSetup {
  if (process.env.PIPER_BIN?.trim().toLowerCase() === 'none') {
    return { bin: null, enFemale: null, enMale: null, taModel: null, taMaleModel: null };
  }
  const cwd = process.cwd();
  const exeName = process.platform === 'win32' ? 'piper.exe' : 'piper';
  const bin = firstExistingFile([
    process.env.PIPER_BIN,
    path.join(cwd, 'tools', 'piper', exeName),
    '/opt/piper/piper',
    '/usr/local/bin/piper',
  ]);
  if (!bin) {
    return { bin: null, enFemale: null, enMale: null, taModel: null, taMaleModel: null };
  }
  const binDir = path.dirname(bin);
  const enFemale = firstExistingFile([
    process.env.PIPER_MODEL_EN,
    path.join(binDir, 'models', 'en_US-amy-low.onnx'),
    path.join(cwd, 'tools', 'piper', 'models', 'en_US-amy-low.onnx'),
    '/opt/piper/models/en_US-amy-low.onnx',
  ]);
  const enMale = firstExistingFile([
    process.env.PIPER_MODEL_EN_MALE,
    path.join(binDir, 'models', 'en_US-ryan-low.onnx'),
    path.join(cwd, 'tools', 'piper', 'models', 'en_US-ryan-low.onnx'),
    '/opt/piper/models/en_US-ryan-low.onnx',
  ]);
  const taModel = firstExistingFile([
    process.env.PIPER_MODEL_TA,
    path.join(binDir, 'models', 'ta_IN-google-medium.onnx'),
    path.join(cwd, 'tools', 'piper', 'models', 'ta_IN-google-medium.onnx'),
    '/opt/piper/models/ta_IN-google-medium.onnx',
  ]);
  const taMaleModel = firstExistingFile([
    process.env.PIPER_MODEL_TA_MALE,
    taModel || undefined,
  ]);

  return { bin, enFemale, enMale, taModel, taMaleModel };
}

/**
 * Resolves the spoken narration script from UI config without altering stored originalMessage.
 */
export function resolveNarrationScript(
  input: { originalMessage: string },
  settings: { voiceNarration?: VoiceNarrationConfig; storyboard?: SceneBeat[] }
): string {
  const vn = settings.voiceNarration;
  if (!vn?.enabled || vn.narrationSource === 'browser_preview') {
    return '';
  }
  if (vn.narrationSource === 'custom_script' && vn.customScript?.trim()) {
    return vn.customScript.trim();
  }
  const dialogues = (settings.storyboard || [])
    .map((b) => b.dialogueText)
    .filter((d): d is string => Boolean(d && d.trim()))
    .join('. ');
  if (dialogues) return dialogues;
  return input.originalMessage.trim();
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

  const piper = resolvePiperSetup();
  if (piper.bin && (piper.enFemale || piper.enMale || piper.taModel)) {
    const langs: Array<'en' | 'ta'> = [];
    if (piper.enFemale || piper.enMale) langs.push('en');
    if (piper.taModel) langs.push('ta');
    return {
      serverSynthesisAvailable: true,
      providerLabel: 'Offline Piper Neural TTS (₹0 Free Open-Source)',
      supportedLanguages: langs,
      browserPreviewSupported: true,
      note: `Server MP4 narration enabled with zero-cost offline Piper neural voices (${langs.join(' & ').toUpperCase()}) + frame-accurate 3D VRM lip-sync.`,
    };
  }

  return {
    serverSynthesisAvailable: false,
    providerLabel: 'Not configured on server (Browser Live Preview only)',
    supportedLanguages: ['en', 'ta'],
    browserPreviewSupported: true,
    note: 'Baked MP4 voice narration requires a free-tier TTS configuration (offline Piper binary + ONNX models or AZURE_SPEECH_KEY). You can still preview voices live in your browser and drive silent 3D VRM dialogue lip-sync cleanly.',
  };
}

/**
 * Extracts per-frame lip-sync openness curve [0..1] from a PCM 16-bit WAV file,
 * shifted by delaySeconds to align cleanly with FFmpeg adelay muxing.
 */
export function extractLipSyncEnvelopeFromWav(
  wavPath: string,
  totalFrames: number,
  fps: number,
  delaySeconds = 0
): number[] {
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
  const leadFrames = Math.max(0, Math.round(delaySeconds * Math.max(1, fps)));

  for (let f = leadFrames; f < frames; f++) {
    const startSample = (f - leadFrames) * samplesPerFrame;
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
  delaySeconds?: number;
}): Promise<{ ok: boolean; reason?: string; lipSyncFrames?: number[] }> {
  const cleanText = params.text.trim();
  if (!cleanText) {
    return { ok: false, reason: 'No narration script text provided.' };
  }

  const caps = detectVoiceCapabilities();
  if (!caps.serverSynthesisAvailable) {
    return { ok: false, reason: caps.note };
  }

  const delaySeconds = params.delaySeconds ?? 0;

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
    const lipSyncFrames = extractLipSyncEnvelopeFromWav(
      params.outputWavPath,
      params.totalFrames,
      params.fps,
      delaySeconds
    );
    return { ok: true, lipSyncFrames };
  }

  const piper = resolvePiperSetup();
  const modelPath =
    params.config.language === 'ta'
      ? params.config.gender === 'male'
        ? piper.taMaleModel || piper.taModel
        : piper.taModel
      : params.config.gender === 'male'
        ? piper.enMale || piper.enFemale
        : piper.enFemale || piper.enMale;

  if (piper.bin && modelPath && fs.existsSync(piper.bin) && fs.existsSync(modelPath)) {
    const lengthScale = (1 / Math.max(0.75, Math.min(1.3, params.config.speed || 1))).toFixed(3);
    const args = ['--model', modelPath, '--length_scale', lengthScale, '--output_file', params.outputWavPath];

    // Multi-speaker Tamil model maps 0..22 (taf_ female) and 23..39 (tag_ male)
    if (params.config.language === 'ta' && path.basename(modelPath).includes('ta_IN-google')) {
      args.push('--speaker', params.config.gender === 'male' ? '23' : '0');
    }

    try {
      await new Promise<void>((resolve, reject) => {
        const child = spawn(piper.bin!, args, {
          cwd: path.dirname(piper.bin!),
          stdio: ['pipe', 'ignore', 'pipe'],
        });
        let stderr = '';
        child.stderr.on('data', (chunk: Buffer) => {
          stderr += chunk.toString('utf8');
          if (stderr.length > 2000) stderr = stderr.slice(-2000);
        });
        const timer = setTimeout(() => {
          child.kill('SIGKILL');
          reject(new Error('Piper TTS timed out'));
        }, 45_000);
        child.on('error', (err) => {
          clearTimeout(timer);
          reject(err);
        });
        child.on('close', (code) => {
          clearTimeout(timer);
          if (code === 0) resolve();
          else reject(new Error(`Piper TTS exited with code ${code}: ${stderr.slice(-300)}`));
        });
        child.stdin.write(Buffer.from(`${cleanText}\n`, 'utf8'));
        child.stdin.end();
      });

      if (!fs.existsSync(params.outputWavPath) || fs.statSync(params.outputWavPath).size <= 44) {
        return { ok: false, reason: 'Piper produced an empty audio file.' };
      }

      const lipSyncFrames = extractLipSyncEnvelopeFromWav(
        params.outputWavPath,
        params.totalFrames,
        params.fps,
        delaySeconds
      );
      return { ok: true, lipSyncFrames };
    } catch (err) {
      return {
        ok: false,
        reason: err instanceof Error ? err.message : 'Piper synthesis failed.',
      };
    }
  }

  return { ok: false, reason: 'Requested language/voice is not configured on the server TTS engine.' };
}
