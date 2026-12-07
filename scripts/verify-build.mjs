import { readdir, access, readFile } from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
for (const name of [
  'index.html', '.htaccess', 'robots.txt', 'sitemap.xml',
  'famtalk/api/auth.php', 'famtalk/api/push.php', 'famtalk/api/.htaccess',
  'goal-tracker/index.php', 'goal-tracker/download.php', 'goal-tracker/view.html',
  'goal-tracker/app.js', 'goal-tracker/model.js', 'goal-tracker/transfer.js', 'goal-tracker/styles.css',
]) {
  await access(path.join('dist', name));
}
const sourceEntries = new Set([
  'src', 'public', 'scripts', 'mobile', 'docs', 'deploy', 'dist', 'store',
  'package.json', 'package-lock.json', 'vite.config.js', 'tsconfig.json',
]);
async function walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const relative = path.relative('dist', path.join(dir, entry.name));
    assert(entry.isDirectory() || entry.isFile(), 'Unexpected link or special file in build: ' + relative);
    assert(!/^config\.local\.php(?:$|\.)|^\.env(?:$|\.)/i.test(entry.name), 'Private config in build: ' + entry.name);
    assert(!/^(?:\.git|\.github|\.hostinger|node_modules)$/i.test(entry.name), 'Repository or dependency files in build: ' + relative);
    const releaseApk = relative === path.join('goal-tracker', 'goal-tracker.apk');
    assert(releaseApk || !/\.(?:apk|aab|keystore|jks|map|jsx|tsx)$/i.test(entry.name), 'Development or mobile file in build: ' + relative);
    assert(dir !== 'dist' || !sourceEntries.has(entry.name.toLowerCase()), 'Source or runtime files in build: ' + relative);
    if (entry.isDirectory()) await walk(path.join(dir, entry.name));
    if (entry.isFile() && entry.name.endsWith('.css')) {
      const cssPath = path.join(dir, entry.name);
      const css = await readFile(cssPath, 'utf8');
      for (const [, raw] of css.matchAll(/url\(([^)]+)\)/g)) {
        const url = raw.trim().replace(/^['"]|['"]$/g, '');
        if (/^(data:|https?:|#|\/\/)/.test(url)) continue;
        const file = decodeURIComponent(url.split(/[?#]/)[0]);
        await access(file.startsWith('/') ? path.join('dist', file) : path.resolve(dir, file));
      }
    }
  }
}
await walk('dist');
const html = await readFile('dist/index.html', 'utf8');
assert(!html.includes('/src/'), 'Unbuilt source entrypoint');
assert(/<script\b[^>]*\bsrc="\/assets\/[^" ]+\.js"/.test(html), 'Compiled portfolio entrypoint missing');
for (const [, asset] of html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)) await access(path.join('dist', asset));
console.log('Verified compiled portfolio, Apache routes, API files, and Goal Tracker web files.');
