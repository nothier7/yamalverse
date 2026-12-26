import TopRightPage, { topRightMetadata, type PageQuery } from '../../top-right-lamine/TopRightPage';

export const metadata = topRightMetadata('ca');

export default function Page(props: PageQuery) {
  return <TopRightPage {...props} lang="ca" />;
}
