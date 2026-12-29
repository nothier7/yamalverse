import { execFile } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { importMatch, parseMatch } from './match-archive.mjs';

try {
  const flags = process.argv.slice(2);
  if (flags.length && (flags.length !== 1 || flags[0] !== '--write')) {
    throw Error('Use no arguments for a dry run, or --write to save');
  }
  const input = JSON.parse(readFileSync(0, 'utf8'));
  const { match, sourceUrl } = parseMatch(input);
  const result = await importMatch(match, input.integrityReview, flags.length === 1);
  if (result.status === 'inserted') {
    // The database insert has already succeeded. A dispatch failure must not turn it into a failed import.
    const cliKeys = new Set(['PATH', 'HOME', 'XDG_CONFIG_HOME', 'GH_CONFIG_DIR', 'GH_TOKEN', 'GITHUB_TOKEN']);
    const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => cliKeys.has(key)));
    execFile('gh', ['workflow', 'run', 'refresh-post-match.yml', '--repo', 'nothier7/yamalverse', '--ref', 'main'],
      { timeout: 12000, env: { ...env, GH_PROMPT_DISABLED: '1' } }, error => {
        if (error) process.stderr.write('Immediate report refresh unavailable; scheduled reconciliation will retry.\n');
      });
  }
  process.stdout.write(`${JSON.stringify({ ...result, sourceUrl }, null, 2)}\n`);
} catch (error) {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
}
