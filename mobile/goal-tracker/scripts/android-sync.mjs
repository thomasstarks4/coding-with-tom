import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { copyFile, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const project = fileURLToPath(new URL('../', import.meta.url));
const android = join(project, 'android');
const native = join(android, 'app/src/main');
const action = existsSync(join(android, 'gradlew')) ? 'sync' : 'add';
const cli = join(project, 'node_modules/@capacitor/cli/bin/capacitor');
const result = spawnSync(process.execPath, [cli, action, 'android'],
  { cwd: project, stdio: 'inherit' }
);
if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status ?? 1);

const assets = join(project, 'android-assets');
await copyFile(join(assets, 'tracker_icon.xml'), join(native, 'res/drawable/tracker_icon.xml'));
await copyFile(join(assets, 'tracker_themes.xml'), join(native, 'res/values/tracker_themes.xml'));
const manifestPath = join(native, 'AndroidManifest.xml');
const manifest = (await readFile(manifestPath, 'utf8'))
  .replaceAll('@mipmap/ic_launcher_round', '@drawable/tracker_icon')
  .replaceAll('@mipmap/ic_launcher', '@drawable/tracker_icon')
  .replaceAll('@style/AppTheme.NoActionBarLaunch', '@style/TrackerLaunch');
await writeFile(manifestPath, manifest);

const config = JSON.parse(await readFile(join(project, 'package.json'), 'utf8'));
const versionMatch = /^(\d+)\.(\d{1,2})\.(\d{1,2})$/.exec(config.version);
if (!versionMatch) throw new Error('Use a major.minor.patch version with minor and patch below 100.');
const [, major, minor, patch] = versionMatch.map(Number);
const code = major * 10000 + minor * 100 + patch;
if (code < 1 || code > 2100000000) throw new Error('Android version code is outside the supported range.');
const gradlePath = join(android, 'app/build.gradle');
const gradle = (await readFile(gradlePath, 'utf8'))
  .replace(/versionCode \d+/, 'versionCode ' + code)
  .replace(/versionName "[^"]+"/, 'versionName "' + config.version + '"');
await writeFile(gradlePath, gradle);
