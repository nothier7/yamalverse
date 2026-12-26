import batch1 from './supplemental-001.json' with { type: 'json' };
import batch2 from './supplemental-002.json' with { type: 'json' };
import batch3 from './supplemental-003.json' with { type: 'json' };
import batch4 from './supplemental-004.json' with { type: 'json' };
import batch5 from './supplemental-005.json' with { type: 'json' };
import batch6 from './supplemental-006.json' with { type: 'json' };
import batch7 from './supplemental-007.json' with { type: 'json' };

// Use the same reviewed evidence for writes, the public audit and match pages.
export const supplementalReports = [batch1, batch2, batch3, batch4, batch5, batch6, batch7].flat();
