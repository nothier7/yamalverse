import TopRightPage, { topRightMetadata, type PageQuery } from './TopRightPage';

export const metadata = topRightMetadata('en');

export default function Page(props: PageQuery) {
  return <TopRightPage {...props} lang="en" />;
}
