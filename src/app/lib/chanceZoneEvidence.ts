import anatomy from '../../../scripts/backfills/assist-anatomy.json' with { type: 'json' };

export const lanes = ['left', 'middle', 'right'] as const;
export type Lane = typeof lanes[number];
type Source = { source: string; url: string };
type End = { lane: Lane } & Source;
type Evidence = { from?: End; to?: End };
const reviewed = new Map(anatomy.events.map(e => [e.id + ':' + e.link, e]));

function report(lane: Lane, source: string, url: string): End {
  return { lane, source, url };
}

function existing(key: string, lane: Lane): End | undefined {
  const credit = reviewed.get(key);
  return credit?.url && credit.source ? report(lane, credit.source, credit.url) : undefined;
}

// Coarse lanes in the direction of attack, never invented points. Record the
// pass, not a winger's starting position, kicking foot or a shooter's location.
// A first contact at the near/far post is relative to the documented flank.
// Missing endpoints stay absent. Each side links to its own evidence.
export const laneReports: ReadonlyMap<string, Evidence> = new Map<string, Evidence>([
  ['131:goal:41213544', {
    from: report('right', 'Mundo Deportivo', 'https://www.mundodeportivo.com/futbol/fc-barcelona/20230827/1002058951/lamine-yamal-confirma-apuesta-xavi.html'),
    to: report('left', 'Mundo Deportivo', 'https://www.mundodeportivo.com/futbol/fc-barcelona/20230827/1002058951/lamine-yamal-confirma-apuesta-xavi.html'),
  }],
  ['154:goal:42070889', { // Yamal comes inside before the pass; Torres meets it down the middle.
    from: report('middle', 'Foot Direct', 'https://www.foot-direct.com/live/209544158086370394-antwerp-vs-barcelone'),
    to: report('middle', 'Sporting News', 'https://www.sportingnews.com/us/soccer/news/royal-antwerp-barcelona-score-result-champions-league/9c74e263b5a7eedfa5e590d0'),
  }],
  ['160:goal:42257507', { // 91:20: Yamal releases from the right in his own half. Torres receives centrally, then drifts right.
    from: report('right', 'LaLiga', 'https://www.youtube.com/watch?v=JCbHKQCkRpU&t=167s'),
    to: report('middle', 'ФНК', 'https://www.football.kulichki.net/trans/2024/21312.htm'),
  }],
  ['166:goal:42454093', { // Lewandowski receives at the penalty arc before shooting.
    from: report('right', 'Mundo Deportivo', 'https://www.mundodeportivo.com/futbol/fc-barcelona/20240217/1002192489/lewandowski-derriba-muro-celta-golazo.html'),
    to: report('middle', 'Cadena SER', 'https://cadenaser.com/nacional/2024/02/17/lewandowski-le-da-la-victoria-al-barca-in-extremis-de-penalti-cadena-ser/?primarySection=%2Fdeportes%2Ffutbol'),
  }],
  ['173:goal:42751066', { // Olmo receives on the right edge of the box before beating Beraldo.
    from: report('right', 'oGol', 'https://www.ogol.com.br/noticias/brilho-de-joia-polemicas-e-emocao-no-fim-brasil-e-espanha-empatam-no-bernabeu/604538'),
    to: report('right', 'Sportbox', 'https://news.sportbox.ru/Vidy_sporta/Futbol/stats/turnir_20291/game_1380885302'),
  }],
  ['177:goal:42928869', {
    from: report('right', 'Onda Cero', 'https://www.ondacero.es/deportes/futbol/directo-barcelona-psg-cuartos-final-champions-league-vivo_20240416661eb850c0b95c0001fd0664.html'),
    to: existing('177:goal:42928869', 'right'), // Raphinha meets it at the near post.
  }],
  ['180:goal:43066176', { // 02:32: Christensen controls to the attacking right of the penalty arc before volleying.
    from: report('right', 'Foot Direct', 'https://www.foot-direct.com/live/8691133002954991618-girona-vs-barcelone'),
    to: report('right', 'LaLiga', 'https://www.youtube.com/watch?v=FXXuly6uxqM&t=18s'),
  }],
  ['183:goal:43188142', {
    from: existing('183:goal:43188142', 'right'),
    to: report('left', 'Relevo', 'https://www.relevo.com/futbol/liga-primera/historia-lewandowski-lamine-fotografias-explican-20240523100924-nt.html'), // Lewandowski at the far post.
  }],
  ['185:goal:43279977', {
    from: report('right', 'Championat', 'https://www.championat.com/football/_russia/tournament/5868/match/1170238/'),
    to: report('left', 'Between The Posts', 'https://betweentheposts.net/luis-de-la-fuente-and-the-final-furlong/'),
  }],
  ['185:goal:43280373', {
    to: report('right', 'AS', 'https://as.com/futbol/seleccion/espana-irlanda-del-norte-en-directo-amistoso-internacional-hoy-en-vivo-n/'),
    from: report('right', 'AS', 'https://as.com/resultados/futbol/amistosos/2023/directo/amistosos_a_1_475642/'),
  }],
  ['186:goal:43303567', {
    from: report('right', 'Opta Analyst', 'https://theanalyst.com/articles/spain-vs-croatia-stats-euro-2024-live'),
    to: report('right', 'Noticias Caracol', 'https://www.noticiascaracol.com/golcaracol/espana-respondio-cb20'),
  }],
  ['189:goal:43363148', {
    from: report('right', 'BeSoccer', 'https://www.besoccer.com/new/spain-v-georgia-as-it-happened-1321557'),
    to: report('left', 'BeSoccer', 'https://www.besoccer.com/new/spain-v-georgia-as-it-happened-1321557'), // Ruiz heads in at the far post.
  }],
  ['190:goal:43374087', {
    from: report('right', 'RFEF', 'https://rfef.es/es/noticias/cronica-alemania-espana-cuartos-de-final-eurocopa-2024'),
    to: report('middle', 'Barça Blaugranes', 'https://www.barcablaugranes.com/2024/7/5/24192779/barcelona-lamine-yamal-pedri-ferran-torres-ilkay-gundogan-spain-german-euro-2024-match-report'),
  }],
  ['192:goal:43404208', {
    from: existing('192:goal:43404208', 'right'),
    to: report('left', 'UEFA', 'https://editorial.uefa.com/resources/028f-1b6f7f14a391-e1beafb781cc-1000/euro2024_mini-tech-report_v7.pdf#page=4'),
  }],
  ['193:goal:43570082', {
    from: report('right', 'Barça Blaugranes', 'https://www.barcablaugranes.com/2024/8/17/24222063/valencia-barcelona-live-stream-lineups-kickoff-time-tv-channel-how-to-watch-la-liga-online'),
    to: report('left', 'FC Barcelona', 'https://www.fcbarcelona.com/en/news/4086720/lewandowski-scores-first-goal-of-league-season/amp'),
  }],
  ['195:goal:43639712', { // 81:32: Olmo's first touch is in the attacking right channel.
    from: report('right', 'El Diario', 'https://eldiariony.com/2024/08/27/fc-barcelona-mantiene-arranque-perfecto-gracias-a-su-fichaje-estrella-dani-olmo/'),
    to: report('right', 'LaLiga', 'https://www.youtube.com/watch?v=O9OtMU4xQAQ&t=140s'),
  }],
  ['196:goal:43656143', { // 2–0, 23:29: #19 carries in from the touchline and releases from the right.
    from: report('right', 'Opta via AS', 'https://asmedia.epimg.net/les/20240901/95cc4d17b31832ae858d6b8d3522755e/f2172fb5cb4b0ceeec027726beedb1f2_720.jpeg'),
    to: report('middle', 'Mundo Deportivo', 'https://www.mundodeportivo.com/futbol/fc-barcelona/20240831/1002304653/barcelona-real-valladolid-directo-laliga-ea-sports-jornada-4.html'),
  }],
  ['196:goal:43657927', { // Counter through the middle for Raphinha's third, not the earlier assist to Lewandowski.
    from: report('middle', 'L’Équipe', 'https://www.lequipe.fr/Football/match-direct/championnat-d-espagne/2024-2025/fc-barcelone-valladolid-live/657314'),
    to: report('middle', 'Opta via AS', 'https://asmedia.epimg.net/les/20240901/95cc4d17b31832ae858d6b8d3522755e/4dbf45ea303f403896b4b9ac40c536b7_720.jpeg'),
  }],
  ['198:goal:43712747', {
    from: report('right', 'Europa Press', 'https://www.europapress.es/deportes/futbol-00162/noticia-espana-golea-inferioridad-chaparron-suiza-20240908225445.html'),
    to: report('left', 'El País', 'https://elpais.com/deportes/futbol/2024-09-08/fabian-ilumina-la-resistencia-de-espana-ante-suiza.html'),
  }],
  ['201:goal:43824683', {
    from: report('right', 'El País', 'https://elpais.com/deportes/futbol/2024-09-24/lamine-yamal-ya-figura-entre-los-celebres-del-barcelona-por-su-ultima-genialidad-en-villarreal.html?outputType=amp'),
    to: report('left', 'El País', 'https://elpais.com/deportes/futbol/2024-09-24/lamine-yamal-ya-figura-entre-los-celebres-del-barcelona-por-su-ultima-genialidad-en-villarreal.html?outputType=amp'),
  }],
  ['207:goal:44026234', {
    from: report('right', 'El País', 'https://elpais.com/deportes/futbol/2024-10-20/barcelona-sevilla-en-directo-el-partido-de-laliga-en-vivo.html'),
    // Eurosport confirms the first-time contact after Koundé lets it through: https://www.eurosport.es/futbol/la-liga/2024-2025/live-barcelona-sevilla_mtc1524114/live-commentary.shtml?page=2
    to: report('middle', 'Líbero', 'https://libero.pe/futbol-internacional/liga-espanola/2024/10/19/barcelona-vs-sevilla-en-vivo-laliga-via-directv-sports-movistar-plus-dgo-online-gratis-internet-cuando-juega-horario-canal-pronostico-estadisticas-donde-ver-partido-hoy-en-directo-lbev-1760202'),
  }],
  ['208:goal:44044435', {
    from: report('right', 'FC Bayern', 'https://fcbayern.com/es/noticias/matchreports/2024/10/cronica-champions-league-fc-barcelona-fc-bayern'),
    to: report('left', 'La Hinchada', 'https://www.lahinchada.com.pe/el-reto-de-raphinha-en-el-barca-tiene-una-cifra-de-otro-tiempo-los-50-goles-de-messi/'), // Chest control before the run.
  }],
  ['210:goal:44133135', {
    to: report('right', 'BeSoccer', 'https://es.besoccer.com/noticia/cronica-barcelona-espanyol-primera-division-24-25-1336472'),
    from: report('right', 'Cadena SER', 'https://cadenaser.com/nacional/2024/11/03/el-barca-resuelve-el-derbi-catalan-en-media-hora-cadena-ser/'),
  }],
  ['213:goal:44332699', {
    from: report('right', 'FC Barcelona', 'https://www.fcbarcelona.es/es/futbol/primer-equipo/noticias/4180235/mallorca-barca-demonio-azulgrana-1-5'),
    to: report('left', 'RPP', 'https://rpp.pe/futbol/futbol-mundial/barcelona-vs-mallorca-en-vivo-y-directo-a-que-hora-juegan-y-donde-ver-jornada-19-laliga-por-tv-directo-via-espn-gratis-partidos-de-hoy-noticia-1601906'), // First-time finish at the far post.
  }],
  ['214:goal:44356448', {
    from: report('right', 'AS', 'https://chile.as.com/resultados/futbol/primera/2024_2025/directo/regular_a_16_480549/'),
    to: report('middle', 'Championat', 'https://www.championat.com/football/_spain/tournament/6014/match/1178028/'),
  }],
  ['215:goal:44390604', {
    to: report('right', 'TNT Sports', 'https://www.tntsports.co.uk/football/champions-league/2024-2025/borussia-dortmund-v-barcelona-uefa-champions-league-live_sto10416122/story.shtml'),
    from: report('right', 'ElDesmarque', 'https://www.eldesmarque.com/futbol/champions-league/20241211/borussia-dortmund-fc-barcelona-champions-league-directo-goles-mejores-jugadas-ultima-hora-d1rect0_18_017202063.html'),
  }],
  ['219:goal:44517690', { // 2–0: #23 receives the return to the right of the six-yard box before moving inside.
    from: report('right', 'Foot Mercato', 'https://www.footmercato.net/a8408356538911953612-coupe-du-roi-le-barca-dun-grand-lamine-yamal-gifle-le-betis'),
    to: report('right', 'Opta via AS', 'https://asmedia.epimg.net/les/20250115/01a3b571ae4d3839828034e9dbd16eb9/d9480d462de2d833121a6a0bc2990a71_720.png'),
  }],
  ['222:goal:44581075', {
    from: report('right', 'La Razón', 'https://www.larazon.es/deportes/futbol/barcelona-valencia-directo-hoy-partido-jornada-21-laliga-sports-vivo_20250126679234a71236b60001623405.html?outputType=amp'),
    to: report('middle', 'El País', 'https://elpais.com/deportes/futbol/2025-01-26/barcelona-valencia-en-directo-el-partido-de-laliga-en-vivo.html'), // De Jong controls the cross at the penalty spot.
  }],
  ['228:goal:44749759', {
    from: existing('228:goal:44749759', 'right'),
    to: report('middle', 'Cadena SER', 'https://cadenaser.com/nacional/2025/02/22/las-palmas-fc-barcelona-en-directo-jornada-25-de-laliga-hoy-en-vivo-cadena-ser/'),
  }],
  ['229:goal:44770255', {
    from: report('right', 'RTVE', 'https://www.rtve.es/play/videos/copa-del-rey/barcelona-atletico-copa-del-rey-gol-lewandowski-pase-lamine-yamal/16466111/'),
    to: report('left', 'AS', 'https://mexico.as.com/resultados/futbol/copa_del_rey/2024_2025/directo/semifinal_a_1_520640/'), // Far-post tap-in.
  }],
  ['232:goal:44854712', { // Raphinha meets the attempted shot at the far post.
    from: report('right', 'Europa Press', 'https://www.europapress.es/deportes/futbol-00162/noticia-barca-cuartos-exhibicion-mirando-cielo-20250311204607.html'),
    to: report('left', 'Onda Cero', 'https://www.ondacero.es/deportes/futbol/directo-barca-benfica-vivo-octavos-final-champions-league_2025031167d06d67bd6bf000014f2915.html'),
  }],
  ['238:goal:44977791', {
    from: report('right', 'AS', 'https://as.com/futbol/copa_del_rey/polemica-analisis-y-reacciones-en-directo-atletico-barcelona-de-copa-del-rey-en-vivo-n/'),
    to: report('right', 'Sportschau', 'https://www.sportschau.de/fussball/barcelona-ringt-atletico-nieder-und-folgt-real-ins-finale,copa-del-rey-178.html'),
  }],
  ['243:goal:45097429', {
    from: report('right', 'Sports Mole', 'https://www.sportsmole.co.uk/football/barcelona/race-for-the-la-liga-title/result/raphinha-remontada-barca-comeback-to-beat-celta-as-la-liga-title-in-sight_570687.html'),
    to: report('left', 'Sports Mole', 'https://www.sportsmole.co.uk/football/barcelona/race-for-the-la-liga-title/result/raphinha-remontada-barca-comeback-to-beat-celta-as-la-liga-title-in-sight_570687.html'),
  }],
  ['245:goal:45148244', {
    from: report('right', '20minutos', 'https://www.20minutos.es/deportes/noticia/5704109/0/barcelona-real-madrid-final-copa-rey-directo-marcador-goleadores-ultima-hora-partido/'),
    to: report('middle', 'TNT Sports', 'https://www.tntsports.co.uk/football/copa-del-rey/2024-2025/live-fc-barcelona-real-madrid_mtc1563564/live-commentary.shtml?page=3'), // Pedri meets the return on the penalty arc.
  }],
  ['245:goal:45149427', { // Torres runs onto the pass down the right before rounding Courtois.
    from: report('right', 'RFEF', 'https://www.youtube.com/watch?v=XaqTIMmxc64&t=279s'),
    to: report('right', 'The Guardian', 'https://www.theguardian.com/football/live/2025/apr/26/barcelona-v-real-madrid-copa-del-rey-final-live?filterKeyEvents=false&page=with%3Ablock-680d57378f08e65b05d1fe89'),
  }],
  ['250:goal:45267551', { // The return to Fermín comes from the right half-space.
    from: report('right', 'Championat', 'https://www.championat.com/football/_spain/tournament/6014/match/1177642/'),
    // Championat confirms a first-time finish; LaLiga locates that contact for the 0–2.
    to: report('middle', 'LaLiga', 'https://www.laliga.com/es-GB/partido/temporada-2024-2025-laliga-ea-sports-rcd-espanyol-fc-barcelona-36'),
  }],
  ['255:goal:45669287', {
    from: report('right', 'beIN SPORTS', 'https://www.beinsports.com/es-us/football/la-liga/articles/-video-el-espectacular-gol-de-lamine-yamal-para-sellar-la-victoria-del-barcelona-contra-el-mallorca-2025-08-16'),
    to: report('left', 'AS', 'https://as.com/futbol/mallorca-barcelona-en-directo-laliga-ea-sports-hoy-en-vivo-n/?omnil=mod_resul'),
  }],
  ['256:goal:45738589', {
    from: existing('256:goal:45738589', 'right'),
    to: existing('256:goal:45738589', 'middle'),
  }],
  ['258:goal:45826185', {
    to: report('middle', 'La Vanguardia', 'https://www.lavanguardia.com/deportes/futbol/20250904/11029785/bulgaria-espana-clasificacion-mundial-2026-df-futbol-partido-hoy-en-directo.amp.html'),
    from: report('right', 'Antena 3', 'https://www.antena3.com/noticias/deportes/futbol/espana-golea-bulgaria-sofia-comienza-buen-pie-camino-mundial-2026_2025090468b9f973ee9f0221df399cfa.html'),
  }],
  ['259:goal:45843401', { // 53rd minute: Yamal behind the penalty spot, Torres arriving on his right.
    from: report('middle', 'Sporx', 'https://www.sporx.com/a-milli-takim-ispanya-ya-farkli-kaybetti-SXHBQ1131400SXQ'),
    to: report('right', 'A Haber', 'https://www.ahaber.com.tr/spor/2025/09/07/bizim-cocuklarda-hedef-ispanya-galibiyeti'),
  }],
  ['259:goal:45843458', { // Merino receives centrally for 0–5, not the preceding pass to Torres.
    from: report('right', 'Championat', 'https://www.championat.com/football/_worldcup/tournament/6308/match/1220298/'),
    to: report('middle', 'Foot Direct', 'https://www.foot-direct.com/live/82889446661514670-turquie-vs-espagne'),
  }],
  ['260:goal:46012990', { // Lewandowski meets the cross at the back post.
    from: existing('260:goal:46012990', 'right'),
    to: report('left', 'Sports Mole', 'https://www.sportsmole.co.uk/football/barcelona/race-for-the-la-liga-title/result/yamals-lewandowski-linkup-teenager-provides-winning-assist-against-sociedad_582509.html'),
  }],
  ['262:goal:46163289', {
    from: existing('262:goal:46163289', 'right'),
    to: report('middle', 'Sport Bild', 'https://m.sportdaten.sportbild.bild.de/fussball/la-liga/ma11223113/fc-barcelona_girona-fc/liveticker/'),
  }],
  ['263:goal:46199095', { // 06:04–06:05: keeper challenge, then Fermín controls on the right before moving inside.
    from: report('right', 'FC Barcelona', 'https://www.youtube.com/watch?v=J6Nls0T_spE&t=12s'),
    to: report('right', 'FC Barcelona', 'https://www.youtube.com/watch?v=J6Nls0T_spE&t=13s'),
  }],
  ['268:goal:46436843', {
    from: report('right', 'Sports Illustrated', 'https://www.si.com/soccer/barcelona-player-ratings-vs-athletic-club-camp-nou-return-turns-out-special/app/'),
    to: report('left', 'Sports Illustrated', 'https://www.si.com/soccer/barcelona-player-ratings-vs-athletic-club-camp-nou-return-turns-out-special/app/'),
  }],
  ['268:goal:46439131', { // Break through the centre circle to Torres up the middle for 4–0.
    from: report('middle', 'Foot Direct', 'https://www.foot-direct.com/live/5146133611633477773-barcelone-vs-athletic-bilbao'),
    to: report('middle', 'Foot Direct', 'https://www.foot-direct.com/live/5146133611633477773-barcelone-vs-athletic-bilbao'),
  }],
  ['270:goal:46490461', { // Olmo finds Yamal on the right for the return pass in added time.
    from: report('right', 'Foot Direct', 'https://www.foot-direct.com/live/3064571804984133211-barcelone-vs-alaves'),
    // Olmo receives centrally before entering the box: https://www.ttplus.cn/publish/app/data/2025/11/29/574546/os_news.html
    to: report('middle', 'Championat', 'https://www.championat.com/football/_spain/tournament/6636/match/1257220/'),
  }],
  ['274:goal:46569811', { // Short corner at 53′, not Rashford's 50′ cross. Koundé meets Yamal's ball at the back post.
    from: report('left', 'FC Barcelona', 'https://www.fcbarcelona.com/en/news/4417064/fc-barcelona-2-1-eintracht-frankfurt-kounde-crowns-comeback/amp'),
    to: report('right', 'Bundesliga', 'https://www.bundesliga.com/en/bundesliga/news/barcelona-eintracht-frankfurt-live-champions-league-preview-lamine-yamal-lewandowski-35046'),
  }],
  ['276:goal:46612861', { // Yamal moves inside from the right before releasing Rashford.
    from: report('middle', 'FC Barcelona', 'https://www.fcbarcelona.fr/fr/actualites/4420691/guadalajara-fc-barcelone-premier-obstacle-franchi-0-2/amp'),
    to: report('left', 'Sports.ru', 'https://www.sports.ru/football/match/barcelona-vs-deportivo-guadalajara/'),
  }],
  ['282:goal:46795090', {
    from: report('right', 'Sports Illustrated', 'https://www.si.com/es-us/futbol/la-real-sociedad-derrota-al-barcelona-y-le-corta-racha-de-11-triunfos-consecutivos'),
    to: report('left', 'Estadio Deportivo', 'https://www.estadiodeportivo.com/futbol/primera-division/remiro-real-var-frenan-racha-del-barcelona-anoeta-20260118-527011.html'),
  }],
  ['284:goal:46859720', { // Copenhagen equaliser: right-side break, square to Lewandowski in the middle.
    from: report('right', 'ESPN', 'https://www.espn.com.ec/futbol/champions-league/nota/_/id/16240730/barcelona-vs-copenhague-fase-liga-fecha-8-champions-league-equipo-fecha-hora-tv-en-vivo'),
    to: report('middle', 'FC Barcelona', 'https://www.fcbarcelona.fr/fr/football/equipe-premiere/actualites/4440955/fc-barcelone-copenhague-direction-le-grand-8-4-1'),
  }],
  ['290:goal:47054141', { // 80:19: Fermín receives the short corner outside the right corner of the box, then carries inside.
    from: report('right', 'SportyTrader', 'https://www.sportytrader.com/es/resultados-vivo/barcelona-levante-7687544/'),
    to: report('right', 'LaLiga', 'https://www.youtube.com/watch?v=PQknN4hvJd0&t=110s'),
  }],
  ['292:goal:47127941', {
    from: report('right', 'Coaches’ Voice', 'https://es.coachesvoice.com/cv/analisis-tactico-el-atletico-de-madrid-sobrevive-al-intento-de-remontada-del-barcelona-3-0/'),
    to: report('left', 'Mundo Deportivo', 'https://www.mundodeportivo.com/futbol/fc-barcelona/20260303/1004137297/barcelona-atletico-madrid-directo-copa-rey-futbol.html'), // Second post.
  }],
  ['297:goal:47246186', {
    from: report('left', 'The Guardian', 'https://www.theguardian.com/football/live/2026/mar/18/barcelona-v-newcastle-champions-league-last-16-second-leg-live'),
    to: report('middle', 'Championat', 'https://www.championat.com/football/_ucl/tournament/6560/match/1302906/'),
  }],
  ['304:goal:47426039', { // Opening corner, not the second goal in transition.
    from: report('right', 'Reuters · CNA', 'https://www.channelnewsasia.com/sport/barca-beat-espanyol-4-1-move-nine-points-clear-in-laliga-6051051'),
    to: report('left', 'AS', 'https://as.com/futbol/primera/barcelona-espanyol-en-directo-laliga-ea-sports-hoy-en-vivo-f202604-d/'),
  }],
  ['304:goal:47426184', { // Second goal: Torres meets the outside-foot pass on the right of the box.
    from: report('right', 'La Razón', 'https://www.larazon.es/deportes/futbol/barca-espanyol-directo-hoy-jornada-31-laliga-sport_2026041169d8d59db7e0a27eb992aa54.html'),
    to: report('right', 'BeSoccer', 'https://fr.besoccer.com/info/compositions-officielles-fc-barcelone-espanyol-suivez-direct-sur-besoccer-1403894'),
  }],
  ['319:goal:52125195', { // Raphinha gets to the central return before beating two defenders for the opener.
    from: existing('319:goal:52125195', 'right'),
    to: report('middle', 'Euro-Football', 'https://www.euro-football.ru/article/45/1006307125_barselona_tretiy_raz_podryad_svodila_sopernika_v_pyaterochku_na_starte_ligi_chempionov_dostalos_feyenoordu'),
  }],
  ['319:goal:52129177', { // Jesus meets the cross at the near post.
    from: report('right', 'AS', 'https://as.com/futbol/champions/barcelona-feyenoord-hoy-en-directo-fase-liga-de-la-champions-en-vivo-f202609-d/'),
    to: report('right', 'El País', 'https://elpais.com/deportes/futbol/2026-09-09/barcelona-feyenoord-en-directo-el-partido-de-la-champions-league-en-vivo.html'),
  }],
  ['324:goal:52510309', {
    from: report('right', 'Eurosport', 'https://www.eurosport.fr/football/la-liga/2026-2027/live-fc-barcelone-real-racing-club_mtc21891327/live-commentary.shtml?page=4'),
    to: existing('324:goal:52510309', 'left'),
  }],
  ['324:goal:52521100', {
    from: existing('324:goal:52521100', 'middle'),
    to: existing('324:goal:52521100', 'left'),
  }],
  ['325:goal:52649813', {
    to: report('right', 'Sofascore', 'https://www.sofascore.com/es/news/hat-trick-de-raphinha-impulsa-al-barcelona-frente-al-sevilla-en-laliga'),
    from: report('right', 'Mundo Deportivo', 'https://www.mundodeportivo.com/futbol/fc-barcelona/20260919/1004227321/sevilla-barcelona-directo-hoy-laliga-ea-sports-futbol.html'),
  }],
  ['325:goal:52652823', { // Raphinha's central run for 1–3, not the earlier header.
    from: report('right', 'LaLiga', 'https://www.youtube.com/watch?v=ZJom79fRhv0&t=135s'),
    to: report('middle', 'Championat', 'https://www.championat.com/football/_spain/tournament/7144/match/1323032/'),
  }],
  ['327:goal:53022403', {
    from: report('left', 'HRT', 'https://sport.hrt.hr/hrvatski-nogomet/vatreni-na-testu-kod-furije-cekaju-se-sluzbeni-sastavi-12932142'),
    to: report('middle', 'El Nacional', 'https://www.elnacional.cat/es/deportes/lamine-yamal-estelar-lidera-victoria-espana-croacia-nations-league_1702612_102.html'),
  }],
  ['330:goal:53406813', {
    from: report('right', 'GOAL', 'https://www.goal.com/en-za/lists/camp-nou-without-mercy-barcelona-s-train-crushes-getafe-with-minimal-effort/blt324e4766e5d3921c'),
    to: report('left', 'Mundo Deportivo', 'https://www.mundodeportivo.com/futbol/fc-barcelona/20261010/1004235785/barcelona-getafe-directo-laliga-ea-sports-futbol-partido-barca-primera-division.html'),
  }],
  ['331:goal:53604846', { // Fermín meets the cross at the penalty spot.
    from: report('right', 'Galatasaray', 'https://www.galatasaray.org/haber/futbol/sampiyonlar-ligi/galatasaray-1-4-barcelona/61129'),
    to: report('middle', 'El País', 'https://elpais.com/deportes/futbol/2026-10-13/galatasaray-barcelona-en-directo-el-partido-de-la-champions-league-en-vivo.html'),
  }],
  ['331:goal:53605549', {
    from: existing('331:goal:53605549', 'right'),
    to: existing('331:goal:53605549', 'right'),
  }],
  ['332:goal:53812247', { // Fermín releases Yamal on the right for the 1–3 cutback, not the preceding offside volley.
    from: report('right', 'FC Barcelona', 'https://www.fcbarcelona.com/en/football/first-team/news/4593638/betis-2-5-fc-barcelona-the-dream-start-continues'),
    to: report('middle', 'La Vanguardia', 'https://www.lavanguardia.com/deportes/futbol/20261017/11661322/betis-barcelona-laliga-ea-sports-partido-futbol-hoy-en-directo.html'),
  }],
  ['335:goal:54593225', { // Raphinha finds Yamal on the right; he plays in Fermín on the same side for 2–0.
    from: report('right', 'Championat', 'https://www.championat.com/football/_spain/tournament/7144/match/1322962/'),
    to: existing('335:goal:54593225', 'right'),
  }],
  ['337:goal:55129628', { // Fermín meets the right-wing pass at the near post for 1–2.
    from: report('right', 'RTVE', 'https://www.rtve.es/deportes/20261108/atletico-madrid-barcelona-directo-hoy-partido-liga-resumen-resultado-goles/17301721.shtml'),
    to: report('right', '20minutos', 'https://www.20minutos.es/deportes/futbol/atletico-madrid-barcelona-directo-resultado-goles-ultima-hora-jornada-12-laliga_7058681_6.html'),
  }],
  ['338:goal:55539809', { // The equaliser for 2–2.
    from: report('right', 'Mundo Deportivo', 'https://www.mundodeportivo.com/futbol/fc-barcelona/20261122/1004254116/gerard-martin-fermin-igualan-partido-dos-golazos-tres-minutos.html'),
    // First-time left-foot finish, not the earlier right-foot save: https://es.besoccer.com/partido/barcelona/villarreal/202724655/livescore
    to: report('middle', 'LaLiga', 'https://www.laliga.com/en-US/match/temporada-2026-2027-laliga-ea-sports-fc-barcelona-villarreal-cf-13'),
  }],
  ['320:goal:55308651', { // Williams meets the cross at the far post; it goes in off the near post.
    from: report('left', 'The Guardian', 'https://www.theguardian.com/football/live/2026/nov/15/spain-v-england-nations-league-live'),
    to: report('right', '20minutos', 'https://www.20minutos.es/deportes/futbol/espana-inglaterra-nations-league-directo-marcador-goles-ultima-hora-jornada-6_7061362_6.html'),
  }],
  ['321:goal:55882439', { // 50th minute header, not the stoppage-time finish.
    from: report('right', 'beIN SPORTS', 'https://www.beinsports.com/en-au/football/laliga/articles-video/raphinha-hat-trick-completes-barcelona-rout-2026-11-29'),
    to: report('left', 'La Voz de Galicia', 'https://www.lavozdegalicia.es/noticia/torremarathon/2026/11/29/lamine-yamal-sofoca-rebeldia-depor-ante-barcelona-1-5/00031795972404505103498.htm'),
  }],
  ['321:goal:55885527', { // 90:37: Raphinha meets the low ball first time between the posts inside the six-yard box.
    from: existing('321:goal:55885527', 'left'),
    to: report('middle', 'LaLiga', 'https://www.youtube.com/watch?v=vs2MdiqjJkM&t=168s'),
  }],
]);
