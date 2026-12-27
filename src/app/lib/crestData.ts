import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { getTeamCrest } from '../components/teamCrests';

export async function crestData(team: string | null) {
  const file = getTeamCrest(team);
  if (!file) return null;
  try {
    const bytes = await readFile(join(process.cwd(), 'public', file));
    return 'data:image/png;base64,' + bytes.toString('base64');
  } catch {
    return null;
  }
}
