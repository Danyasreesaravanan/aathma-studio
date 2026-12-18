import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
import { detectChromiumExecutable } from '../server/config';
import { segmentOriginalMessage, verifySegmentsLossless } from '../shared/messageIntegrity';
import { analyzeEmotionalContext } from '../server/ai/emotionAnalyzer';
import { synthesizeSoundtrackWav } from '../server/audio/synthesizer';
import { sha256Text } from '../server/auth/security';
import type { VideoInputPayload } from '../shared/types';

async function testOriginalMessagePreservation() {
  console.log('1) Testing strict original message preservation & lossless segmentation...');
  const samples = [
    'Happy Birthday!! 🎂🎉\n\nMay every single dream you carry shine brighter this year...\nEven on tough days, remember Dr. Strange once said 3.14 things matter! ❤️',
    'வணக்கம் அன்பே! நீ இல்லாமல் ஒவ்வொரு நாளும் ஏக்கமாக இருக்கிறது...\nஎன்றும் உன் நினைவுடன் ❤️✨',
    'Machan!! Happy Birthday da 🎂🥳\nநீ எப்பவும் சந்தோஷமா இருக்கணும்... Never forget our college days at Marina beach!!',
    '   Leading spaces & trailing spaces   \nLine two without punctuation\nLine three!   ',
    'SingleWordNoPunctuation🔥',
  ];

  for (const msg of samples) {
    const segs = segmentOriginalMessage(msg);
    assert.ok(segs.length >= 1, 'Expected at least 1 segment');
    assert.equal(verifySegmentsLossless(msg, segs), true, 'Lossless invariant failed');
    assert.equal(
      segs.map((s) => s.raw).join(''),
      msg,
      'Concatenated raw slices must equal originalMessage code-unit for code-unit'
    );
    for (const s of segs) {
      assert.equal(s.display, s.raw, 'display must remain identical to raw');
    }
  }
  console.log('   ✓ Passed lossless English, Tamil, Tanglish, whitespace, and emoji preservation');
}

async function testContextualEmotionAnalysis() {
  console.log('2) Testing contextual emotion understanding & relationship differentiation...');

  const basePayload: VideoInputPayload = {
    originalMessage: 'You stood beside me when the nights felt endless. Thank you for never giving up on me.',
    recipientName: 'Arjun',
    relationship: 'Lover / Partner',
    relationshipCategory: 'Lover / Partner',
    purpose: 'Expressing feelings',
    purposeCategory: 'Expressing feelings',
    occasion: 'Just Because / Random Day',
    occasionCategory: 'Just Because / Random Day',
    optional: {},
    uiLanguage: 'en',
  };

  const romanticResult = await analyzeEmotionalContext(basePayload);
  const friendResult = await analyzeEmotionalContext({
    ...basePayload,
    relationship: 'Best friend',
    relationshipCategory: 'Best friend',
  });
  const teacherResult = await analyzeEmotionalContext({
    ...basePayload,
    relationship: 'Teacher',
    relationshipCategory: 'Teacher',
  });

  assert.notEqual(
    romanticResult.relationshipDynamic,
    friendResult.relationshipDynamic,
    'Romantic partner vs Best friend must have distinct relationshipDynamics'
  );
  assert.notEqual(
    romanticResult.recommendedEnvironment,
    friendResult.recommendedEnvironment,
    'Identical message for lover vs best friend should select different visual environments'
  );
  assert.equal(teacherResult.relationshipDynamic, 'respectful_gratitude');

  // Negation awareness test
  const negated = await analyzeEmotionalContext({
    ...basePayload,
    originalMessage: 'With you around, I am never lonely anymore. Don’t cry, brighter days are ahead!',
  });
  assert.notEqual(negated.primaryEmotion, 'loneliness', 'Negated "never lonely" must not trigger loneliness');

  // Tamil / Tanglish test
  const tamilMissing = await analyzeEmotionalContext({
    ...basePayload,
    originalMessage: 'உன்னை ரொம்ப miss panren... தூரத்தில் இருந்தாலும் என் நினைவில் நீயே ❤️🥺',
    purpose: 'Missing someone',
    purposeCategory: 'Missing someone',
    occasion: 'Long Distance / Missing You',
    occasionCategory: 'Long Distance / Missing You',
  });
  assert.equal(tamilMissing.primaryEmotion, 'missing_someone');
  assert.ok(tamilMissing.detectedScripts.includes('tamil'));
  assert.ok(tamilMissing.detectedScripts.includes('tanglish'));
  assert.ok(tamilMissing.detectedScripts.includes('emoji'));

  console.log('   ✓ Passed contextual analysis, negation handling, Tamil/Tanglish, and relationship differentiation');
}

