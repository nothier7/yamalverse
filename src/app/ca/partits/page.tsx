import Archive, { archiveMetadata } from '../../localizedGames/Archive';
import type { MatchIndexProps } from '../../matches/readView';

export function generateMetadata(props: MatchIndexProps) {
  return archiveMetadata('ca', props);
}

export default function Page({ searchParams }: MatchIndexProps) {
  return <Archive lang="ca" searchParams={searchParams} />;
}
