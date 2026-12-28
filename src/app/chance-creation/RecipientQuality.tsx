import type { ChanceCreationReport } from '../lib/chanceCreation';
import { teamName } from '../lib/footballNames';
import { summarizeRecipientQuality, type QualityGroup } from '../lib/recipientQuality';
import type { SiteLanguage } from '../lib/siteLanguages';
import { chanceLabels } from './labels';
import { metric } from './recipientFinishingLabels';
import { qualityLabels } from './recipientQualityLabels';
import QualityTimeline from './QualityTimeline';

function Performance({ group, locale }: { group: QualityGroup; locale: SiteLanguage }) {
  const t = qualityLabels[locale], c = chanceLabels[locale];
  const format = (n: number, signed = false) => metric(n, locale, signed);
  const scale = Math.max(0.01, ...group.periods.map(p => p.perShot ?? 0));
  return <section className="mt-5 border-t border-white/15 pt-4" aria-label={group.model}>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h3 className="text-lg font-semibold">{group.model}</h3>
      <dl className="grid w-full grid-cols-3 gap-3 text-xs text-slate-300 sm:flex sm:w-auto sm:gap-6">
        {[[t.games, group.games], [t.shots, group.shots], [t.perShot, group.perShot === null ? '—' : format(group.perShot)],
          ['xG', format(group.xg)], [c.goals, group.goals], [c.goals + ' − xG', format(group.difference, true)]].map(([label, value]) =>
          <div key={label}><dt>{label}</dt><dd className="text-lg font-semibold text-white sm:text-xl">{value}</dd></div>)}
      </dl>
    </div>
    <div className="mt-4 grid gap-x-8 gap-y-4 lg:grid-cols-[1.3fr_1fr]">
      <QualityTimeline locale={locale} series={group.series} />
      <div className="min-w-0 border-white/10 max-lg:border-t max-lg:pt-4 lg:border-l lg:pl-6">
        <h4 className="text-sm font-medium">{t.periods}</h4>
        <table className="mt-3 w-full text-right text-xs tabular-nums sm:text-sm">
          <caption className="sr-only">{group.model + ' · ' + t.periods}</caption>
          <thead className="text-xs text-slate-300">
            <tr className="border-b border-white/15 [&>th]:pb-2 [&>th]:font-medium">
              <th className="text-left" scope="col">{c.team}</th>
              <th scope="col">{t.games}</th>
              <th scope="col">{t.shots}</th>
              <th scope="col">{c.goals}</th>
              <th scope="col">xG</th>
              <th scope="col">{t.perShot}</th>
            </tr>
          </thead>
          <tbody>
            {group.periods.map(p => <tr key={p.team + p.label} className="border-b border-white/10 last:border-0">
              <th scope="row" className="py-2 text-left font-medium">
                {p.label}<span className="block text-[11px] font-normal text-slate-300">{teamName(p.team, locale)}</span>
              </th>
              <td>{p.games}</td><td>{p.shots}</td><td>{p.goals}</td><td>{format(p.xg)}</td>
              <td className="pl-2 font-medium text-teal-200">
                {p.perShot === null ? '—' : <>{format(p.perShot)}
                  <span className="mt-1 block h-1 overflow-hidden rounded-full bg-white/10" aria-hidden>
                    <span className="block h-full rounded-full bg-teal-300" style={{ width: 100 * p.perShot / scale + '%' }} />
                  </span>
                </>}
              </td>
            </tr>)}
          </tbody>
        </table>
      </div>
    </div>
  </section>;
}

export default function RecipientQuality({ report, locale }: { report: ChanceCreationReport; locale: SiteLanguage }) {
  const { groups, excluded } = summarizeRecipientQuality(report);
  const t = qualityLabels[locale];
  return <div className="mt-4">
    <p className="max-w-3xl text-sm leading-relaxed text-slate-300">{t.method}</p>
    {excluded > 0 && <p className="mt-1 text-xs text-amber-200">{t.excluded}: {excluded}</p>}
    {groups.some(g => g.shots) ? groups.map(g => g.shots
      ? <Performance key={g.model} group={g} locale={locale} />
      : <p key={g.model} className="mt-5 border-t border-white/15 pt-4 text-sm text-slate-300">
        {g.model} · {t.games}: {g.games} · {t.shots}: 0
      </p>) : <p role="status" className="mt-3 text-sm">{t.none}</p>}
  </div>;
}
