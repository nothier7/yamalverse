import { isDeepStrictEqual } from 'node:util';

export const productionWorker = 'yamalverse-production';

// Pin the complete shape. Even a nested override can change which code,
// bindings or assets Wrangler publishes. Never include rejected values in errors.
const expected = {
  $schema: 'node_modules/wrangler/config-schema.json',
  name: productionWorker,
  main: 'cloudflare/worker.mjs',
  compatibility_date: '2026-12-01',
  compatibility_flags: ['nodejs_compat', 'global_fetch_strictly_public'],
  workers_dev: false,
  preview_urls: false,
  upload_source_maps: false,
  vars: { YV_ENVIRONMENT: 'production' },
  limits: { cpu_ms: 2000 },
  observability: {
    redact_query_string: true,
    logs: { enabled: true, invocation_logs: true, head_sampling_rate: 0.01 },
    traces: { enabled: false },
  },
  assets: {
    directory: '.open-next/assets', binding: 'ASSETS',
    run_worker_first: ['/_yv-pages/*'], html_handling: 'none', not_found_handling: 'none',
  },
  services: [{ binding: 'WORKER_SELF_REFERENCE', service: productionWorker }],
};

export function verifyProductionConfig(config, filenames = []) {
  if (!isDeepStrictEqual(config, expected)) {
    throw new Error('Unsafe production Worker configuration. Check the isolated Worker settings.');
  }
  if (filenames.some(name => /^\.dev\.vars(?:\.|$)/i.test(name))) {
    throw new Error('Use a checkout without local Wrangler credentials.');
  }
}
