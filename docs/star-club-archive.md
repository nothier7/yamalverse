# Early senior club appearances

[The archive](../src/app/lib/starClubArchive.ts) records one local match date and the player's goals per competitive senior first-team appearance. Count starts and used substitutes, including appearances in stoppage time. Include official state competitions, qualifying rounds, super cups and extra time. Exclude youth and reserve teams, unused substitutes, international games, friendlies and penalty shoot-outs. Goals are not cumulative. We do not have consistent Opta assists across these seasons.

Each record starts at the player's competitive club debut. The inclusive `through` date is the last covered appearance, not a retirement date. Never fill subsequent dates with zeroes. At an age cutoff, count every appearance on or before that player's cutoff date. For an appearance cutoff, take exactly the first N entries.

| Player | Debut | Through | Games | Goals |
| --- | --- | --- | ---: | ---: |
| Kylian Mbappé | 2015-12-02 | 2021-05-23 | 231 | 159 |
| Neymar | 2009-03-07 | 2012-12-01 | 202 | 123 |
| Vinícius Júnior | 2017-05-13 | 2022-05-28 | 239 | 51 |
| Erling Haaland | 2016-05-12 | 2023-06-10 | 235 | 187 |
| Jude Bellingham | 2019-08-06 | 2024-06-01 | 218 | 51 |

## Sources and reconciliation

For the European logs below, select the indicated season in Soccerbase's games table, retain club matches only and use the goals column. Check each club-season separately, including splits at transfers. The additional sources cover fixtures missing from the season tables.

### Kylian Mbappé

