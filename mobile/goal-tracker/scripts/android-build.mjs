import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const project = fileURLToPath(new URL('../android/', import.meta.url));
const windows = process.platform === 'win32';
const task = process.argv[2] === 'release' ? ':app:assembleRelease' : ':app:assembleDebug';
const result = spawnSync(windows ? 'cmd.exe' : './gradlew',
  windows ? ['/d', '/c', 'gradlew.bat', task] : [task],
  { cwd: project, stdio: 'inherit' }
);
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
