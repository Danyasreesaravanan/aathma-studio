import fs from 'fs';
import path from 'path';
import type { Page } from 'puppeteer-core';

const HUMAN_STAGE_ORIGIN = 'https://vidan.local';
export const HUMAN_STAGE_URL = `${HUMAN_STAGE_ORIGIN}/render-stage`;

const MIME_MAP: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gz': 'application/octet-stream',
  '.bin': 'application/octet-stream',
  '.txt': 'text/plain; charset=utf-8',
};

/**
 * Resolves the bundled CC0 MakeHuman humanoid asset directory on disk.
 */
export function resolveHumanAssetsRoot(): string {
  const cwdPath = path.resolve(process.cwd(), 'public', 'human-assets');
  if (fs.existsSync(cwdPath)) return cwdPath;
  const moduleDir = path.dirname(
    new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
  );
  return path.resolve(moduleDir, '../../public/human-assets');
}

/**
 * Loads the compiled HTML stage onto a synthetic HTTPS origin (`https://vidan.local/render-stage`)
 * so `/human-assets/*` fetches inside headless Chromium resolve synchronously from disk with zero
 * network overhead or CORS/about:blank origin restrictions.
 */
export async function serveHumanStagePage(
  page: Page,
  html: string,
  customBg?: { bytes: Buffer; mimeType: string } | null
): Promise<void> {
  const rootDir = resolveHumanAssetsRoot();
  const safeRoot = path.resolve(rootDir);
  const safePrefix = safeRoot + path.sep;

  await page.setRequestInterception(true);
  page.on('request', (req) => {
    const url = req.url();
    if (url === HUMAN_STAGE_URL) {
      void req.respond({
        status: 200,
        contentType: 'text/html; charset=utf-8',
        body: html,
      });
      return;
    }

    if (customBg && url.startsWith(`${HUMAN_STAGE_ORIGIN}/api/media/asset`)) {
      void req.respond({
        status: 200,
        contentType: customBg.mimeType,
        body: customBg.bytes,
      });
      return;
    }

    if (url.startsWith(`${HUMAN_STAGE_ORIGIN}/human-assets/`)) {
      const rel = url
        .slice(`${HUMAN_STAGE_ORIGIN}/human-assets/`.length)
        .split('?')[0]
        .replace(/\\/g, '/');
      const resolved = path.resolve(safeRoot, rel);
      if (
        (resolved === safeRoot || resolved.startsWith(safePrefix)) &&
        fs.existsSync(resolved) &&
        fs.statSync(resolved).isFile()
      ) {
        const ext = path.extname(resolved).toLowerCase();
        const body = fs.readFileSync(resolved);
        void req.respond({
          status: 200,
          contentType: MIME_MAP[ext] ?? 'application/octet-stream',
          body,
        });
        return;
      }
      void req.respond({
        status: 404,
        contentType: 'text/plain; charset=utf-8',
        body: `Not found: ${rel}`,
      });
      return;
    }

    void req.continue();
  });

  await page.goto(HUMAN_STAGE_URL, { waitUntil: 'domcontentloaded' });
}
