import styles from './DeadBall.module.css';

const ground = (
  <g aria-hidden="true" pointerEvents="none">
    <defs>
      <linearGradient id="db-sky" x2="0" y2="1">
        <stop stopColor="#060d28" />
        <stop offset="1" stopColor="#305482" />
      </linearGradient>
      <pattern id="db-crowd" width="83" height="29" patternUnits="userSpaceOnUse">
        <g fill="none" strokeLinecap="round">
          <path stroke="#558fd9" strokeWidth="2" strokeDasharray="1 5 2 8 1 6 1 10 3 9"
            d="M2 2h78M6 10h74M4 15h72M1 21h80M9 26h71" />
          <path stroke="#ec4579" strokeWidth="2.5" strokeDasharray="2 6 1 13 2 17 1 8"
            d="M8 5h69M1 12h78M13 19h65M4 25h77" />
          <path stroke="#a7bdfd" strokeWidth="1.6" strokeDasharray="1 7 1 12 1 4 1 16"
            d="M4 6h77M12 9h63M6 17h72M1 23h80" />
          <path stroke="#ffe4be" strokeWidth="2" d="M31 6h.1M56 24h.1M71 14h.1M9 20h.1" />
        </g>
      </pattern>
      <pattern id="db-bulbs" width="7" height="6" patternUnits="userSpaceOnUse">
        <circle cx="3.5" cy="3" r="2.6" fill="#fff" />
      </pattern>
      <radialGradient id="db-bloom">
        <stop stopColor="#e1fbff" stopOpacity=".95" />
        <stop offset=".34" stopColor="#85ddff" stopOpacity=".48" />
        <stop offset="1" stopColor="#5b95ff" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="db-beam" x1="0" y1="0" x2=".9" y2="1">
        <stop stopColor="#c7f2ff" stopOpacity=".27" />
        <stop offset="1" stopColor="#5fafff" stopOpacity="0" />
      </linearGradient>
      <linearGradient id="db-scrim">
        <stop stopColor="#050f26" stopOpacity="0" />
        <stop offset=".28" stopColor="#050f26" stopOpacity=".73" />
        <stop offset=".72" stopColor="#050f26" stopOpacity=".73" />
        <stop offset="1" stopColor="#050f26" stopOpacity="0" />
      </linearGradient>
      <radialGradient id="db-grass" cx=".5" cy=".25" r=".76">
        <stop stopColor="#29ae73" />
        <stop offset=".55" stopColor="#128258" />
        <stop offset="1" stopColor="#064537" />
      </radialGradient>
      <pattern id="db-blades" width="57" height="32" patternUnits="userSpaceOnUse">
        <path stroke="#befca4" d="M3 12l2 -2m4 16v-2m8-19 2-1m2 10v-3m5 17 2-1m7-9 3-2m5-13 2-1m3 23-1-3m5-12 1-2" />
        <path stroke="#003028" d="M6 5l1-2m7 13 3 2m8 3 1-2m7-12 1 2m4 21 1-3m12-10 2 1" />
      </pattern>
      <g id="db-light">
        <path d="M39 22 19 64M74 27 59 62" stroke="#0c172f" strokeWidth="5" />
        <path d="M21 11 391 163H144L74 20Z" fill="url(#db-beam)" />
        <path d="M34 12 294 164H225L55 16Z" fill="url(#db-beam)" />
        <ellipse cx="52" cy="22" rx="114" ry="82" fill="url(#db-bloom)" />
        <g transform="translate(23 8) rotate(10)">
          <rect width="63" height="18" fill="#97ddff" stroke="#a6ebff" strokeWidth="2" rx="2" />
          <rect width="63" height="18" fill="url(#db-bulbs)" />
        </g>
      </g>
      <g id="db-flag">
        <path stroke="#a4c8d6" strokeWidth="1.5" d="M0 35V0" />
        <path fill="#cb2452" d="M1 0C15-5 20 8 32 3l-3 19C18 26 11 12 1 18Z" />
        <path fill="#2369db" d="M1 6C14 1 20 14 31 9l-1 7C18 20 13 7 1 12Z" />
      </g>
    </defs>

    <path fill="url(#db-sky)" d="M0 0H640V170H0Z" />
    <path fill="#152752" d="M0 34Q320 78 640 34V170H0Z" />
    <path fill="url(#db-crowd)" opacity=".67" d="M0 36Q320 80 640 36V153H0Z" />
    <path fill="none" stroke="#080f29" strokeWidth="12" d="M0 31Q320 75 640 31M0 87Q320 114 640 87" />
    <path fill="none" stroke="#79c3ff" strokeWidth="2" strokeDasharray="6 4" d="M0 36Q320 80 640 36" />
    <path fill="none" stroke="#4061ae" strokeWidth="3" d="M0 84Q320 111 640 84" />
    <path fill="none" stroke="#9fc7ee" strokeOpacity=".28" strokeWidth="5" d="M100 94 72 152M540 94l28 58" />
    <g className={styles.roar}>
      <path fill="url(#db-crowd)" d="M0 30Q320 74 640 30V150H0Z" />
      <path stroke="#efffff" strokeLinecap="round" strokeWidth="3" strokeDasharray=".1 21 .1 17 .1 50"
        d="M0 62Q320 110 640 62M6 121H638M24 107H641M17 141H615" />
      <ellipse cx="50" cy="58" rx="142" ry="94" fill="url(#db-bloom)" />
      <ellipse cx="590" cy="58" rx="142" ry="94" fill="url(#db-bloom)" />
    </g>
    <g className={styles.flags}>
      <use href="#db-flag" transform="translate(23 106) rotate(-13)" />
      <use href="#db-flag" transform="translate(84 66) scale(-.7 .7) rotate(11)" />
      <use href="#db-flag" transform="translate(99 125) scale(.7) rotate(14)" />
      <use href="#db-flag" transform="translate(606 108) scale(-1 1) rotate(-15)" />
      <use href="#db-flag" transform="translate(518 80) scale(.8) rotate(-14)" />
    </g>
    <path fill="#101b3d" d="M0 150H640V169H0Z" />
    <path stroke="#2469b7" strokeWidth="13" strokeDasharray="78 3" d="M0 159H640" />
    <path stroke="#a62456" strokeWidth="13" strokeDasharray="78 84" d="M81 159H640" />
    <path stroke="#89e7fc" strokeDasharray="48 3 15 2" d="M0 152H640M0 166H640" />
    <path fill="url(#db-scrim)" d="M0 34H640V168H0Z" />
    <use href="#db-light" />
    <use href="#db-light" transform="translate(640) scale(-1 1)" />

    <path fill="url(#db-grass)" d="M0 168H640V390H0Z" />
    <path fill="#004537" opacity=".24"
      d="M0 168h50L0 185ZM110 168h60L0 279V220ZM230 168h60L211 390H0ZM350 168h60L640 390H429ZM470 168h60L640 220V279ZM590 168h50v17Z" />
    <path fill="url(#db-blades)" opacity=".16" d="M0 168H640V390H0Z" />
    <path fill="#dbffe9" opacity=".72" d="M0 184H640V186H0ZM0 222H640V225H0Z" />
    <ellipse cx="320" cy="273" rx="7" ry="2.1" fill="#dbffe9" opacity=".73" />
    <path fill="#dbffe9" opacity=".65" d="M0 319H640V323H0Z" />
    <path fill="none" stroke="#dbffe9" strokeWidth="4" opacity=".65" d="M82 322Q320 418 558 322" />
  </g>
);

export default function NightGround() {
  return ground;
}
