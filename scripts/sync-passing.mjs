import nextEnv from '@next/env';
import { syncPassing } from '../src/app/lib/syncPassing.ts';

nextEnv.loadEnvConfig(process.cwd());
const flags = process.argv.slice(2);
if (flags.length > 1 || flags.some(flag => flag !== '--write')) throw Error('Usage: node scripts/sync-passing.mjs [--write]');
const write = flags.includes('--write');
const key = process.env.PITCHAPI_KEY;
if (!key) throw Error('Missing PITCHAPI_KEY');
const result = await syncPassing(key, { write });
console.log(JSON.stringify({ mode: write ? 'write' : 'dry run', ...result }, null, 2));
