import worker from './worker.mjs';
import { rehearsal } from './staging-guard.mjs';

const staging = {
  fetch(request, env, ctx) {
    return rehearsal(request, env, ctx, worker);
  },
};
export default staging;
