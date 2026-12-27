import fs from 'node:fs';
import type { MusicTrackId } from '../../shared/types';

const SAMPLE_RATE = 44100;

interface MusicalPalette {
  tempoBpm: number;
  chordsMidi: number[][];
  arpeggioOffsets: number[];
  timbre:
    | 'piano'
    | 'strings'
    | 'acoustic'
    | 'rain_piano'
    | 'celesta'
    | 'violin_pad'
    | 'harp'
    | 'lofi_keys'
    | 'bamboo_flute'
    | 'orchestra';
  rainLevel: number;
  oceanLevel: number;
}

const TRACK_CONFIGS: Record<Exclude<MusicTrackId, 'none'>, MusicalPalette> = {
  moonlit_piano: {
    tempoBpm: 68,
    // Am9 -> Fmaj7 -> Cmaj9 -> G6
    chordsMidi: [
      [45, 52, 57, 60, 64, 71],
      [41, 48, 53, 57, 60, 64],
      [48, 55, 60, 64, 67, 74],
      [43, 50, 55, 59, 62, 69],
    ],
    arpeggioOffsets: [1, 2, 3, 4, 5, 3, 4, 2],
    timbre: 'piano',
    rainLevel: 0.015,
    oceanLevel: 0,
  },
  velvet_romance: {
    tempoBpm: 72,
    // Fmaj9 -> G6 -> Em7 -> Am9
    chordsMidi: [
      [41, 48, 53, 57, 60, 67],
      [43, 50, 55, 59, 62, 67],
      [40, 47, 52, 55, 59, 67],
      [45, 52, 57, 60, 64, 71],
    ],
    arpeggioOffsets: [2, 3, 4, 5, 4, 3, 4, 5],
    timbre: 'strings',
    rainLevel: 0,
    oceanLevel: 0.02,
  },
  golden_dawn_acoustic: {
    tempoBpm: 84,
    // Cmaj9 -> Gsus4/B -> Am7 -> Fmaj9
    chordsMidi: [
      [48, 55, 60, 64, 67, 74],
      [47, 55, 60, 62, 67, 74],
      [45, 52, 57, 60, 64, 67],
      [41, 48, 53, 57, 60, 67],
    ],
    arpeggioOffsets: [1, 3, 2, 4, 5, 4, 3, 2],
    timbre: 'acoustic',
    rainLevel: 0,
    oceanLevel: 0,
  },
  rain_ocean_sanctuary: {
    tempoBpm: 58,
    // Dm9 -> Bbmaj7 -> Fmaj7 -> Csus2
    chordsMidi: [
      [38, 45, 50, 53, 57, 64],
      [46, 53, 58, 62, 65, 69],
      [41, 48, 53, 57, 60, 64],
      [48, 55, 60, 62, 67, 72],
    ],
    arpeggioOffsets: [2, 4, 3, 5, 2, 4, 3, 4],
    timbre: 'rain_piano',
    rainLevel: 0.14,
    oceanLevel: 0.18,
  },
  starlight_celebration: {
    tempoBpm: 98,
    // Gmaj9 -> D/F# -> Em7 -> Cmaj9
    chordsMidi: [
      [43, 50, 55, 59, 62, 69],
      [42, 50, 54, 57, 62, 69],
      [40, 47, 52, 55, 59, 67],
      [48, 55, 60, 64, 67, 74],
    ],
    arpeggioOffsets: [1, 2, 4, 3, 5, 4, 3, 5],
    timbre: 'celesta',
    rainLevel: 0,
    oceanLevel: 0,
  },
  sacred_dusk_violin: {
    tempoBpm: 64,
    // Em9 -> Cmaj7 -> G6 -> Dsus2
    chordsMidi: [
      [40, 47, 52, 55, 59, 66],
      [48, 55, 60, 64, 67, 71],
      [43, 50, 55, 59, 62, 67],
      [38, 45, 50, 52, 57, 66],
    ],
    arpeggioOffsets: [2, 3, 4, 5, 3, 4, 5, 4],
    timbre: 'violin_pad',
    rainLevel: 0.03,
    oceanLevel: 0.03,
  },
  eternal_proposal_harp: {
    tempoBpm: 62,
    // Ebmaj9 -> Cm9 -> Abmaj7 -> Bb6
    chordsMidi: [
      [39, 46, 51, 55, 58, 65],
      [36, 43, 48, 51, 55, 62],
      [44, 51, 56, 60, 63, 67],
      [46, 53, 58, 62, 65, 69],
    ],
    arpeggioOffsets: [0, 1, 2, 3, 4, 5, 4, 3],
    timbre: 'harp',
    rainLevel: 0,
    oceanLevel: 0.02,
  },
  lofi_twilight_chill: {
    tempoBpm: 74,
    // Fmaj9 -> E7alt/G# -> Am9 -> C9sus4
    chordsMidi: [
      [41, 48, 53, 57, 60, 67],
      [40, 47, 52, 56, 62, 64],
      [45, 52, 57, 60, 64, 71],
      [48, 55, 60, 62, 67, 70],
    ],
    arpeggioOffsets: [1, 3, 2, 4, 1, 5, 3, 2],
    timbre: 'lofi_keys',
    rainLevel: 0.09,
    oceanLevel: 0,
  },
  flute_breeze_serenade: {
    tempoBpm: 66,
    // Dsus2 (Mohanam pentatonic flavor) -> Bm7 -> Gmaj7 -> A6
    chordsMidi: [
      [38, 45, 50, 54, 57, 66],
      [47, 54, 59, 62, 66, 71],
      [43, 50, 55, 59, 62, 69],
      [45, 52, 57, 61, 64, 69],
    ],
    arpeggioOffsets: [2, 3, 4, 5, 4, 3, 2, 4],
    timbre: 'bamboo_flute',
    rainLevel: 0.02,
    oceanLevel: 0.04,
  },
  grand_cinema_orchestra: {
    tempoBpm: 76,
    // Bbmaj7 -> F/A -> Gm9 -> Ebmaj9
    chordsMidi: [
      [46, 53, 58, 62, 65, 72],
      [45, 53, 57, 60, 65, 69],
      [43, 50, 55, 58, 62, 69],
      [39, 46, 51, 55, 58, 65],
    ],
    arpeggioOffsets: [1, 2, 3, 5, 4, 3, 2, 5],
    timbre: 'orchestra',
    rainLevel: 0,
    oceanLevel: 0,
  },
};