[Soccerbase](https://www.soccerbase.com/players/player.sd?player_id=89380&season_id=145) covers Monaco from 2015/16 and Paris Saint-Germain through 2020/21. Exclude Monaco II. Split 2017/18 at the move to Paris: two Monaco appearances, then 44 for PSG. The 2019/20 European final took place in August 2020. [Season totals](https://en.wikipedia.org/wiki/Kylian_Mbapp%C3%A9#Career_statistics) include both French cup competitions.

The Coupe de France required 17 additional appearances. Cross-check the dated rounds for [2015/16](https://www.zerozero.pt/jogador/kylian-mbappe/394508/jogos?competicao_id=147&epoca_id=145), [2016/17](https://www.zerozero.pt/jogador/kylian-mbappe/394508/jogos?competicao_id=147&epoca_id=146), [2017/18](https://fbref.com/en/players/42fd9c7f/matchlogs/2017-2018/c518/summary/Kylian-Mbappe-Match-Logs), [2018/19](https://fbref.com/en/players/42fd9c7f/matchlogs/2018-2019/c518/summary/Kylian-Mbappe-Match-Logs), [2019/20](https://fbref.com/en/players/42fd9c7f/matchlogs/2019-2020/c518/summary/Kylian-Mbappe-Match-Logs) and [2020/21](https://fbref.com/en/players/42fd9c7f/matchlogs/2020-2021/c518/Kylian-Mbappe-Match-Logs). Count the [goal at Chambly](https://www.rtl.fr/sport/football/en-direct-coupe-de-france-suivez-chambly-monaco-et-les-autres-16es-7787027395). Do not count the unused substitute against Lille in April 2017.

### Neymar

Use the Santos match sheets for [2009](https://acervosantista.com.br/temporada-2009/), [2010](https://acervosantista.com.br/temporada-2010/), [2011](https://acervosantista.com.br/temporada-2011/) and [2012](https://acervosantista.com.br/temporada-2012/). Check league appearances against [WorldFootball](https://www--worldfootball--net.c.hs-data.com/person/pe152036/neymar/co112/brazil-serie-a/club-matches/) by opponent and round: an evening game can appear a day later in Europe. Use the Brazilian date. The [2009 CBF list](https://www.cbf.com.br/futebol-brasileiro/atletas/campeonato-brasileiro/serie-a/2009/292791) includes unrelated teams; it is not a reliable list of fixture dates.

Check [goals by fixture](https://www.goal.com/br/listas/todos-gols-neymar-santos/blt971641333b65f262) and [season totals](https://en.wikipedia.org/wiki/Neymar#Career_statistics). The 3–3 against Grêmio Barueri was on [15 July](https://acervosantista.com.br/15-07-2009-santos-3-x-3-barueri-campeonato-brasileiro/), not 15 August 2009. The [2010 competition split](https://www.ogol.com.br/jogador/neymar/54814/jogos?epoca_id=139&equipa_id=2254&tpstats=club) includes 19 Paulista games and eight Copa do Brasil games. Exclude the [suspension against Grêmio](https://ge.globo.com/futebol/copa-do-brasil/noticia/2010/05/em-jogo-espetacular-gremio-bate-o-santos-de-virada-e-esta-perto-da-final.html). For 2011 use [CBF's dates](https://www.cbf.com.br/futebol-brasileiro/atletas/campeonato-brasileiro/serie-a/2011/292791) for the four-goal match on 29 October and [Atlético-GO on 17 November](https://ge.globo.com/jogo/brasileirao2011/17-11-2011/santos-atletico-go.html). Both differ from the season index.

### Vinícius Júnior

[Flaestatística](https://flaestatistica.com.br/jogadores/v/vinicius_junior) lists 70 matches. Remove the 7 April 2018 friendly with Atlético Goianiense. Retain Primeira Liga and the Rio state competitions. Check [league goals](https://fbref.com/en/players/7111d552/goallogs/dom_lg) and the [2017](https://en.wikipedia.org/wiki/2017_CR_Flamengo_season) and [2018](https://en.wikipedia.org/wiki/2018_CR_Flamengo_season) campaign records. The result is 69 games and 14 goals before Real Madrid. Use [Soccerbase](https://www.soccerbase.com/players/player.sd?player_id=114115&season_id=151) for Real Madrid from 2018/19 through 2021/22; exclude [Castilla](https://en.wikipedia.org/wiki/Vin%C3%ADcius_J%C3%BAnior#Career_statistics).

### Erling Haaland

Check the [Norwegian federation profile](https://www.fotball.no/fotballdata/person/profil/?fiksId=4166302&underside=statistikk) against [Bryne's 2016 match sheets](https://www.fotball.no/fotballdata/turnering/hjem/?fiksId=148154) for rounds 7–13, 16–18, 20, 25 and 27–30. The first 50 dates also agree with [GOAT Database](https://goatdatabase.com/player/erling-haaland). Exclude Bryne 2 and Molde 2.

Supplement [Soccerbase](https://www.soccerbase.com/players/player.sd?player_id=101493&season_id=150) with all six [Molde cup ties](https://en.wikipedia.org/wiki/2017_Molde_FK_season#Norwegian_Cup), five [Europa League qualifying appearances](https://fbref.com/en/players/1f44ac21/matchlogs/2018-2019/c19/summary/Erling-Haaland-Match-Logs) and the Austrian Cup in [2018/19](https://www.zerozero.pt/jogador/erling-haaland/512741/jogos?competicao_id=1074&epoca_id=148) and [2019/20](https://www.zerozero.pt/jogador/erling-haaland/512741/jogos?competicao_id=1074&epoca_id=149). Split [2019/20](https://en.wikipedia.org/wiki/Erling_Haaland#Career_statistics) between Salzburg and Borussia Dortmund. End with Manchester City's 2022/23 season.

### Jude Bellingham

Use [Birmingham City](https://www.soccerbase.com/players/player.sd?player_id=123255&season_id=152), [Borussia Dortmund](https://www.soccerbase.com/players/player.sd?player_id=123255&season_id=153) and [Real Madrid](https://www.soccerbase.com/players/player.sd?player_id=123255&season_id=156) from 2019/20 through 2023/24. The [club totals](https://en.wikipedia.org/wiki/Jude_Bellingham#Career_statistics) are 44/4, 132/24 and 42/23 (appearances/goals).

## Updating

Append only continuous coverage. Check the debut, last appearance and competition totals, reconcile missing cup ties, then update `through` and the independent season checks in [starClubArchive.test.ts](../src/app/lib/starClubArchive.test.ts). Run `node --test --experimental-strip-types src/app/lib/starClubArchive.test.ts`.
