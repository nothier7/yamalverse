import TopRightPage, { topRightMetadata, type PageQuery } from '../../top-right-lamine/TopRightPage';

export const metadata = topRightMetadata('fr');

export default function Page(props: PageQuery) {
  return <TopRightPage {...props} lang="fr" />;
}
