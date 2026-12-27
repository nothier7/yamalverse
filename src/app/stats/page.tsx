import { Explorer, explorerMetadata } from './Explorer';

export const metadata = explorerMetadata('en');

export default function Page() {
  return <Explorer locale="en" />;
}
