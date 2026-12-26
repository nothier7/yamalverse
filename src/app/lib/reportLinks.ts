import { extraRoutes, type ExtraLanguage } from './extraRoutes.ts';

const names = {
  fr: { stats: 'Analyses', big: 'Grands matchs', chart: 'Lamine en haut à droite', trio: 'Yamal, Messi et CR7' },
  pt: { stats: 'Análises', big: 'Grandes jogos', chart: 'Lamine no canto superior direito', trio: 'Yamal, Messi e CR7' },
  ca: { stats: 'Anàlisi', big: 'Grans partits', chart: 'Lamine a dalt a la dreta', trio: 'Yamal, Messi i CR7' },
};

export function reportLinks(lang: ExtraLanguage) {
  const text = names[lang];
  return {
    label: text.stats,
    items: [
      { label: text.big, href: extraRoutes['/big-games'][lang] },
      { label: text.chart, href: extraRoutes['/top-right-lamine'][lang] },
      { label: text.trio, href: extraRoutes['/yamal-vs-messi-vs-ronaldo'][lang] },
      { label: 'Yamal vs Messi', href: extraRoutes['/yamal-vs-messi'][lang] },
      { label: 'Yamal vs Ronaldo', href: extraRoutes['/yamal-vs-ronaldo'][lang] },
    ],
  };
}
