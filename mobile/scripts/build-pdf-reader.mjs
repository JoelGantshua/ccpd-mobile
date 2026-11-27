
import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

await mkdir('assets/pdfjs', { recursive: true });

await build({
  entryPoints: ['node_modules/pdfjs-dist/build/pdf.mjs'],
  outfile: 'assets/pdfjs/pdf.bundle.js',
  bundle: true,
  platform: 'browser',
  format: 'iife',
  globalName: 'CCPD_PDFJS',
  target: 'es2022',
  minify: true,
});

await build({
  entryPoints: ['node_modules/pdfjs-dist/build/pdf.worker.mjs'],
  outfile: 'assets/pdfjs/pdf.worker.bundle.js',
  bundle: true,
  platform: 'browser',
  format: 'esm',
  target: 'es2022',
  minify: true,
});

const pdfjs = await readFile(
  'assets/pdfjs/pdf.bundle.js',
  'utf8',
);

const worker = await readFile(
  'assets/pdfjs/pdf.worker.bundle.js',
  'utf8',
);

const html = `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
body {
  margin: 0;
  background: #eef1f5;
  font-family: Arial, sans-serif;
}
#status {
  padding: 20px;
  text-align: center;
  color: #102b48;
}
#pages {
  padding: 12px;
}
canvas {
  display: block;
  max-width: 100%;
  height: auto;
  margin: 0 auto 12px;
  background: white;
}
</style>
</head>
<body>
<div id="status">Préparation du lecteur PDF...</div>
<div id="pages"></div>

<script>
${pdfjs}
</script>

<script>
window.CCPD_PDF_WORKER = ${JSON.stringify(worker)};
</script>

<script>
(function () {
  const status = document.getElementById('status');
  const pages = document.getElementById('pages');

  function notify(type, message) {
    if (window.ReactNativeWebView) {
      window.ReactNativeWebView.postMessage(
        JSON.stringify({ type, message })
      );
    }
  }

  function showError(message) {
    status.textContent = message;
    notify('ERROR', message);
  }

  async function renderPdf(base64) {
    try {
      status.textContent = 'Ouverture du document...';
      pages.innerHTML = '';

      const binary = atob(base64);
      const bytes = new Uint8Array(binary.length);

      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }

      const pdfjs = window.CCPD_PDFJS;

      if (!pdfjs || !pdfjs.getDocument) {
        throw new Error('Moteur PDF.js indisponible.');
      }

      // Le worker sera exécuté dans le contexte principal
      // pour ce premier lecteur Android.
     const workerBlob = new Blob(
  [window.CCPD_PDF_WORKER],
  { type: 'text/javascript' }
);

const workerUrl = URL.createObjectURL(workerBlob);

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

      const pdf = await pdfjs.getDocument({
        data: bytes,
      }).promise;

      status.textContent =
        'Document : ' + pdf.numPages + ' page(s)';

      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
        const page = await pdf.getPage(pageNumber);

        const viewport = page.getViewport({ scale: 1.25 });

        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');

        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);

        pages.appendChild(canvas);

        await page.render({
          canvasContext: context,
          viewport: viewport,
        }).promise;
      }

      status.textContent = '';
      notify('READY', 'PDF affiché.');
    } catch (error) {
      showError(
        error && error.message
          ? error.message
          : 'Impossible de lire le PDF.'
      );
    }
  }

  window.CCPD_renderPdf = renderPdf;

  notify('ENGINE_READY', 'Lecteur Android prêt.');
})();
</script>

</body>
</html>`;

await writeFile(
  'assets/pdfjs/android-reader.html',
  html,
  'utf8',
);
await mkdir('src/lib/pdf-reader', { recursive: true });

await writeFile(
  'src/lib/pdf-reader/generated-html.ts',
  `export const ANDROID_PDF_HTML = ${JSON.stringify(html)};\n`,
  'utf8',
);
console.log('Lecteur Android préparé.');
