import type { Game } from './daily';

export default function GameMark({ game }: { game: Game }) {
  return <svg viewBox="0 0 56 56" aria-hidden="true" className="size-8 shrink-0 md:size-12">
    {game === 'dead-ball' ? <g transform="rotate(-9 28 28)">
      <path stroke="#ffce57" strokeWidth="3" strokeLinecap="round" d="M6 15h20M3 25h15M8 35h16"/>
      <circle cx="34" cy="26" r="18" fill="#f5f7fc" stroke="#121c3a" strokeWidth="2"/>
      <path fill="#141f3b" d="M34 18l7 6-3 8h-8l-3-8zM25 12l6-3 8 1-4 4zM48 17l3 7-5 2-1-6zM48 36l-6 6-4-4 4-5zM23 40l-5-7 6 1 2 5zM19 17l5 3-3 6-4-4z"/>
    </g> : game === 'missing-five' ? <g transform="rotate(9 28 28)">
      <path fill="#72a6ff" d="m19 7-9 4-8 12 10 6 2-3v23h28V26l2 3 10-6-8-12-9-4z"/>
      <path fill="#3967d5" d="M14 20 9 27l3 2 2-3zm28 0 5 7-3 2-2-3zM20 7h6v42h-6zm11 0h6v42h-6z"/>
      <path fill="#18234a" d="M20 6c1 10 15 10 16 0"/>
      <path fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" d="M23 24c0-6 10-6 10 0 0 4-5 4-5 8m0 6v.2"/>
    </g> : <g transform="rotate(-8 28 28)">
      <path fill="#41c9be" d="M6 41V21h9v20zm13 0V11h9v30z"/>
      <path fill="#91f2d7" d="M32 41V6h9v35z"/>
      <path d="M6 46h35" stroke="#d0fcff" strokeWidth="2.5" strokeLinecap="round"/>
      <circle cx="41" cy="38" r="12" fill="#f5f7fb" stroke="#121c3a" strokeWidth="2"/>
      <path fill="#111b35" d="m41 33 5 4-2 5h-6l-2-5zm-6-5 4 1-5 4-2-1zm11 0 3 3-1 3-5-4zm5 11-3 6-3-1 3-5zm-10 9h-5l1-3h5zM31 37l3 4-1 3-3-6z"/>
    </g>}
  </svg>;
}
