import Archive, { archiveMetadata } from '../../localizedGames/Archive';
import type { MatchIndexProps } from '../../matches/readView';

export function generateMetadata(props: MatchIndexProps) {
  return archiveMetadata('pt', props);
}

export default function Page({ searchParams }: MatchIndexProps) {
  return <Archive lang="pt" searchParams={searchParams} />;
}
