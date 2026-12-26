import type { fotmobExpected } from '../lib/expectedStats';
import type { presentMatchStats } from '../lib/matchConfidence';
import { languageTag, type SiteLanguage } from '../lib/siteLanguages';
import { statLabels } from '../localizedGames/statLabels';
import { sources } from '../localizedGames/sourceLabels';

const labels = {
  en: {
    title: 'Expected goals and assists', missing: 'Unavailable',
    xg: 'Expected goals (xG)', npxg: 'Non-penalty xG', xa: 'Expected assists (xA)',
    note: 'Estimates can vary by model. Each column shows only the values reported by that source.',
  },
  es: {
    title: 'Goles y asistencias esperados', missing: 'Sin datos',
    xg: 'Goles esperados (xG)', npxg: 'xG sin penaltis', xa: 'Asistencias esperadas (xA)',
    note: 'Las estimaciones pueden variar según el modelo. Cada columna muestra solo los datos de esa fuente.',
  },
  fr: {
    ...statLabels.fr, title: 'Buts et passes décisives attendus',
    note: 'Les estimations peuvent varier selon le modèle. Chaque colonne indique uniquement les valeurs publiées par cette source.',
  },
  pt: {
    ...statLabels.pt, title: 'Gols e assistências esperados',
    note: 'As estimativas podem variar de acordo com o modelo. Cada coluna mostra apenas os valores informados pela respectiva fonte.',
  },
  ca: {
    ...statLabels.ca, title: 'Gols i assistències esperats',
    note: 'Les estimacions poden variar segons el model. Cada columna només mostra les dades publicades per aquella font.',
  },
};

export default function ExpectedStats({ locale, archive, fotmob }: {
  locale: SiteLanguage;
  archive: ReturnType<typeof presentMatchStats>;
  fotmob: ReturnType<typeof fotmobExpected>;
}) {
  const t = labels[locale];
  const decimal = new Intl.NumberFormat(languageTag[locale], { maximumFractionDigits: 2 });
  const value = (n: number | null) => n === null
    ? <><span aria-hidden="true">–</span><span className="sr-only">{t.missing}</span></>
    : decimal.format(n);
  const column = 'w-17 px-1 py-3 text-right text-xs font-semibold sm:w-32 sm:px-4 sm:text-sm';
  return (
    <section className="mt-4 min-w-0 overflow-hidden rounded-xl border border-white/10 bg-slate-950/50">
      <table aria-label={t.title} className="w-full table-fixed text-sm tabular-nums">
        <thead className="bg-white/[0.035] text-white">
          <tr>
            <th scope="col" className="wrap-anywhere px-3 py-3 text-left font-semibold sm:px-4">{t.title}</th>
            <th scope="col" className={column}>{sources[locale].archive}</th>
            {fotmob && <th scope="col" className={column}>FotMob</th>}
          </tr>
        </thead>
        <tbody>
          {(['xg', 'npxg', 'xa'] as const).map(key => (
            <tr key={key} className="border-t border-white/10">
              <th scope="row" className="wrap-anywhere px-3 py-2.5 text-left font-normal text-slate-300 sm:px-4">{t[key]}</th>
              <td className="px-1 text-right font-semibold text-white sm:px-4">{value(archive[key])}</td>
              {fotmob && <td className="px-1 text-right font-semibold text-teal-200 sm:px-4">{value(fotmob[key])}</td>}
            </tr>
          ))}
        </tbody>
      </table>
      {fotmob && <p className="border-t border-white/10 px-3 py-2.5 text-xs leading-5 text-slate-300 sm:px-4">{t.note}</p>}
    </section>
  );
}
