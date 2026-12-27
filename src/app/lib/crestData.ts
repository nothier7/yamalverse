import { graphicFile } from './graphicFile.ts';
import { getTeamCrest } from '../components/teamCrests';

export async function crestData(team: string | null) {
  return graphicData(getTeamCrest(team));
}

export async function graphicData(file: string | null) {
  if (!file) return null;
  try {
    const bytes = await graphicFile('public' + file);
    return 'data:image/png;base64,' + bytes.toString('base64');
  } catch {
    return null;
  }
}
