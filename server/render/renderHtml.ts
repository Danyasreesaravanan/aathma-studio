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
    globalName: 'VidanSceneEngine',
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
  <link href="https://fonts.googleapis.com/css2?family=Caveat:wght@600;700&family=Cinzel:wght@600;700&family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Noto+Color+Emoji&family=Noto+Sans+Tamil:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,600;0,700;1,500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
</head>
<body>
  <canvas id="stage" width="${params.width}" height="${params.height}"></canvas>
  <script>
    ${bundleCode}
    const __SCENE = ${params.scenePayloadJson};
    const __CANVAS = document.getElementById('stage');
    const __CTX = __CANVAS.getContext('2d', { alpha: false });

    window.__prepareSceneAssets = async function() {
      const tasks = [];
      if (window.VidanSceneEngine && typeof window.VidanSceneEngine.preloadHumanScene3D === 'function') {
        tasks.push(
          window.VidanSceneEngine.preloadHumanScene3D({
            input: __SCENE.input,
            analysis: __SCENE.analysis,
            settings: __SCENE.settings,
            width: ${params.width},
            height: ${params.height},
            assetBaseUrl: '/human-assets/'
          }).catch(function(e) { console.warn('preloadHumanScene3D warning:', e); })
        );
      }
      if (
        window.VidanSceneEngine &&
        typeof window.VidanSceneEngine.preloadCustomBackground === 'function' &&
        __SCENE.settings &&
        __SCENE.settings.backgroundConfig &&
        __SCENE.settings.backgroundConfig.mode === 'custom_image' &&
        __SCENE.settings.backgroundConfig.assetKey
      ) {
        tasks.push(
          window.VidanSceneEngine.preloadCustomBackground(__SCENE.settings.backgroundConfig.assetKey).then(function(ok) {
            if (!ok) {
              throw new Error('Failed to decode custom uploaded background image in render stage.');
            }
            return ok;
          })
        );
      }
      const results = await Promise.allSettled(tasks);
      for (const r of results) {
        if (r.status === 'rejected') throw r.reason;
      }
      return true;
    };

    window.__waitForFonts = async function() {
      var assetErr = null;
      var probe = null;
      try {
        var sample = String((__SCENE && __SCENE.input && __SCENE.input.originalMessage) || '') +
          ' ' + String((__SCENE && __SCENE.input && __SCENE.input.recipientName) || '') +
          ' ' + String((__SCENE && __SCENE.analysis && __SCENE.analysis.closingLineEn) || '') +
          ' ' + String((__SCENE && __SCENE.analysis && __SCENE.analysis.closingLineTa) || '') +
          ' ✨💌🥹🫶❤️💍🌹🫂🎂🥳';
        probe = document.createElement('div');
        probe.style.cssText = 'position:fixed;left:-9999px;top:-9999px;opacity:0;pointer-events:none;font-size:48px;font-family:"Cormorant Garamond","Playfair Display","Cinzel","Caveat","Plus Jakarta Sans","Noto Sans Tamil","Noto Color Emoji",sans-serif;';
        probe.textContent = sample;
        document.body.appendChild(probe);

        var assetPromise = window.__prepareSceneAssets().catch(function(e) { assetErr = e; });
        await Promise.allSettled([
          assetPromise,
          Promise.race([
            (async function() {
              await Promise.allSettled([
                document.fonts.ready,
                document.fonts.load('600 48px "Cormorant Garamond"', sample),
                document.fonts.load('600 48px "Playfair Display"', sample),
                document.fonts.load('700 48px "Cinzel"', sample),
                document.fonts.load('700 48px "Caveat"', sample),
                document.fonts.load('500 32px "Plus Jakarta Sans"', sample),
                document.fonts.load('600 36px "Noto Sans Tamil"', sample),
                document.fonts.load('400 48px "Noto Color Emoji"', sample),
              ]);
              var pending = Array.from(document.fonts).filter(function(f) { return f.status === 'loading'; });
              if (pending.length > 0) {
                await Promise.allSettled(pending.map(function(f) { return f.loaded; }));
              }
            })(),
            new Promise(function(resolve) { setTimeout(resolve, 2600); })
          ])
        ]);
        if (probe && probe.parentNode) probe.parentNode.removeChild(probe);
      } catch (e) {
        if (probe && probe.parentNode) probe.parentNode.removeChild(probe);
      }
      if (assetErr) throw assetErr;
      return true;
    };

    window.__renderFrameAt = function(tSec) {
      const report = window.VidanSceneEngine.renderSceneFrame(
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
      window.VidanSceneEngine.renderSceneFrame(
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
