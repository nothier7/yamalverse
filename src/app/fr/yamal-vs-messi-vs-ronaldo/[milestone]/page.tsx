import { StoryPage, storyMetadata, type StoryProps } from '../../../comparison/StoryPage';

export function generateMetadata({ params }: StoryProps) {
  return storyMetadata(params, 'fr');
}

export default function Page({ params }: StoryProps) {
  return <StoryPage params={params} locale="fr" />;
}
