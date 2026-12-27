import Profile, { profileMetadata, type ProfileProps } from '../Profile';

export function generateMetadata(props: ProfileProps) {
  return profileMetadata(props, 'en');
}

export default function Page(props: ProfileProps) {
  return <Profile {...props} locale="en" />;
}
