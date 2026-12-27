# Young stars: senior international goals

The public report at `/young-stars` matches equal numbers of senior national team appearances, not equal ages, minutes or club/senior career totals. This is a fixed historical comparison. It needs no database access or live feed.

## Reproduce a comparison

Select `player=all|legends|mbappe|neymar|vinicius|messi|ronaldo|pele|maradona` and `caps=1|5|10|15|20`. Yamal is always included. For example, `/young-stars?player=vinicius&caps=10` shows two goals for Yamal and zero for Vinícius. Unsupported or repeated values fall back independently to all players and 20 caps. The URL cannot supply scores or dates.

Each slot is one cap, ordered from debut. Each dot is a goal. A solid unmarked slot is a scoreless appearance. An outline is beyond the chosen cutoff, not a zero. The report and 1440 × 1440 PNG share the same rows and marks.

## Counting rules

Start at each player's first full international. Include senior friendlies, qualifiers, tournaments and substitute appearances, but not unused substitutes, youth teams, Olympic sides or club matches. Include goals scored in regulation or extra time, including in-game penalties. Ignore shootouts. No estimates or assists are used.

The fixtures below establish the checkpoints in the order **1 / 5 / 10 / 15 / 20**. Compute age from completed birthdays and elapsed days since the most recent birthday, using the match's local calendar date. UTC arithmetic on ISO date-only values prevents viewer time zone and daylight saving changes.

| Player | Opponents at each checkpoint | Goals through each checkpoint | Scoring caps (×2 = brace) |
| --- | --- | --- | --- |
| Lamine Yamal | Georgia / Colombia / Albania / Serbia / France | 1 / 2 / 2 / 3 / 6 | 1, 3, 13, 19, 20×2 |
| Kylian Mbappé | Luxembourg / Netherlands / Germany / USA / Uruguay | 0 / 1 / 1 / 4 / 7 | 5, 12×2, 15, 17, 19×2 |
| Neymar | USA / Romania / Germany / Mexico / Sweden | 1 / 3 / 6 / 8 / 9 | 1, 3×2, 8×2, 10, 13, 14, 17 |
| Vinícius Jr | Peru / Argentina / Ecuador / Ghana / Croatia | 0 / 0 / 0 / 1 / 2 | 12, 19 |

## Evidence

- **Yamal:** the [Spanish federation's profile and match log](https://rfef.es/es/selecciones/jugadores/lamine-yamal-absoluta) lists his birth date and links to match sheets. The scoring matches were [Georgia](https://rfef.es/es/node/91966), [Cyprus](https://rfef.es/es/node/93657), [France at Euro 2024](https://rfef.es/es/node/97999), [Netherlands](https://rfef.es/es/node/103162) and [France in June 2025](https://rfef.es/es/node/104786). The Netherlands goal was during extra time.
- **Mbappé:** [RSSSF numbered cap log](https://rsssf.org/miscellaneous/fran-mbappe-intlg.html), cross-checked with the [French federation profile](https://www.fff.fr/equipe-nationale/joueur/8566-mbappe-kylian/fiche.html) for date of birth and fixtures.
- **Neymar:** [RSSSF numbered cap log](https://www.rsssf.org/miscellaneous/neymar-intlg.html) and [Brazilian federation player record](https://www.cbf.com.br/futebol-brasileiro/atletas/campeonato-brasileiro/serie-a/2026/292791). Use the senior record only, excluding the London Olympic matches before cap 20.
- **Vinícius:** [FBref national team log](https://fbref.com/en/players/7111d552/matchlogs/nat_tm/Vinicius-Junior-Match-Logs) excluding unused squad listings, [Real Madrid profile](https://www.realmadrid.com/en-US/football/first-team/players/vinicius-paixao-de-oliveira-junior/) and [Lance's post-World Cup tally](https://www.lance.com.br/selecao-brasileira/sem-neymar-vini-jr-tem-a-chance-de-assumir-papel-de-protagonista-na-selecao-brasileira.html). The [CBF retrospective](https://www.cbf.com.br/selecao-brasileira/noticias/selecao-masculina/a/vinicius-jr-completa-50-jogos-pela-selecao-brasileira) confirms the debut opponent and first goal but gives 11 September 2019 for the debut. Use 10 September in Los Angeles per the [stadium event record](https://www.lacoliseum.com/events/brazil-vs-peru/) and FBref.

## Legends

Use `player=legends` for the four historical records plus Yamal. Existing `all` links retain the original modern lineup. The senior team goal strips exclude penalty shootouts and exhibitions against mixed squads. The selected appearance, age and goals appear in both chart formats.

- [Messi](https://www.rsssf.org/miscellaneous/messi-intlg.html) and [Cristiano Ronaldo](https://www.rsssf.org/miscellaneous/cronaldo-intlg.html) also agree with the first 20 international entries in each career comparison archive.
- [Pelé](https://www.rsssf.org/miscellaneous/pele-intlg.html) scored three at caps 8, 14, 17 and 20. [Birth date](https://worldfootballhalloffame.com/legends/pele/): 23 October 1940.
- For [Maradona](https://www.rsssf.org/miscellaneous/maradona-intl.html), omit RSSSF #10 [against the FIFA World XI](https://old.ole.clarin.com/maradona/maradona-goles-seleccion_0_0-a6do0XA.html). The 20th national opponent is therefore RSSSF #21, [USSR, 4 December 1980](https://www.11v11.com/matches/argentina-v-ussr-04-december-1980-236302/).

Before extending the report, verify every additional appearance across all selected logs. Never extend a shorter series with zeroes. Update `src/app/lib/youngStars.ts`, the chart capacity and the checkpoint tests together. Run `node --test --experimental-strip-types src/app/lib/youngStars.test.ts`.