function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Generates an original, royalty-free stereo 44.1kHz WAV soundtrack + subtle SFX cues.
 */
export function synthesizeSoundtrackWav(params: {
  outputPath: string;
  trackId: MusicTrackId;
  durationSeconds: number;
  volume: number;
  includeSfx: boolean;
  sfxVolume?: number;
  fadeInSec?: number;
  fadeOutSec?: number;
  cueTimesSeconds: number[];
  endingStartSeconds: number;
  seed: number;
}): void {
  const totalSamples = Math.max(SAMPLE_RATE, Math.floor(params.durationSeconds * SAMPLE_RATE));
  const left = new Float32Array(totalSamples);
  const right = new Float32Array(totalSamples);

  if (params.trackId === 'none' || params.volume <= 0.001) {
    writeStereoWav(params.outputPath, left, right);
    return;
  }

  const gen = synthesizeStages({ ...params, trackId: params.trackId }, left, right, totalSamples);
  while (!gen.next().done) {
    // synchronous drain
  }
  writeStereoWav(params.outputPath, left, right);
}

/**
 * Non-blocking async soundtrack synthesis: yields back to the Node event loop cleanly
 * between chord blocks and post-FX passes so Render Free Tier stays responsive under HTTP load.
 */
export async function synthesizeSoundtrackWavAsync(params: {
  outputPath: string;
  trackId: MusicTrackId;
  durationSeconds: number;
  volume: number;
  includeSfx: boolean;
  sfxVolume?: number;
  fadeInSec?: number;
  fadeOutSec?: number;
  cueTimesSeconds: number[];
  endingStartSeconds: number;
  seed: number;
}): Promise<void> {
  const totalSamples = Math.max(SAMPLE_RATE, Math.floor(params.durationSeconds * SAMPLE_RATE));
  const left = new Float32Array(totalSamples);
  const right = new Float32Array(totalSamples);

  if (params.trackId === 'none' || params.volume <= 0.001) {
    writeStereoWav(params.outputPath, left, right);
    return;
  }

  for (const _ of synthesizeStages({ ...params, trackId: params.trackId }, left, right, totalSamples)) {
    await new Promise<void>((r) => setImmediate(r));
  }
  writeStereoWav(params.outputPath, left, right);
}

