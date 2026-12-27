import Profile, { profileMetadata, type ProfileProps } from '../../../../shooting/goalkeepers/Profile';

export function generateMetadata(props: ProfileProps) {
  return profileMetadata(props, 'fr');
}

export default function Page(props: ProfileProps) {
  return <Profile {...props} locale="fr" />;
}