async function testAudioSynthesis() {
  console.log('3) Testing procedural stereo WAV soundtrack synthesizer...');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aathma-test-aud-'));
  try {
    const wavPath = path.join(tmpDir, 'music.wav');
    synthesizeSoundtrackWav({
      outputPath: wavPath,
      trackId: 'moonlit_piano',
      durationSeconds: 3,
      volume: 0.8,
      includeSfx: true,
      cueTimesSeconds: [1.0],
      endingStartSeconds: 2.0,
      seed: 42,
    });
    const buf = fs.readFileSync(wavPath);
    assert.equal(buf.subarray(0, 4).toString('ascii'), 'RIFF');
    assert.equal(buf.subarray(8, 12).toString('ascii'), 'WAVE');
    assert.ok(buf.length > 500000, '3s stereo 44.1kHz WAV should be > 500KB');

    // Verify non-zero audio amplitude
    let maxSample = 0;
    for (let i = 44; i < buf.length; i += 2) {
      const sample = Math.abs(buf.readInt16LE(i));
      if (sample > maxSample) maxSample = sample;
    }
    assert.ok(maxSample > 500, 'Synthesized music must contain audible waveform signal');

    const silentPath = path.join(tmpDir, 'silent.wav');
    synthesizeSoundtrackWav({
      outputPath: silentPath,
      trackId: 'none',
      durationSeconds: 2,
      volume: 0.8,
      includeSfx: false,
      cueTimesSeconds: [],
      endingStartSeconds: 1.5,
      seed: 42,
    });
    const silentBuf = fs.readFileSync(silentPath);
    let silentMax = 0;
    for (let i = 44; i < silentBuf.length; i += 2) {
      const sample = Math.abs(silentBuf.readInt16LE(i));
      if (sample > silentMax) silentMax = sample;
    }
    assert.equal(silentMax, 0, 'Track "none" must produce clean silence');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
  console.log('   ✓ Passed WAV header, stereo signal energy, and silent mode verification');
}

async function testFullEndToEndServerWorkflow() {
  console.log('4) Testing full E2E server, auth, genuine MP4 rendering, selective regen, password share & library removal...');
  const testDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aathma-e2e-'));
  const port = 3491;
  const baseUrl = `http://127.0.0.1:${port}`;

  const tsxCli = path.resolve('node_modules', 'tsx', 'dist', 'cli.mjs');
  const serverProc = spawn(process.execPath, [tsxCli, 'server/index.ts'], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      PORT: String(port),
      DATA_DIR: testDataDir,
      NODE_ENV: 'production',
      DISABLE_DOTENV: 'true',
      DATABASE_URL: '',
      S3_BUCKET: '',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let serverOutput = '';
  serverProc.stdout.on('data', (d) => (serverOutput += d.toString()));
  serverProc.stderr.on('data', (d) => (serverOutput += d.toString()));

  const cleanup = () => {
    serverProc.kill('SIGTERM');
    setTimeout(() => {
      try {
        fs.rmSync(testDataDir, { recursive: true, force: true });
      } catch {
        // ignore Windows file lock delay
      }
    }, 600);
  };

  try {
    // Wait for /api/health
    let healthy = false;
    for (let i = 0; i < 40; i++) {
      try {
        const res = await fetch(`${baseUrl}/api/health`);
        if (res.ok) {
          const data = (await res.json()) as { ffmpegAvailable: boolean; chromiumAvailable: boolean };
          assert.equal(data.ffmpegAvailable, true, 'FFmpeg must be detected for E2E video render test');
          assert.equal(data.chromiumAvailable, true, 'Chromium/Chrome must be detected for E2E video render test');
          healthy = true;
          break;
        }
      } catch {
        // wait
      }
      await new Promise((r) => setTimeout(r, 400));
    }
    assert.ok(healthy, `Server failed to boot cleanly:\n${serverOutput}`);

    // Unauthenticated library must return 401
    const unauthLib = await fetch(`${baseUrl}/api/library`);
    assert.equal(unauthLib.status, 401, 'Library endpoint must reject unauthenticated callers');

    // Register host
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Danya', email: 'danya@example.com', password: 'host-password-123' }),
    });
    assert.equal(regRes.status, 201);
    const hostCookie = regRes.headers.get('set-cookie')?.split(';')[0] || '';
    assert.ok(hostCookie.includes('aathma_host_session='), 'Host session cookie must be issued');

    // Create genuine short animated 720p MP4 video with Tamil + English + Emoji + newlines
    const originalMessage = 'அன்புள்ள தமிழ் நண்பா! ✨\nThank you for standing by me.\nNever change! ❤️';
    const sharePassword = 'moon-star-99';

    const genRes = await fetch(`${baseUrl}/api/videos/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: hostCookie },
      body: JSON.stringify({
        sharePassword,
        input: {
          originalMessage,
          recipientName: 'Kavin',
          relationship: 'Best friend',
          relationshipCategory: 'Best friend',
          purpose: 'Thank you',
          purposeCategory: 'Thank you',
          occasion: 'Friendship Day',
          occasionCategory: 'Friendship Day',
          optional: { recipientGender: 'male', appearanceOrCharacter: 'wears glasses' },
          uiLanguage: 'en',
          format: '16:9',
          quality: '720p',
          durationSeconds: 8,
          musicTrack: 'golden_dawn_acoustic',
          musicVolume: 0.75,
          includeSfx: true,
        },
      }),
    });
    assert.equal(genRes.status, 202);
    const { jobId, videoId, shareSlug } = (await genRes.json()) as {
      jobId: string;
      videoId: string;
      shareSlug: string;
    };

    // Poll job to completion
    let finalJob: { status: string; error?: string; versionId?: string } | null = null;
    for (let i = 0; i < 180; i++) {
      const jr = await fetch(`${baseUrl}/api/jobs/${jobId}`, { headers: { Cookie: hostCookie } });
      assert.equal(jr.status, 200);
      finalJob = (await jr.json()) as { status: string; error?: string; versionId?: string };
      if (finalJob.status === 'completed' || finalJob.status === 'failed') break;
      await new Promise((r) => setTimeout(r, 500));
    }
    assert.ok(finalJob, 'Job status missing');
    assert.equal(finalJob.status, 'completed', `Video render failed: ${finalJob.error}`);

    // Verify Library contains the new video with exact unchanged originalMessage & SHA-256
    const libRes = await fetch(`${baseUrl}/api/library`, { headers: { Cookie: hostCookie } });
    assert.equal(libRes.status, 200);
    const libData = (await libRes.json()) as {
      videos: Array<{
        id: string;
        originalMessage: string;
        originalMessageSha256: string;
        activeVersion: {
          id: string;
          fileSizeBytes: number;
          integrity: { segmentsReconstructedMatch: boolean; endingTextExactMatch: boolean };
        };
      }>;
    };
    assert.equal(libData.videos.length, 1);
    const vRec = libData.videos[0];
    assert.equal(vRec.originalMessage, originalMessage);
    assert.equal(vRec.originalMessageSha256, sha256Text(originalMessage));
    assert.equal(vRec.activeVersion.integrity.segmentsReconstructedMatch, true);
    assert.equal(vRec.activeVersion.integrity.endingTextExactMatch, true);
    assert.ok(vRec.activeVersion.fileSizeBytes > 25000, 'Rendered MP4 must be a real non-trivial video file');

    // Verify Selective Music-Only Regeneration
    const regenRes = await fetch(`${baseUrl}/api/videos/${videoId}/regenerate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: hostCookie },
      body: JSON.stringify({
        mode: 'selective',
        settingsPatch: { musicTrack: 'velvet_romance', musicVolume: 0.5 },
      }),
    });
    assert.equal(regenRes.status, 202);
    const regenData = (await regenRes.json()) as { jobId: string };
    let regenJob: { status: string; error?: string } | null = null;
    for (let i = 0; i < 60; i++) {
      const jr = await fetch(`${baseUrl}/api/jobs/${regenData.jobId}`, { headers: { Cookie: hostCookie } });
      regenJob = (await jr.json()) as { status: string; error?: string };
      if (regenJob.status === 'completed' || regenJob.status === 'failed') break;
      await new Promise((r) => setTimeout(r, 300));
    }
    assert.equal(regenJob?.status, 'completed', `Music remux failed: ${regenJob?.error}`);

    // Verify Recipient Password Protection Gate (no host cookie!)
    const lockedMeta = await fetch(`${baseUrl}/api/share/${shareSlug}/meta`);
    const lockedJson = (await lockedMeta.json()) as { authenticated: boolean; recipientName?: string };
    assert.equal(lockedJson.authenticated, false);
    assert.equal(lockedJson.recipientName, undefined, 'Must not expose recipient name before unlock');

    const blockedVid = await fetch(`${baseUrl}/api/share/${shareSlug}/video`);
    assert.equal(blockedVid.status, 401, 'Share video stream must reject unauthenticated requests');

    const wrongUnlock = await fetch(`${baseUrl}/api/share/${shareSlug}/unlock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: 'wrong-password' }),
    });
    assert.equal(wrongUnlock.status, 401);

    const goodUnlock = await fetch(`${baseUrl}/api/share/${shareSlug}/unlock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: sharePassword }),
    });
    assert.equal(goodUnlock.status, 200);
    const shareCookie = goodUnlock.headers.get('set-cookie')?.split(';')[0] || '';
    assert.ok(shareCookie.length > 10);

    // Check unlocked meta + Range streaming + download
    const unlockedMeta = await fetch(`${baseUrl}/api/share/${shareSlug}/meta`, {
      headers: { Cookie: shareCookie },
    });
    const unlockedJson = (await unlockedMeta.json()) as { authenticated: boolean; recipientName: string; welcomeMessage: string };
    assert.equal(unlockedJson.authenticated, true);
    assert.equal(unlockedJson.recipientName, 'Kavin');
    assert.ok(unlockedJson.welcomeMessage.length > 10);

    const rangeVid = await fetch(`${baseUrl}/api/share/${shareSlug}/video`, {
      headers: { Cookie: shareCookie, Range: 'bytes=0-1023' },
    });
    assert.equal(rangeVid.status, 206, 'Recipient video stream must support HTTP 206 Range playback');
    const chunkBuf = Buffer.from(await rangeVid.arrayBuffer());
    assert.equal(chunkBuf.length, 1024);
    assert.equal(chunkBuf.subarray(4, 8).toString('ascii'), 'ftyp', 'Streamed file must be a real MP4 container');

    // Verify Independent Library Removal Rule (Section 15)
    const delLib = await fetch(`${baseUrl}/api/videos/${videoId}/library`, {
      method: 'DELETE',
      headers: { Cookie: hostCookie },
    });
    assert.equal(delLib.status, 200);

    const emptyLibRes = await fetch(`${baseUrl}/api/library`, { headers: { Cookie: hostCookie } });
    const emptyLib = (await emptyLibRes.json()) as { videos: unknown[] };
    assert.equal(emptyLib.videos.length, 0, 'Video must be hidden from host library');

    // Recipient share link MUST STILL WORK after library removal!
    const stillWorks = await fetch(`${baseUrl}/api/share/${shareSlug}/download`, {
      headers: { Cookie: shareCookie },
    });
    assert.equal(stillWorks.status, 200, 'Recipient download must remain active after host removes from library');
    const dlBytes = Buffer.from(await stillWorks.arrayBuffer());
    assert.ok(dlBytes.length > 25000);

    // Verify thumbnail JPEG bytes & audio preview endpoint
    const thumbRes = await fetch(`${baseUrl}/api/videos/${videoId}/versions/${vRec.activeVersion.id}/thumbnail`, {
      headers: { Cookie: hostCookie },
    });
    assert.equal(thumbRes.status, 200);
    const thumbBuf = Buffer.from(await thumbRes.arrayBuffer());
    assert.equal(thumbBuf[0], 0xff);
    assert.equal(thumbBuf[1], 0xd8);

    const audRes = await fetch(`${baseUrl}/api/audio-preview?track=velvet_romance&volume=0.8`);
    assert.equal(audRes.status, 200);
    const audBuf = Buffer.from(await audRes.arrayBuffer());
    assert.equal(audBuf.subarray(0, 4).toString('ascii'), 'RIFF');

    // Verify password reset invalidates old recipient cookie!
    const newSharePass = 'starlight-2026';
    const pwPatch = await fetch(`${baseUrl}/api/videos/${videoId}/share-password`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: hostCookie },
      body: JSON.stringify({ newPassword: newSharePass }),
    });
    assert.equal(pwPatch.status, 200);

    const oldCookieBlocked = await fetch(`${baseUrl}/api/share/${shareSlug}/video`, {
      headers: { Cookie: shareCookie },
    });
    assert.equal(oldCookieBlocked.status, 401, 'Old recipient session must be invalidated after password reset');

    // Verify full Recipient UI experience in real Chromium browser (/v/:slug)
    const chromiumPath = detectChromiumExecutable();
    assert.ok(chromiumPath);
    const browser = await puppeteer.launch({
      executablePath: chromiumPath,
      headless: true,
      args: ['--no-sandbox', '--disable-dev-shm-usage'],
    });
    try {
      const page = await browser.newPage();
      await page.goto(`${baseUrl}/v/${shareSlug}`, { waitUntil: 'networkidle0' });
      await page.waitForSelector('input[type="password"]');

      // Wrong password attempt in UI
      await page.type('input[type="password"]', 'bad-pw');
      await page.click('button[type="submit"]');
      await page.waitForFunction(() => document.body.innerText.includes('Incorrect password'));

      // Correct password unlocks Personalized Welcome Page
      await page.evaluate(() => {
        const inp = document.querySelector('input[type="password"]') as HTMLInputElement;
        inp.value = '';
      });
      await page.click('input[type="password"]', { clickCount: 3 });
      await page.type('input[type="password"]', newSharePass);
      await page.click('button[type="submit"]');
      await page.waitForFunction(() => document.body.innerText.includes('Open Your Surprise'));
      const welcomeText = await page.evaluate(() => document.body.innerText);
      assert.ok(welcomeText.includes('Kavin'), 'Welcome page must greet recipient by name');
      assert.ok(welcomeText.includes('Friendship Day'), 'Welcome page must display occasion');

      // Click Open Your Surprise -> Video Player loads real MP4
      await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        btns.find((b) => b.textContent?.includes('Open Your Surprise'))?.click();
      });
      await page.waitForSelector('video');
      await page.waitForFunction(() => {
        const v = document.querySelector('video');
        return Boolean(v && v.readyState >= 1 && v.duration > 5);
      });

      // Verify Browser WebCodecs creation pipeline end-to-end (used on 512MB Render Free!)
      const studioPage = await browser.newPage();
      await studioPage.goto(`${baseUrl}/`, { waitUntil: 'networkidle0' });
      await studioPage.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        btns.find((b) => b.textContent?.includes('Sign In'))?.click();
      });
      await studioPage.waitForSelector('input[type="email"]');
      await studioPage.type('input[placeholder="Danya"]', 'WebCodecsTester');
      await studioPage.type('input[type="email"]', 'webcodecs@example.com');
      await studioPage.type('input[placeholder="••••••••"]', 'test-host-pass');
      await studioPage.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button[type="submit"]'));
        (btns[btns.length - 1] as HTMLButtonElement)?.click();
      });
      await studioPage.waitForFunction(() => document.body.innerText.includes('WebCodecsTester'));

      await studioPage.type('textarea', 'Happy Birthday Ananya! 🎂\nஉன் கனவுகள் அனைத்தும் நனவாகட்டும் ❤️');
      await studioPage.type('input[placeholder*="Ananya"]', 'Ananya');
      await studioPage.type('input[placeholder*="moon-bloom"]', 'ananya-gift-99');
      await studioPage.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button[type="submit"]'));
        (btns[0] as HTMLButtonElement)?.click();
      });

      await studioPage.waitForFunction(
        () => document.body.innerText.includes('100% Original Message Verified'),
        { timeout: 60000 }
      );
      await studioPage.waitForFunction(() => {
        const v = document.querySelector('video');
        return Boolean(v && v.readyState >= 1 && v.duration > 8);
      });
      await studioPage.close();
    } finally {
      await browser.close().catch(() => undefined);
    }

    console.log('   ✓ Passed E2E render, MP4/JPEG checks, audio preview, password reset, Range stream, independent library removal & full recipient browser flow!');
  } finally {
    cleanup();
  }
}

async function main() {
  await testOriginalMessagePreservation();
  await testContextualEmotionAnalysis();
  await testAudioSynthesis();
  await testFullEndToEndServerWorkflow();
  console.log('\nALL TESTS PASSED SUCCESSFULLY.');
}

main().catch((err) => {
  console.error('\nTEST SUITE FAILED:', err);
  process.exit(1);
});
