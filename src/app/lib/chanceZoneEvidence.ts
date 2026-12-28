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
  ['177:goal:42928869', {
    from: report('right', 'Onda Cero', 'https://www.ondacero.es/deportes/futbol/directo-barcelona-psg-cuartos-final-champions-league-vivo_20240416661eb850c0b95c0001fd0664.html'),
    to: existing('177:goal:42928869', 'right'), // Raphinha meets it at the near post.
  }],
  ['183:goal:43188142', {
    from: existing('183:goal:43188142', 'right'),
    to: report('left', 'Relevo', 'https://www.relevo.com/futbol/liga-primera/historia-lewandowski-lamine-fotografias-explican-20240523100924-nt.html'), // Lewandowski at the far post.
  }],
  ['185:goal:43280373', {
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
  ['195:goal:43639712', {
    from: report('right', 'El Diario', 'https://eldiariony.com/2024/08/27/fc-barcelona-mantiene-arranque-perfecto-gracias-a-su-fichaje-estrella-dani-olmo/'),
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
  }],
  ['208:goal:44044435', {
    to: report('left', 'La Hinchada', 'https://www.lahinchada.com.pe/el-reto-de-raphinha-en-el-barca-tiene-una-cifra-de-otro-tiempo-los-50-goles-de-messi/'), // Chest control before the run.
  }],
  ['210:goal:44133135', {
    from: report('right', 'Cadena SER', 'https://cadenaser.com/nacional/2024/11/03/el-barca-resuelve-el-derbi-catalan-en-media-hora-cadena-ser/'),
  }],
  ['213:goal:44332699', {
    from: report('right', 'FC Barcelona', 'https://www.fcbarcelona.es/es/futbol/primer-equipo/noticias/4180235/mallorca-barca-demonio-azulgrana-1-5'),
    to: report('left', 'RPP', 'https://rpp.pe/futbol/futbol-mundial/barcelona-vs-mallorca-en-vivo-y-directo-a-que-hora-juegan-y-donde-ver-jornada-19-laliga-por-tv-directo-via-espn-gratis-partidos-de-hoy-noticia-1601906'), // First-time finish at the far post.
  }],
  ['214:goal:44356448', {
    from: report('right', 'AS', 'https://chile.as.com/resultados/futbol/primera/2024_2025/directo/regular_a_16_480549/'),
  }],
  ['215:goal:44390604', {
    from: report('right', 'ElDesmarque', 'https://www.eldesmarque.com/futbol/champions-league/20241211/borussia-dortmund-fc-barcelona-champions-league-directo-goles-mejores-jugadas-ultima-hora-d1rect0_18_017202063.html'),
  }],
  ['222:goal:44581075', {
    from: report('right', 'La Razón', 'https://www.larazon.es/deportes/futbol/barcelona-valencia-directo-hoy-partido-jornada-21-laliga-sports-vivo_20250126679234a71236b60001623405.html?outputType=amp'),
  }],
  ['228:goal:44749759', { from: existing('228:goal:44749759', 'right') }],
  ['229:goal:44770255', {
    from: report('right', 'RTVE', 'https://www.rtve.es/play/videos/copa-del-rey/barcelona-atletico-copa-del-rey-gol-lewandowski-pase-lamine-yamal/16466111/'),
    to: report('left', 'AS', 'https://mexico.as.com/resultados/futbol/copa_del_rey/2024_2025/directo/semifinal_a_1_520640/'), // Far-post tap-in.
  }],
  ['243:goal:45097429', {
    from: report('right', 'Sports Mole', 'https://www.sportsmole.co.uk/football/barcelona/race-for-the-la-liga-title/result/raphinha-remontada-barca-comeback-to-beat-celta-as-la-liga-title-in-sight_570687.html'),
    to: report('left', 'Sports Mole', 'https://www.sportsmole.co.uk/football/barcelona/race-for-the-la-liga-title/result/raphinha-remontada-barca-comeback-to-beat-celta-as-la-liga-title-in-sight_570687.html'),
  }],
  ['245:goal:45148244', {
    from: report('right', '20minutos', 'https://www.20minutos.es/deportes/noticia/5704109/0/barcelona-real-madrid-final-copa-rey-directo-marcador-goleadores-ultima-hora-partido/'),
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
    from: report('right', 'Antena 3', 'https://www.antena3.com/noticias/deportes/futbol/espana-golea-bulgaria-sofia-comienza-buen-pie-camino-mundial-2026_2025090468b9f973ee9f0221df399cfa.html'),
  }],
  ['260:goal:46012990', { from: existing('260:goal:46012990', 'right') }],
  ['262:goal:46163289', { from: existing('262:goal:46163289', 'right') }],
  ['292:goal:47127941', {
    from: report('right', 'Coaches’ Voice', 'https://es.coachesvoice.com/cv/analisis-tactico-el-atletico-de-madrid-sobrevive-al-intento-de-remontada-del-barcelona-3-0/'),
    to: report('left', 'Mundo Deportivo', 'https://www.mundodeportivo.com/futbol/fc-barcelona/20260303/1004137297/barcelona-atletico-madrid-directo-copa-rey-futbol.html'), // Second post.
  }],
  ['319:goal:52125195', { from: existing('319:goal:52125195', 'right') }],
  ['324:goal:52510309', {
    from: report('right', 'Eurosport', 'https://www.eurosport.fr/football/la-liga/2026-2027/live-fc-barcelone-real-racing-club_mtc21891327/live-commentary.shtml?page=4'),
    to: existing('324:goal:52510309', 'left'),
  }],
  ['324:goal:52521100', {
    from: existing('324:goal:52521100', 'middle'),
    to: existing('324:goal:52521100', 'left'),
  }],
  ['331:goal:53605549', {
    from: existing('331:goal:53605549', 'right'),
    to: existing('331:goal:53605549', 'right'),
  }],
  ['335:goal:54593225', { to: existing('335:goal:54593225', 'right') }],
  ['321:goal:55885527', { from: existing('321:goal:55885527', 'left') }],
]);
