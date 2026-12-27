import type { Movement } from '../lib/movement';

type Route = Movement['directions'][number]['key'];

const paths = {
  through: 'M60 58V12',
  around: 'M60 58C128 58 128 12 60 12',
  over: 'M19 55Q60 -28 101 55',
};

export default function Direction({ route }: { route: Route }) {
  const side = route === 'over';
  return <svg aria-hidden="true" viewBox="0 0 120 70" className="mb-2 w-full rounded-lg bg-[#0b1634]" fill="none">
    {side ? <>
      <path d="M10 55H110" stroke="#486488" />
      {[49, 60, 71].map(x => <g key={x} fill="#89a6ce">
        <circle cx={x} cy="33" r="4" />
        <rect x={x - 3.5} y="39" width="7" height="16" rx="3" />
      </g>)}
    </> : <>
      <path d="M10 35H110" stroke="#486488" strokeDasharray="3 4" />
      {[24, 47, 73, 96].map(x => <circle key={x} cx={x} cy="35" r="4.5" fill="#89a6ce" />)}
    </>}
    <circle fill="#ffe08a" cx={side ? 19 : 60} cy={side ? 55 : 58} r="3.5" />
    <g stroke="#ffe08a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[route]} strokeDasharray={side ? '5 4' : undefined} />
      <path d={side ? 'M93 51L101 55L102 46' : route === 'through' ? 'M55 18L60 12L65 18' : 'M66 7L60 12L66 17'} />
    </g>
  </svg>;
}
