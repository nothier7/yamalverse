import { useId } from 'react';

// Illustrative home colours, not a replica of a particular season's kit.
type Kit = [body: string, trim: string, style?: 'stripes' | 'centre' | 'diagonal' | 'sleeves', contrast?: string];
const white = '#f8fbff';
const ink = '#10152d';
const kits: Record<string, Kit> = {
  Arsenal: ['#ec1837', white, 'sleeves', white],
  'Aston Villa': ['#861745', '#ffd56b', 'sleeves', '#96d9ff'],
  Atalanta: ['#1475db', white, 'stripes', '#121828'],
  'Athletic Club': [white, ink, 'stripes', '#ed2431'],
  'Atlético Madrid': ['#ec273a', '#193779', 'stripes', white],
  Barcelona: ['#134aa2', '#ffcb45', 'stripes', '#b41948'],
  'Bayer Leverkusen': ['#ed2238', '#161928', 'sleeves', '#202032'],
  'Bayern München': ['#e31b38', white],
  'Borussia Dortmund': ['#ffdf16', '#181820'],
  Chelsea: ['#1858cd', white],
  Como: ['#245fd4', '#dceeff'],
  Everton: ['#124dc0', white],
  Inter: ['#1061d9', '#81daff', 'stripes', '#0d1222'],
  Juventus: [white, '#161a23', 'stripes', '#161a23'],
  Liverpool: ['#cf1034', '#ffe69e'],
  Lyon: [white, '#203884', 'centre', '#e2203e'],
  Mallorca: ['#ed2738', '#161828'],
  'Manchester City': ['#79cafb', white],
  'Manchester United': ['#ef263a', ink],
  Milan: ['#eb1838', white, 'stripes', '#111526'],
  Monaco: ['#f52642', '#ffe196', 'diagonal', white],
  Napoli: ['#11a9ef', white],
  'Paris Saint-Germain': ['#193467', white, 'centre', '#f32a44'],
  'RB Leipzig': [white, '#e12443', 'sleeves', '#ef334d'],
  'Real Betis': ['#069661', white, 'stripes', white],
  'Real Madrid': [white, '#c39940'],
  'Real Sociedad': ['#1563c7', '#173370', 'stripes', white],
  'Tottenham Hotspur': [white, '#182551'],
  Villarreal: ['#ffe333', '#2055a4'],
  'West Ham United': ['#87143e', '#bce9ff', 'sleeves', '#64c4ee'],
};

const shirt = 'M38 5Q50 10 62 5L81 12Q85 13 87 17L99 40Q93 46 80 49L75 40Q73 61 77 91Q76 94 73 94Q50 97 27 94Q24 94 23 91Q27 61 25 40L20 49Q7 46 1 40L13 17Q15 13 19 12Z';
const sleeves = 'M16 11Q27 19 25 40L20 52L0 43V11Z M84 11Q73 19 75 40L80 52L100 43V11Z';

export default function RankKit({ team }: { team: string }) {
  const id = useId();
  const [body, trim, pattern, contrast] = kits[team] ?? ['#167676', white];
  return <svg className="size-full" aria-hidden="true" viewBox="0 0 100 100">
    <defs>
      <clipPath id={id + 'cut'}><path d={shirt} /></clipPath>
      <linearGradient id={id + 'fabric'} x2="1" y2=".15">
        <stop stopColor="#050e28" stopOpacity=".33" />
        <stop offset=".16" stopColor="white" stopOpacity=".15" />
        <stop offset=".26" stopColor="#050e28" stopOpacity=".24" />
        <stop offset=".36" stopColor="white" stopOpacity=".08" />
        <stop offset=".59" stopColor="white" stopOpacity="0" />
        <stop offset=".76" stopColor="#050e28" stopOpacity=".33" />
        <stop offset=".88" stopColor="white" stopOpacity=".08" />
        <stop offset="1" stopColor="#050e28" stopOpacity=".33" />
      </linearGradient>
    </defs>
    <g clipPath={`url(#${id}cut)`}>
      <path fill={body} d={shirt} />
      {pattern === 'stripes' && <path fill={contrast} d="M22 5h10v92H22z M44 5h12v92H44z M68 5h10v92H68z" />}
      {pattern === 'centre' && <>
        <path fill={trim} d="M40 5h20v92H40z" />
        <path fill={contrast} d="M42 5h16v92H42z" />
      </>}
      {pattern === 'diagonal' && <path fill={contrast} d="M22 79L78 27v70H22z" />}
      <path fill={pattern === 'sleeves' ? contrast : body} d={sleeves} />
      <path fill={trim} d="M0 34q10 7 23 10l-3 7L0 43z M100 34q-10 7-23 10l3 7 20-8z" />
      <path fill="none" stroke="#08162e" strokeOpacity=".18" d="M17 12q10 8 8 28M83 12q-10 8-8 28M23 90q27 4 54 0" />
      <path fill="#041638" opacity=".15" d="M4 36l15-14-8 17zM96 36L81 22l8 17zM24 36l14 10-9-3 6 30-11-17zM75 38L59 49l12-4-6 30 11-16zM23 85l24-10-16 10-8 3zM77 73l-21-8 20 14z" />
      <path fill="white" opacity=".2" d="M16 14L37 6l2 4-24 7zM84 14L63 6l-2 4 24 7zM27 56l12 6-12-3zM58 77l18 7v4z" />
      <path fill={`url(#${id}fabric)`} d={shirt} />
      <path fill={trim} d="M64 86h8v4h-8z" />
    </g>
    <path d={shirt} fill="none" stroke="white" strokeOpacity=".22" />
    <path fill={trim} d="M35 6L40 4Q50 8 60 4L65 6Q61 20 50 21Q39 20 35 6" />
    <path fill="#090f24" d="M39 6Q50 10 61 6Q57 16 50 17Q43 16 39 6" />
    <path fill={body} d="M42 9Q50 12 58 9Q50 20 42 9" />
  </svg>;
}
