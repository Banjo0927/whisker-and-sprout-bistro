import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');

const outPath =
  process.argv[2] || path.join(ROOT, 'dist', 'whisker_and_sprout_preview.html');

function stripModuleSyntax(code) {
  return code
    .replace(/^import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/^export\s+(?=(const|let|var|function|class)\s)/gm, '');
}

async function build() {
  const [html, css, dataJs, engineJs, audioJs, spritesJs, rendererJs, mainJs] = await Promise.all([
    fs.readFile(path.join(PUBLIC_DIR, 'index.html'), 'utf8'),
    fs.readFile(path.join(PUBLIC_DIR, 'styles.css'), 'utf8'),
    fs.readFile(path.join(PUBLIC_DIR, 'js/data.js'), 'utf8'),
    fs.readFile(path.join(PUBLIC_DIR, 'js/engine.js'), 'utf8'),
    fs.readFile(path.join(PUBLIC_DIR, 'js/audio.js'), 'utf8'),
    fs.readFile(path.join(PUBLIC_DIR, 'js/sprites.js'), 'utf8'),
    fs.readFile(path.join(PUBLIC_DIR, 'js/renderer.js'), 'utf8'),
    fs.readFile(path.join(PUBLIC_DIR, 'js/main.js'), 'utf8'),
  ]);

  const combinedJs = [dataJs, engineJs, audioJs, spritesJs, rendererJs, mainJs]
    .map(stripModuleSyntax)
    .join('\n\n// --- next module ---\n\n');

  let singleFile = html
    .replace(/<link rel="manifest"[^>]*>\s*/i, '')
    .replace(/<link rel="stylesheet" href="\/styles\.css(?:\?[^"]*)?"\s*\/?>/i, `<style>\n${css}\n</style>`)
    .replace(
      /<script type="module" src="\/js\/main\.js(?:\?[^"]*)?"><\/script>/i,
      `<script>\n(() => {\n${combinedJs}\n})();\n</script>`
    );

  await fs.mkdir(path.dirname(outPath), { recursive: true });
  await fs.writeFile(outPath, singleFile, 'utf8');
  console.log(`Built self-contained playable preview: ${outPath} (${singleFile.length} bytes)`);
}

build().catch((err) => {
  console.error(err);
  process.exit(1);
});
