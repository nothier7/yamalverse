import { StoryPage, storyMetadata, type StoryProps } from '../../comparison/StoryPage';

export function generateMetadata({ params }: StoryProps) {
  return storyMetadata(params, 'en');
}

export default function Page({ params }: StoryProps) {
  return <StoryPage params={params} locale="en" />;
}
