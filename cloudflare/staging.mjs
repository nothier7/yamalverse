import { createWorker } from './worker.mjs';
import { rehearsal } from './staging-guard.mjs';

const staging = {
  fetch(request, env, ctx) {
    return rehearsal(request, env, ctx, createWorker(env.YV_PREVIEW_UNTIL));
  },
};
export default staging;
