'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Menu } from '@headlessui/react';
import { ChevronDownIcon } from 'lucide-react';

const navLink = 'inline-flex min-h-11 items-center gap-0.5 rounded-md px-1.5 text-sm font-medium text-slate-300 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-indigo-300 sm:gap-1 sm:px-3';
const activeLink = 'bg-white/10 text-white';
const menuItem = 'flex min-h-10 items-center rounded-md px-3 text-sm text-slate-200 data-[focus]:bg-white/10 aria-[current=page]:bg-indigo-300/15 aria-[current=page]:text-indigo-100 focus-visible:outline-2 focus-visible:outline-indigo-300';

const STATS_LINKS = [
  { label: 'Top Right Lamine', href: '/top-right-lamine' },
  { label: 'Yamal vs Messi', href: '/yamal-vs-messi' },
  { label: 'Progression', href: '/progression' },
  { label: 'Season archive', href: '/seasons' },
  { label: 'Opponents', href: '/opponents' },
  { label: 'Big Games', href: '/big-games' },
  { label: 'Finals', href: '/finals' },
  { label: 'Knockouts', href: '/knockouts' },
  { label: 'Competitions', href: '/competitions' },
  { label: 'Club stats', href: '/club' },
  { label: 'Spain stats', href: '/international' },
  { label: 'Per 90', href: '/per90' },
  { label: 'Dribbles', href: '/dribbles' },
  { label: 'MOTM', href: '/motm' },
];
const MORE_LINKS = [
  { label: 'Insights', href: '/insights' },
  { label: 'Records', href: '/records' },
  { label: 'FAQs', href: '/faqs' },
  { label: 'Support', href: '/support' },
  { label: 'Feedback', href: '/feedback' },
];

const Dropdown = ({
  label,
  items,
  pathname,
}: {
  label: string;
  items: readonly { label: string; href: string }[];
  pathname: string;
}) => (
  <Menu as="div" className="relative">
    <Menu.Button
      aria-label={`${label} menu`}
      className={`${navLink} ${items.some(({ href }) => href === pathname || pathname.startsWith(`${href}/`)) ? activeLink : ''}`}
    >
      {label}
      <ChevronDownIcon className="size-3 shrink-0 text-slate-400 sm:size-4" aria-hidden="true" />
    </Menu.Button>
    <Menu.Items className="absolute right-0 top-full z-50 mt-1.5 max-h-[calc(100dvh-4rem)] w-44 overflow-y-auto rounded-xl border border-white/10 bg-[#141b35] p-1.5 shadow-xl focus:outline-none">
      {items.map(({ label, href }) => (
        <Menu.Item key={href}>
          <Link href={href} aria-current={pathname === href ? 'page' : undefined} className={menuItem}>
            {label}
          </Link>
        </Menu.Item>
      ))}
    </Menu.Items>
  </Menu>
);


const Navbar = () => {
  const pathname = usePathname();
  const inMatches = pathname === '/matches' || pathname.startsWith('/matches/');

  return (
    <nav aria-label="Main navigation" className="sticky top-0 z-50 w-full border-b border-white/10 bg-[#0e1226]/90 px-3 backdrop-blur-xl sm:px-6">
      <div className="mx-auto flex min-h-14 max-w-6xl items-center justify-between gap-2">
        <Link href="/" aria-current={pathname === '/' ? 'page' : undefined}
          className="flex min-h-11 shrink-0 items-center gap-2 rounded-md font-semibold text-white focus-visible:outline-2 focus-visible:outline-indigo-300"
          aria-label="Yamalverse home">
          <Image
            src="/yamal-logo.png"
            alt=""
            width={36}
            height={36}
            className="size-8 rounded-full sm:size-9"
          />
          <span className="hidden sm:block">Yamalverse</span>
        </Link>
        <div className="flex items-center gap-0.5 sm:gap-1">
          <Link href="/matches" aria-current={pathname === '/matches' ? 'page' : undefined}
            className={`${navLink} ${inMatches ? activeLink : ''}`}>
            Matches
          </Link>
          <Dropdown label="Stats" items={STATS_LINKS} pathname={pathname} />
          <Link href="/honours" aria-current={pathname === '/honours' ? 'page' : undefined}
            className={`${navLink} ${pathname === '/honours' ? activeLink : ''}`}>
            Honours
          </Link>
          <Dropdown label="More" items={MORE_LINKS} pathname={pathname} />
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
