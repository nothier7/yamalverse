import Link from 'next/link';
import { filterLink } from './filterLink';
import { chanceCreationPath, type ChanceCreationFilters } from '../lib/chanceCreation';
import { summarizeRecipientFinishing, type FinishingGroup } from '../lib/recipientFinishing';
import type { RecipientShot } from '../lib/recipientShots';
import type { SiteLanguage } from '../lib/siteLanguages';
import { decimal } from '../shooting/labels';
import { chanceLabels } from './labels';
import { finishingLabels, metric } from './recipientFinishingLabels';

type Selection = { locale: SiteLanguage; filters: ChanceCreationFilters };

function tone(value: number) {
  return value > 0 ? 'text-teal-200' : value < 0 ? 'text-rose-200' : 'text-slate-200';
}

function DifferenceBar({ value, limit }: { value: number; limit: number }) {
  return <span aria-hidden className="flex h-3 items-center max-md:absolute max-md:inset-x-1 max-md:bottom-2">
    <span className="relative h-2 w-full rounded-sm bg-white/5">
      <span className="absolute inset-y-0 left-1/4 w-px bg-white/10" />
      <span className="absolute inset-y-0 right-1/4 w-px bg-white/10" />
      <span className="absolute -inset-y-1 left-1/2 w-px bg-slate-400" />
      {value === 0 ?
        <span className="absolute left-1/2 size-2 -translate-x-1/2 rounded-full bg-slate-200" /> :
        <span className={'absolute inset-y-0 min-w-px ' + (value > 0 ?
          'left-1/2 rounded-r-sm bg-teal-300' : 'right-1/2 rounded-l-sm bg-rose-300')}
          style={{ width: 50 * Math.abs(value) / limit + '%' }} />}
    </span>
  </span>;
}

function Ranking({ locale, filters, group }: Selection & { group: FinishingGroup }) {
  const t = finishingLabels[locale], c = chanceLabels[locale];
  const max = Math.max(...group.rows.map(row => Math.abs(row.difference)));
  const limit = Math.max(0.5, Math.ceil(max * 2) / 2);
  const difference = c.goals + ' − xG';
  const id = 'finishing-' + group.model;
  return <section className="mt-5 border-t border-white/15 pt-4" aria-labelledby={id}>
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <h3 id={id} className="scroll-mt-24 text-lg font-semibold tracking-tight">
        {group.model} <span className="ml-1 text-xs font-normal tracking-normal text-slate-300">{c.back}</span>
      </h3>
      <dl className="flex justify-between gap-2 text-xs text-slate-300 max-sm:w-full sm:gap-7">
        {[[t.shots, group.shots], [c.goals, group.goals], ['xG', metric(group.xg, locale)],
          [difference, metric(group.difference, locale, true)]].map(([label, value]) =>
          <div key={label}>
            <dt>{label}</dt>
            <dd className={'text-lg font-semibold tracking-tight sm:text-2xl ' + (label === difference ? tone(group.difference) : 'text-white')}>
              {value}
            </dd>
          </div>)}
      </dl>
    </div>
    <table className="mt-3 w-full table-fixed text-right text-xs sm:text-sm">
      <caption className="sr-only">{group.model} · {difference}</caption>
      <thead className="text-xs text-slate-300">
        <tr className="relative bg-white/5 [&>th]:py-2 [&>th]:font-medium max-md:[&>th]:pb-8">
          <th scope="col" className="pl-1 text-left md:pl-3">{c.player}</th>
          <th scope="col" className="w-[17%] md:w-[10%]">{t.shots}</th>
          <th scope="col" className="w-[14%] md:w-[9%]">{c.goals}</th>
          <th scope="col" className="w-[16%] md:w-[10%]">xG</th>
          <th scope="col" aria-sort="descending" className="w-[19%] pr-1 md:w-[45%] md:pr-3">
            <div className="md:grid md:grid-cols-[1fr_4rem] md:pl-5">
              <span aria-hidden className="flex justify-between max-md:absolute max-md:inset-x-1 max-md:bottom-2">
                <span className="text-rose-200">{decimal(-limit, locale)}</span>
                <span>0</span>
                <span className="text-teal-200">{decimal(limit, locale, true)}</span>
              </span>
              <span><span className="sr-only">{difference}</span><span aria-hidden>Δ ↓</span></span>
            </div>
          </th>
        </tr>
      </thead>
      <tbody>
        {group.rows.map(row => {
          const active = filters.player === row.slug;
          return <tr key={row.player} id={id + '-' + row.player} data-selected={active}
            className="relative scroll-mt-24 border-b border-white/10 hover:bg-white/5 focus-within:outline-2 focus-within:outline-teal-200 data-[selected=true]:bg-teal-300/10 max-md:[&>*]:pb-6">
            <th scope="row" className="pl-1 text-left font-medium [overflow-wrap:anywhere] md:pl-3">
              <Link {...filterLink(chanceCreationPath(locale, { ...filters, player: active ? '' : row.slug }))}
                prefetch={false} scroll={false} aria-current={active ? 'true' : undefined}
                className="block py-3 decoration-teal-200/50 underline-offset-4 after:absolute after:inset-0 after:z-10 hover:text-teal-200 hover:underline focus-visible:outline-none aria-current:font-semibold aria-current:text-teal-200 aria-current:underline">
                <span className="sr-only">{active ? t.clear : t.highlight}: </span>{row.name}
              </Link>
            </th>
            <td>{row.shots}{row.smallSample && <><span aria-hidden className="text-amber-200">*</span><span className="sr-only"> · {t.small}</span></>}</td>
            <td>{row.goals}</td>
            <td>{metric(row.xg, locale)}</td>
            <td className="pr-1 md:pr-3">
              <div className="md:grid md:grid-cols-[1fr_4rem] md:items-center md:pl-5">
                <DifferenceBar value={row.difference} limit={limit} />
                <span className={'font-semibold ' + tone(row.difference)}>{metric(row.difference, locale, true)}</span>
              </div>
            </td>
          </tr>;
        })}
      </tbody>
    </table>
  </section>;
}

