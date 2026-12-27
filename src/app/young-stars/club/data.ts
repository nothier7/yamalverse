import { cache } from 'react';
import { getMatchLog } from '../../lib/queries/getMatchLog';
import { starClubArchive } from '../../lib/starClubArchive';
import { clubLineup } from '../../lib/youngClub';

const rivals = starClubArchive.map(({ id, name, born, through, matches }) => ({ id, name, born, through, matches }));

export const getClubLineup = cache(async () => clubLineup(await getMatchLog(), rivals));
