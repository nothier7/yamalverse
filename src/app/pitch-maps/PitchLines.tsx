export default function PitchLines({ width, height }: { width: number | string; height: number | string }) {
  return <svg viewBox="0 0 630 408" width={width} height={height} fill="none" aria-hidden="true">
    <g stroke="#e0f5ff" strokeWidth="2" opacity=".52">
      <rect x="1" y="1" width="628" height="406" rx="6" />
      <path d="M315 1V407 M1 83H99V325H1 M629 83H531V325H629 M1 149H33V259H1 M629 149H597V259H629" />
      <path d="M99 160A55 55 0 0 1 99 248 M531 160A55 55 0 0 0 531 248" />
      <path d="M265 181A55 55 0 0 1 365 181 M265 227A55 55 0 0 0 365 227" />
      <path d="M1 12A11 11 0 0 0 12 1M618 1A11 11 0 0 0 629 12M629 396A11 11 0 0 0 618 407M12 407A11 11 0 0 0 1 396" />
    </g>
    <g fill="#e0f5ff" opacity=".6">
      <circle cx="315" cy="204" r="3" />
    </g>
  </svg>;
}
