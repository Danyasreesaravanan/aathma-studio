import path from 'node:path';
import { buildSync } from 'esbuild';

let cachedSceneBundle: string | null = null;

export function getCompiledSceneBundle(): string {
  if (cachedSceneBundle) return cachedSceneBundle;
  const entry = path.resolve(process.cwd(), 'shared', 'sceneRenderer.ts');
  const result = buildSync({
    entryPoints: [entry],
    bundle: true,
    format: 'iife',
    globalName: 'AathmaSceneEngine',
    platform: 'browser',
    target: 'es2020',
    write: false,
    minify: true,
  });
  cachedSceneBundle = result.outputFiles[0].text;
  return cachedSceneBundle;
}

export function buildHeadlessRenderHtml(params: {
  width: number;
  height: number;
  scenePayloadJson: string;
}): string {
  const bundleCode = getCompiledSceneBundle();
  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { width: ${params.width}px; height: ${params.height}px; overflow: hidden; background: #05030a; }
    canvas { display: block; width: ${params.width}px; height: ${params.height}px; }
  </style>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Noto+Color+Emoji&family=Noto+Sans+Tamil:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
</head>
<body>
  <canvas id="stage" width="${params.width}" height="${params.height}"></canvas>
  <script>
    ${bundleCode}
    const __SCENE = ${params.scenePayloadJson};
    const __CANVAS = document.getElementById('stage');
    const __CTX = __CANVAS.getContext('2d', { alpha: false });

    window.__waitForFonts = async function() {
      try {
        var sample = String((__SCENE && __SCENE.input && __SCENE.input.originalMessage) || '') +
          ' ' + String((__SCENE && __SCENE.input && __SCENE.input.recipientName) || '') +
          ' ' + String((__SCENE && __SCENE.analysis && __SCENE.analysis.closingLineEn) || '') +
          ' ' + String((__SCENE && __SCENE.analysis && __SCENE.analysis.closingLineTa) || '') +
          ' ✨💌🥹🫶❤️💍🌹';
        await Promise.race([
          Promise.allSettled([
            document.fonts.ready,
            document.fonts.load('600 48px "Cormorant Garamond"', sample),
            document.fonts.load('500 32px "Plus Jakarta Sans"', sample),
            document.fonts.load('500 32px "Noto Sans Tamil"', sample),
            document.fonts.load('400 48px "Noto Color Emoji"', sample),
          ]),
          new Promise(function(resolve) { setTimeout(resolve, 2800); })
        ]);
      } catch (e) {}
      return true;
    };

    window.__renderFrameAt = function(tSec) {
      const report = window.AathmaSceneEngine.renderSceneFrame(
        __CTX,
        ${params.width},
        ${params.height},
        tSec,
        __SCENE
      );
      return {
        dataUrl: __CANVAS.toDataURL('image/png'),
        report: report
      };
    };

    window.__renderThumbAt = function(tSec) {
      window.AathmaSceneEngine.renderSceneFrame(
        __CTX,
        ${params.width},
        ${params.height},
        tSec,
        __SCENE
      );
      return __CANVAS.toDataURL('image/jpeg', 0.9);
    };
  </script>
</body>
</html>`;
}
