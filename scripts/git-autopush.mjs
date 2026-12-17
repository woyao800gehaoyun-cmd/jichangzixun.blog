import { execFileSync } from 'node:child_process';

const msg = process.argv.slice(2).join(' ').trim() || `chore: update jichangzixun.blog (${new Date().toISOString().slice(0, 16)})`;

const env = {
  ...process.env,
  GIT_TERMINAL_PROMPT: '0',
  GCM_INTERACTIVE: 'never',
};

function runGit(args, timeout = 35000) {
  return execFileSync('git', args, {
    env,
    encoding: 'utf8',
    timeout,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

try {
  runGit(['add', '-A']);
  const status = runGit(['status', '--porcelain']).trim();
  if (!status) {
    console.log('No local changes to commit. Ensuring remote is up to date...');
  } else {
    runGit(['commit', '-m', msg]);
    console.log(`Committed: ${msg}`);
  }
  const out = runGit(['push', 'origin', 'main'], 45000);
  if (out.trim()) console.log(out.trim());
  console.log('Push to origin/main succeeded (non-interactive, anti-hang).');
} catch (err) {
  console.error('Auto-push failed:', err.stderr || err.message);
  process.exit(1);
}