export default function RecipientFinishing({ locale, shots, filters }: Selection & { shots: readonly RecipientShot[] }) {
  const t = finishingLabels[locale], c = chanceLabels[locale];
  const { groups, excludedShots, excludedGoals } = summarizeRecipientFinishing(shots);
  const selected = shots.find(shot => shot.slug === filters.player);
  return <div className="mt-4">
    <p className="max-w-3xl text-sm leading-relaxed text-slate-200">{t.method} {groups.length > 1 && t.models}</p>
    {excludedShots > 0 && <p className="mt-1 text-xs leading-relaxed text-amber-200">
      {t.excluded} · {t.shots}: {excludedShots} · {c.goals}: {excludedGoals}
    </p>}
    {!groups.length && <p role="status" className="mt-2 text-sm">{t.missing}</p>}
    {groups.length > 0 && <>
      {(groups.length > 1 || selected) && <div className="mt-3 flex flex-wrap items-center gap-x-4 text-sm">
        {selected && <strong>{selected.name}</strong>}
        {groups.map(group => {
          const row = group.rows.find(r => r.slug === filters.player);
          if (selected && !row) return <span key={group.model} className="text-xs text-slate-300">{group.model}: {t.missing}</span>;
          return <a key={group.model} href={'#finishing-' + group.model + (row ? '-' + row.player : '')}
            className="py-2 font-medium text-teal-200 hover:underline">
            {group.model} · {row ? metric(row.difference, locale, true) : t.shots + ': ' + group.shots} ↓
          </a>;
        })}
      </div>}
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">
        <span className="text-rose-200">← {t.under}</span>
        <span className="text-teal-200">{t.over} →</span>
        <span className="text-slate-300"><span className="text-amber-200">*</span> {t.small}</span>
      </div>
      {groups.map(group => <Ranking key={group.model} locale={locale} filters={filters} group={group} />)}
    </>}
  </div>;
}
