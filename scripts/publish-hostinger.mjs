import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import './verify-build.mjs';

// A temporary index preserves the source checkout and index.
const git = (args, options = {}) => execFileSync('git', args, {
  encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], ...options,
}).trim();
const source = git(['rev-parse', 'HEAD']);
const remote = git(['ls-remote', 'origin', 'refs/heads/hostinger']);
let parent;
if (remote) {
  git(['fetch', 'origin', 'refs/heads/hostinger']);
  parent = git(['rev-parse', 'FETCH_HEAD']);
}
const temporary = mkdtempSync(path.join(tmpdir(), 'hostinger-index-'));
try {
  const dist = path.resolve('dist');
  const env = {
    ...process.env,
    GIT_DIR: git(['rev-parse', '--absolute-git-dir']),
    GIT_INDEX_FILE: path.join(temporary, 'index'),
    GIT_WORK_TREE: dist,
    GIT_AUTHOR_NAME: 'github-actions[bot]',
    GIT_AUTHOR_EMAIL: '41898282+github-actions[bot]@users.noreply.github.com',
    GIT_COMMITTER_NAME: 'github-actions[bot]',
    GIT_COMMITTER_EMAIL: '41898282+github-actions[bot]@users.noreply.github.com',
  };
  const options = { env, cwd: dist };
  git(['read-tree', '--empty'], options);
  git(['-c', 'core.autocrlf=false', 'add', '--all', '--force', '--', '.'], options);
  const tree = git(['write-tree'], options);
  const latest = git(['ls-remote', '--exit-code', 'origin', 'refs/heads/master']).split(/\s+/)[0];
  if (source !== latest) {
    console.log('A newer master commit exists; skipping this older release.');
  } else if (parent && tree === git(['rev-parse', parent + '^{tree}'])) {
    console.log('Hostinger already has this build.');
  } else {
    const commit = git(['commit-tree', tree, ...(parent ? ['-p', parent] : []),
      '-m', 'Deploy portfolio from ' + source], options);
    git(['push', 'origin', commit + ':refs/heads/hostinger']);
    console.log('Published verified build to hostinger: ' + commit);
  }
} finally {
  rmSync(temporary, { recursive: true, force: true });
}