function* synthesizeStages(
  params: {
    trackId: Exclude<MusicTrackId, 'none'>;
    durationSeconds: number;
    volume: number;
    includeSfx: boolean;
    sfxVolume?: number;
    fadeInSec?: number;
    fadeOutSec?: number;
    cueTimesSeconds: number[];
    endingStartSeconds: number;
    seed: number;
  },
  left: Float32Array,
  right: Float32Array,
  totalSamples: number
): Generator<void, void, unknown> {
  const cfg = TRACK_CONFIGS[params.trackId] || TRACK_CONFIGS.moonlit_piano;
  const masterGain = Math.max(0.05, Math.min(1, params.volume)) * 0.72;

  const beatDur = 60 / cfg.tempoBpm;
  const eighthDur = beatDur / 2;
  const chordDur = beatDur * 4;

  // Deterministic PRNG for warm ambience textures
  let rngState = (params.seed || 1337) >>> 0;
  const nextRand = () => {
    rngState = (1664525 * rngState + 1013904223) >>> 0;
    return rngState / 0xffffffff;
  };

  // 1. Add lush warm pad / string layer per chord
  const numChords = Math.ceil(params.durationSeconds / chordDur);
  for (let c = 0; c < numChords; c++) {
    const chord = cfg.chordsMidi[c % cfg.chordsMidi.length];
    const startSec = c * chordDur;
    const endSec = Math.min(params.durationSeconds, startSec + chordDur + 0.55);
    const startIdx = Math.floor(startSec * SAMPLE_RATE);
    const endIdx = Math.min(totalSamples, Math.floor(endSec * SAMPLE_RATE));

    // Root + 3rd + 5th + 7th/9th
    const padNotes = [chord[0], chord[1], chord[2], chord[3], chord[4]];
    for (let nIdx = 0; nIdx < padNotes.length; nIdx++) {
      const freq = midiToHz(padNotes[nIdx]);
      const detune = nIdx % 2 === 0 ? 1.0018 : 0.9982;
      const pan = 0.25 + (nIdx / padNotes.length) * 0.5;
      const amp = (nIdx === 0 ? 0.14 : 0.068) * (cfg.timbre === 'strings' || cfg.timbre === 'violin_pad' || cfg.timbre === 'orchestra' ? 1.38 : 0.85);

      for (let i = startIdx; i < endIdx; i++) {
        const localT = (i - startIdx) / SAMPLE_RATE;
        const totalLocal = (endIdx - startIdx) / SAMPLE_RATE;
        const attack = Math.min(1, localT / 0.85);
        const release = Math.min(1, Math.max(0, (totalLocal - localT) / 0.85));
        const env = attack * release;

        // Warm low-harmonic string waveform (sine + soft 2nd & 3rd harmonics)
        const p1 = 2 * Math.PI * freq * localT;
        const p2 = 2 * Math.PI * freq * detune * localT;
        const sample =
          (Math.sin(p1) * 0.65 + Math.sin(p1 * 2) * 0.22 + Math.sin(p1 * 3) * 0.08 + Math.sin(p2) * 0.45) *
          amp *
          env;
        left[i] += sample * (1 - pan * 0.4);
        right[i] += sample * (0.6 + pan * 0.4);
      }
    }
    if (c % 2 === 1) yield;
  }

  // 2. Add expressive melodic / felt-piano / acoustic / celesta notes
  const totalSteps = Math.floor(params.durationSeconds / eighthDur);
  for (let step = 0; step < totalSteps; step++) {
    const tSec = step * eighthDur;
    const chordIndex = Math.floor(tSec / chordDur) % cfg.chordsMidi.length;
    const chord = cfg.chordsMidi[chordIndex];
    const arpChoice = cfg.arpeggioOffsets[step % cfg.arpeggioOffsets.length];
    const octaveShift = step % 16 === 14 ? 12 : 0;
    const midi = chord[arpChoice % chord.length] + octaveShift;
    const freq = midiToHz(midi);

    // Slight expressive humanization in velocity
    const accent = step % 8 === 0 ? 1.15 : step % 4 === 0 ? 0.95 : 0.72;
    const noteLen = cfg.timbre === 'celesta' ? 1.8 : cfg.timbre === 'acoustic' ? 1.9 : 2.6;
    const startIdx = Math.floor(tSec * SAMPLE_RATE);
    const endIdx = Math.min(totalSamples, startIdx + Math.floor(noteLen * SAMPLE_RATE));
    const pan = 0.25 + ((arpChoice % 5) / 4) * 0.5;

    for (let i = startIdx; i < endIdx; i++) {
      const dt = (i - startIdx) / SAMPLE_RATE;
      const attack = Math.min(1, dt / (cfg.timbre === 'violin_pad' ? 0.14 : 0.012));
      const decayRate = cfg.timbre === 'celesta' ? 2.6 : cfg.timbre === 'acoustic' ? 2.3 : 1.7;
      const decay = Math.exp(-dt * decayRate);
      const env = attack * decay;

      const w = 2 * Math.PI * freq * dt;
      let wave = 0;
      if (cfg.timbre === 'celesta' || cfg.timbre === 'harp') {
        wave = Math.sin(w) * 0.68 + Math.sin(w * 2) * 0.28 + Math.sin(w * 4) * 0.12 * Math.exp(-dt * 7);
      } else if (cfg.timbre === 'acoustic' || cfg.timbre === 'lofi_keys') {
        wave =
          Math.sin(w) * 0.64 +
          Math.sin(w * 2) * 0.22 * Math.exp(-dt * 3.5) +
          Math.sin(w * 3) * 0.09 * Math.exp(-dt * 6);
      } else if (cfg.timbre === 'violin_pad' || cfg.timbre === 'bamboo_flute' || cfg.timbre === 'orchestra') {
        const vibrato = Math.sin(2 * Math.PI * (cfg.timbre === 'bamboo_flute' ? 5.2 : 4.8) * dt) * 0.005 * Math.min(1, dt * 1.5);
        const wv = 2 * Math.PI * freq * (1 + vibrato) * dt;
        wave = Math.sin(wv) * 0.7 + Math.sin(wv * 2) * 0.2 + Math.sin(wv * 3) * 0.06;
      } else {
        // Warm felt piano hammer tone
        wave =
          Math.sin(w) * 0.72 +
          Math.sin(w * 2) * 0.22 * Math.exp(-dt * 2.5) +
          Math.sin(w * 3) * 0.06 * Math.exp(-dt * 6);
      }

      const amp = 0.14 * accent * env;
      left[i] += wave * amp * (1 - pan * 0.45);
      right[i] += wave * amp * (0.55 + pan * 0.45);
    }
    if (step % 24 === 23) yield;
  }
  yield;

  // 3. Rain & Ocean ambient soundscape if enabled for track
  if (cfg.rainLevel > 0 || cfg.oceanLevel > 0) {
    let pinkB0 = 0,
      pinkB1 = 0,
      pinkB2 = 0;
    let lpL = 0,
      lpR = 0;
    for (let i = 0; i < totalSamples; i++) {
      const t = i / SAMPLE_RATE;
      const whiteL = nextRand() * 2 - 1;
      const whiteR = nextRand() * 2 - 1;

      pinkB0 = 0.99765 * pinkB0 + whiteL * 0.099046;
      pinkB1 = 0.963 * pinkB1 + whiteL * 0.2965164;
      pinkB2 = 0.57 * pinkB2 + whiteL * 1.0526913;
      const pink = (pinkB0 + pinkB1 + pinkB2 + whiteL * 0.1848) * 0.12;

      lpL = lpL * 0.96 + whiteL * 0.04;
      lpR = lpR * 0.96 + whiteR * 0.04;
      const oceanSwell = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(2 * Math.PI * 0.11 * t));

      left[i] += pink * cfg.rainLevel + lpL * cfg.oceanLevel * oceanSwell * 2.2;
      right[i] += (pink * 0.85 + whiteR * 0.03) * cfg.rainLevel + lpR * cfg.oceanLevel * oceanSwell * 2.2;
    }
    yield;
  }

  // 4. Optional subtle emotional SFX (soft chime shimmer at scene transitions & ending reveal)
  const sfxGain = typeof params.sfxVolume === 'number' ? Math.max(0, Math.min(1.5, params.sfxVolume)) : 1.0;
  if (params.includeSfx && sfxGain > 0.01) {
    const cues = [...params.cueTimesSeconds, params.endingStartSeconds];
    for (let cIdx = 0; cIdx < cues.length; cIdx++) {
      const cueSec = cues[cIdx];
      if (cueSec <= 0.2 || cueSec >= params.durationSeconds - 0.5) continue;
      const isEnding = cIdx === cues.length - 1;
      const chimeNotes = isEnding ? [76, 83, 88] : [79, 84];
      chimeNotes.forEach((midi, idx) => {
        const startIdx = Math.floor((cueSec + idx * 0.14) * SAMPLE_RATE);
        const dur = isEnding ? 2.8 : 1.4;
        const endIdx = Math.min(totalSamples, startIdx + Math.floor(dur * SAMPLE_RATE));
        const freq = midiToHz(midi);
        for (let i = startIdx; i < endIdx; i++) {
          const dt = (i - startIdx) / SAMPLE_RATE;
          const env = Math.min(1, dt / 0.03) * Math.exp(-dt * (isEnding ? 1.5 : 2.8));
          const sig =
            (Math.sin(2 * Math.PI * freq * dt) * 0.8 + Math.sin(4 * Math.PI * freq * dt) * 0.2) *
            env *
            (isEnding ? 0.08 : 0.045) *
            sfxGain;
          left[i] += sig * (idx % 2 === 0 ? 0.8 : 0.45);
          right[i] += sig * (idx % 2 === 0 ? 0.45 : 0.8);
        }
      });
    }
  }

  // 5. Lush stereo multi-tap reverb tail
  const delay1 = Math.floor(0.115 * SAMPLE_RATE);
  const delay2 = Math.floor(0.193 * SAMPLE_RATE);
  const delay3 = Math.floor(0.317 * SAMPLE_RATE);
  for (let i = delay3; i < totalSamples; i++) {
    const wetL = left[i - delay1] * 0.24 + right[i - delay2] * 0.18 + left[i - delay3] * 0.12;
    const wetR = right[i - delay1] * 0.24 + left[i - delay2] * 0.18 + right[i - delay3] * 0.12;
    left[i] = left[i] * 0.86 + wetL;
    right[i] = right[i] * 0.86 + wetR;
  }
  yield;

  // 6. Configurable smooth fade-in / fade-out, peak normalization & soft limiter
  const fadeInSec = Math.max(0, Math.min(5, params.fadeInSec ?? 1.0));
  const fadeOutSec = Math.max(0, Math.min(6, params.fadeOutSec ?? 2.0));
  const fadeInSamples = Math.min(totalSamples, Math.floor(fadeInSec * SAMPLE_RATE));
  const fadeOutSamples = Math.min(totalSamples, Math.floor(fadeOutSec * SAMPLE_RATE));
  let peak = 0.001;
  for (let i = 0; i < totalSamples; i++) {
    let f = 1;
    if (fadeInSamples > 0 && i < fadeInSamples) f *= i / fadeInSamples;
    if (fadeOutSamples > 0 && i > totalSamples - fadeOutSamples) f *= (totalSamples - i) / fadeOutSamples;
    left[i] *= f * masterGain;
    right[i] *= f * masterGain;
    const m = Math.max(Math.abs(left[i]), Math.abs(right[i]));
    if (m > peak) peak = m;
  }

  const normScale = peak > 0.88 ? 0.88 / peak : 1.0;
  for (let i = 0; i < totalSamples; i++) {
    left[i] = Math.tanh(left[i] * normScale);
    right[i] = Math.tanh(right[i] * normScale);
  }
}

function writeStereoWav(outputPath: string, left: Float32Array, right: Float32Array): void {
  const numSamples = left.length;
  const numChannels = 2;
  const bytesPerSample = 2;
  const dataSize = numSamples * numChannels * bytesPerSample;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // PCM chunk size
  buffer.writeUInt16LE(1, 20); // PCM format
  buffer.writeUInt16LE(numChannels, 22);
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * numChannels * bytesPerSample, 28);
  buffer.writeUInt16LE(numChannels * bytesPerSample, 32);
  buffer.writeUInt16LE(16, 34); // bits per sample
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    buffer.writeInt16LE(Math.round(l * 32767), offset);
    buffer.writeInt16LE(Math.round(r * 32767), offset + 2);
    offset += 4;
  }

  fs.writeFileSync(outputPath, buffer);
}
