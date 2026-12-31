import NightGround from './NightGround';
import styles from './DeadBall.module.css';
import { ballY, type Kick } from './kickRules';

const stadium = <>
  <NightGround />
  <defs>
    <pattern id="mesh" width="13" height="11" patternUnits="userSpaceOnUse">
      <path d="M0 0H13V11" fill="none" stroke="#d4f4ff" strokeWidth="1.5" opacity=".44" />
    </pattern>
    <clipPath id="db-goal"><rect x="123" y="54" width="394" height="131" /></clipPath>
    <radialGradient id="leather" cx=".32" cy=".25" r=".78">
      <stop stopColor="white" /><stop offset=".62" stopColor="#f2f6ff" /><stop offset="1" stopColor="#87a3bb" />
    </radialGradient>
    <g id="football">
      <circle r="22" fill="url(#leather)" stroke="#11233e" strokeWidth="1.3" />
      <g fill="#111935">
        <path d="M-8 -3L-1 -9 7 -4 4 6 -5 6ZM-6 -21L4 -21 7 -18 -1 -15 -8 -18ZM18 -12L22 -4 17 1 13 -7ZM11 18L9 14 16 10 18 12 15 16ZM-14 16L-17 12 -10 13 -8 19ZM-21 -7L-16 -12 -14 -6 -19 0 -22 -2Z" />
        <path fill="none" stroke="#28334d" strokeWidth=".85" d="M-1 -9V-16M7 -4L14 -7M-5 6L-10 14M4 6L10 15M-8 -3L-16 -7M-15 -11L-7 -18M7 -18L18 -11M17 0L16 11M10 15L0 20 -10 14M-16 13L-19 0" />
      </g>
    </g>
    <g id="wall-kit" strokeLinejoin="round">
      <path d="M-11 93L-10 137M11 93L10 137" stroke="#202449" strokeWidth="12" />
      <path d="M-11 110L-10 137M11 110L10 137" stroke="#eff3fb" strokeWidth="11" />
      <path d="M-5 132H-16L-21 141H-5ZM5 132H16L21 141H5Z" fill="#0a1631" />
      <path d="M-17 71H17L20 100H2L0 89 -2 100H-20Z" fill="#242745" />
      <path d="M-8 26L-22 31 -23 51 -16 53 -17 77H17L16 53 23 51 22 31 8 26Z" fill="#f13c50" stroke="#922245" strokeWidth="1.5" />
      <path d="M-21 45L-17 60 6 69M21 45L17 60 -6 69" fill="none" stroke="#9c2541" strokeWidth="10" />
      <path d="M-21 44L-17 58 6 67M21 44L17 58 -6 67" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="8" />
      <path d="M-23 42L-14 39M23 42L14 39M-8 27L0 33 8 27" stroke="white" strokeWidth="3" fill="none" />
      <rect x="-12" y="1" width="24" height="26" rx="11" fill="currentColor" />
      <path d="M-12 16Q-17 -1 0 0T12 16L7 10Q-2 13 -8 9Z" fill="#1a1633" />
    </g>
    <g id="keeper" strokeLinecap="round" strokeLinejoin="round">
      <path d="M-7 16L-17 30 -23 53M7 16L17 30 23 53" stroke="#151932" strokeWidth="12" fill="none" />
      <path d="M-18 35L-22 49M18 35L22 49" stroke="#56eece" strokeWidth="9" />
      <path d="M-13 -22L-26 -10 -35 -28M13 -22L26 -10 35 -28" fill="none" stroke="#0b1631" strokeWidth="14" />
      <path d="M-13 -22L-26 -10 -35 -28M13 -22L26 -10 35 -28" fill="none" stroke="#ffca31" strokeWidth="11" />
      <path d="M-35 -28L-37 -34M35 -28L37 -34" stroke="#f6fcff" strokeWidth="12" />
      <path d="M-8 -26L-17 -23 -14 11H14L17 -23 8 -26Z" fill="#ffca31" stroke="#e89c18" strokeWidth="2" />
      <path d="M-14 9H14L17 24H2L0 18 -2 24H-17Z" fill="#0d1d34" />
      <circle cy="-36" r="10.5" fill="#b87350" />
      <path d="M-10 -33Q-15 -48 0 -48T10 -33L6 -39H-6Z" fill="#100f21" />
      <path d="M-3 -11L1 -15V-3" stroke="#151932" strokeWidth="3" fill="none" />
    </g>
  </defs>
  <path d="M123 185V54H517V185Z" fill="#051435" opacity=".6" />
  <g clipPath="url(#db-goal)">
    <rect className={styles.mesh} x="95" y="40" width="450" height="160" fill="url(#mesh)" />
  </g>
  <path d="M123 54L139 69H501L517 54M139 69V176L123 185M139 176H501V69M501 176L517 185" fill="none" stroke="#b4e3ed" strokeWidth="2" opacity=".65" />
  <g className={styles.frame}>
    <path d="M123 187V54H517V187" fill="none" stroke="#07182f" strokeWidth="12" />
    <path d="M123 187V54H517V187" fill="none" stroke="white" strokeWidth="7" />
  </g>
</>;

export function SetPiece({ kick, struck }: { kick: Kick; struck: boolean }) {
  return <>
    {stadium}
    <g transform={`translate(${kick.start} ${ballY + 21})`}>
      {struck ? <path className={styles.turf} stroke="#caff93" strokeWidth="4" strokeLinecap="round"
        d="M-30 -5l-7 -7M39 -1l9 -2M-12 -14l-5 -12M20 -8l5 -8M-56 -7l-7 -4M53 -17l4 -4" />
        : <ellipse rx="32" ry="6" fill="#001b24" opacity=".5" />}
    </g>
  </>;
}

export function Wall({ kick }: { kick: Kick }) {
  return kick.wall.map(({ x, y }, i) => <g key={x}>
    <ellipse cx={x} cy="239" rx="31" ry="5" fill="#001522" opacity=".42" />
    <g className={styles.defender}>
      <use href="#wall-kit" transform={`translate(${x} ${y}) scale(1 ${(239 - y) / 141})`}
        color={['#c18762', '#864933', '#e5a87a', '#b06c43', '#bb7954'][i]} />
    </g>
  </g>);
}
