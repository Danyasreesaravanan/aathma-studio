import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
import { detectChromiumExecutable } from '../server/config';

async function main() {
  const chromiumPath = detectChromiumExecutable();
  assert.ok(chromiumPath, 'Chrome/Edge must be available for browser UI verification');

  const testDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aathma-ui-smoke-'));
  const port = 3492;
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

  const browser = await puppeteer.launch({
    executablePath: chromiumPath,
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });

  try {
    let up = false;
    for (let i = 0; i < 40; i++) {
      try {
        const res = await fetch(`${baseUrl}/api/health`);
        if (res.ok) {
          up = true;
          break;
        }
      } catch {
        // wait
      }
      await new Promise((r) => setTimeout(r, 400));
    }
    assert.ok(up, 'Production server failed to start');

    const page = await browser.newPage();
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    await page.setViewport({ width: 1280, height: 800 });
    await page.goto(baseUrl, { waitUntil: 'networkidle0' });

    const bodyTextEn = await page.evaluate(() => document.body.innerText);
    assert.ok(bodyTextEn.includes('Vidan Studio'), 'Expected brand title');
    assert.ok(bodyTextEn.includes('Turn your exact words into living emotional cinema.'), 'Expected EN hero');

    // Verify Relationship, Purpose & Occasion dropdown options contain single choices (no "A / B" slashes) in EN
    const coreOptionLabelsEn = await page.evaluate(() => {
      const selects = Array.from(document.querySelectorAll('select')).slice(0, 3);
      return selects.flatMap((s) => Array.from(s.options).map((o) => o.text.trim()));
    });
    assert.ok(coreOptionLabelsEn.includes('Husband') && coreOptionLabelsEn.includes('Wife'), 'Expected split Husband and Wife options');
    assert.ok(coreOptionLabelsEn.includes('Mother’s Day') && coreOptionLabelsEn.includes('Father’s Day'), 'Expected split Mother’s Day and Father’s Day');
    for (const lbl of coreOptionLabelsEn) {
      assert.equal(lbl.includes('/'), false, `EN dropdown option must not contain either/or slash: "${lbl}"`);
    }

    // Switch to Tamil UI and verify clean translation + zero slash options
    await page.click('button:has-text("தமிழ்")').catch(async () => {
      await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const taBtn = btns.find((b) => b.textContent?.trim() === 'தமிழ்');
        taBtn?.click();
      });
    });

    const bodyTextTa = await page.evaluate(() => document.body.innerText);
    assert.ok(bodyTextTa.includes('விதன் ஸ்டுடியோ'), 'Expected Tamil brand title after toggle');
    const coreOptionLabelsTa = await page.evaluate(() => {
      const selects = Array.from(document.querySelectorAll('select')).slice(0, 3);
      return selects.flatMap((s) => Array.from(s.options).map((o) => o.text.trim()));
    });
    for (const lbl of coreOptionLabelsTa) {
      assert.equal(lbl.includes('/'), false, `Tamil dropdown option must not contain either/or slash: "${lbl}"`);
    }

    // Verify Mobile Viewport layout has zero horizontal overflow
    await page.setViewport({ width: 390, height: 844 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
    assert.equal(overflow, false, 'Mobile viewport should not overflow horizontally');

    // Verify 7-Step Creation Wizard navigation & zero mobile overflow across Steps 1 -> 5
    await page.type('textarea', 'Smoke test love note for wizard step verification ❤️');
    await page.type('input[placeholder*="Ananya"], input[placeholder*="அனன்யா"]', 'Priya');
    for (const stepPrefix of ['2.', '3.', '4.', '5.']) {
      await page.evaluate((prefix) => {
        const btns = Array.from(document.querySelectorAll('button'));
        btns.find((b) => b.textContent?.trim().startsWith(prefix))?.click();
      }, stepPrefix);
      await new Promise((r) => setTimeout(r, 150));
      const stepOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 2
      );
      assert.equal(stepOverflow, false, `Wizard step ${stepPrefix} must not overflow at 390px`);
    }

    // Verify the ₹0 Architecture & Hosting navbar button has been removed cleanly
    const hasArchitectureBtn = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('header button'));
      return btns.some(
        (b) =>
          b.textContent?.includes('Architecture & Hosting') ||
          b.textContent?.includes('₹0 Info') ||
          b.textContent?.includes('கட்டமைப்பு')
      );
    });
    assert.equal(hasArchitectureBtn, false, 'Removed Architecture & Hosting button should not appear in header');

    // Verify manifest.webmanifest is served cleanly
    const manifestRes = await fetch(`${baseUrl}/manifest.webmanifest`);
    assert.equal(manifestRes.status, 200);
    const manifestJson = (await manifestRes.json()) as { name?: string };
    assert.ok(manifestJson.name?.includes('Vidan Studio'));

    assert.equal(errors.length, 0, `Browser console/page errors encountered: ${errors.join('; ')}`);
    console.log('✓ Browser UI smoke test passed (EN/TA switch, mobile responsiveness, transparency modal, PWA manifest, 0 console errors)');
  } finally {
    await browser.close().catch(() => undefined);
    serverProc.kill('SIGTERM');
    setTimeout(() => {
      try {
        fs.rmSync(testDataDir, { recursive: true, force: true });
      } catch {
        // ignore
      }
    }, 500);
  }
}

main().catch((err) => {
  console.error('BROWSER SMOKE FAILED:', err);
  process.exit(1);
});
