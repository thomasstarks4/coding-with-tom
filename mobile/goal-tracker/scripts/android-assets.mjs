import { copyFile, mkdir, readdir, rm, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const standalone = fileURLToPath(new URL('../web/', import.meta.url));
const site = fileURLToPath(new URL('../../../public/goal-tracker/', import.meta.url));
const source = existsSync(join(standalone, 'index.html')) ? standalone : site;
const output = fileURLToPath(new URL('../dist/mobile/', import.meta.url));
const allowed = new Set([
  '.html', '.js', '.mjs', '.css', '.svg', '.png', '.jpg', '.jpeg',
  '.webp', '.ico', '.woff', '.woff2', '.webmanifest'
]);

async function copyWebFiles(from, to) {
  await mkdir(to, { recursive: true });
  for (const file of await readdir(from, { withFileTypes: true })) {
    if (file.name.startsWith('.')) continue;
    const inputFile = join(from, file.name);
    const outputFile = join(to, file.name);
    if (file.isDirectory()) {
      await copyWebFiles(inputFile, outputFile);
    } else if (file.isFile() && allowed.has(extname(file.name).toLowerCase())) {
      if (file.name === 'view.html' && from === site) {
        await copyFile(inputFile, join(to, 'index.html'));
      } else {
        await copyFile(inputFile, outputFile);
      }
    }
  }
}

await stat(join(source, source === site ? 'view.html' : 'index.html'));
await rm(output, { recursive: true, force: true });
await copyWebFiles(source, output);
