import { penaltyReports } from './penalties-won.mjs';
import batch1 from './supplemental-001.json' with { type: 'json' };
import batch2 from './supplemental-002.json' with { type: 'json' };
import batch3 from './supplemental-003.json' with { type: 'json' };
import batch4 from './supplemental-004.json' with { type: 'json' };
import batch5 from './supplemental-005.json' with { type: 'json' };
import batch6 from './supplemental-006.json' with { type: 'json' };
import batch7 from './supplemental-007.json' with { type: 'json' };
import batch8 from './supplemental-008.json' with { type: 'json' };
import batch9 from './supplemental-009.json' with { type: 'json' };
import batch10 from './supplemental-010.json' with { type: 'json' };
import batch11 from './supplemental-011.json' with { type: 'json' };
import batch12 from './supplemental-012.json' with { type: 'json' };
import batch13 from './supplemental-013.json' with { type: 'json' };
import batch14 from './supplemental-014.json' with { type: 'json' };
import batch15 from './supplemental-015.json' with { type: 'json' };
import batch16 from './supplemental-016.json' with { type: 'json' };
import batch17 from './supplemental-017.json' with { type: 'json' };
import batch18 from './supplemental-018.json' with { type: 'json' };
import batch19 from './supplemental-019.json' with { type: 'json' };
import batch20 from './supplemental-020.json' with { type: 'json' };
import batch21 from './supplemental-021.json' with { type: 'json' };
import batch22 from './supplemental-022.json' with { type: 'json' };
import batch23 from './supplemental-023.json' with { type: 'json' };
import batch24 from './supplemental-024.json' with { type: 'json' };
import batch25 from './supplemental-025.json' with { type: 'json' };

// Use the same reviewed evidence for writes, the public audit and match pages.
export const supplementalReports = [batch1, batch2, batch3, batch4, batch5, batch6, batch7, batch8, batch9, batch10, batch11, batch12, batch13, batch14, batch15, batch16, batch17, batch18, batch19, batch20, batch21, batch22, batch23, batch24, batch25, penaltyReports].flat();
