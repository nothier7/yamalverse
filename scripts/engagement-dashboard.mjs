import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { actions, engagementSurfaces, readEngagement } from '../src/app/lib/engagement.ts';
import { createSupabaseServiceClient } from '../src/app/lib/supabaseServer.ts';

const periods = [7, 28, 90];
const labels = {
  chemistry: 'Chemistry', 'attacking-threat': 'Attacking threat', finishing: 'Finishing',
  download: 'Downloads', copy_link: 'Link copies', copy_image: 'Image copies',
  share: 'Shares', arrival: 'Tagged arrivals', filter: 'Filters', compare: 'Comparisons',
  caption_copy: 'Captions copied', reddit_open: 'Reddit drafts', x_open: 'X drafts',
  featured_open: 'Featured comparison opens', reminder_open: 'Calendar returns',
  finding_view: 'Findings shown', finding_open: 'Finding share opens',
  finding_arrival: 'Finding link arrivals', story_open: 'Milestone links clicked',
  studio: 'Creator Studio', studio_open: 'Studio opens', creator_preview: 'Creator previews',
  export_png: 'PNG export requests', export_video: 'Video export requests',
  waitlist_open: 'Waitlist opens', waitlist_accepted: 'Waitlist requests accepted',
  'young-stars-club': 'Young stars · clubs', 'young-stars': 'Young stars · caps',
  preview: 'Previews', match_open: 'Match opens', support_click: 'Support clicks',
  prompt_view: 'Prompt views', prompt_click: 'Prompt clicks', prompt_dismiss: 'Prompt dismissals',
};

export async function engagementSnapshot(db, now = new Date()) {
  const length = Math.max(...periods) * 2;
  const dates = Array.from({ length }, (_, i) =>
    new Date(now.getTime() - (length - i - 1) * 86_400_000).toISOString().slice(0, 10));
  const rows = [];
  const keys = new Set();
  let expected;
  let sum = 0;
  do {
    const { data, count, error } = await db.from('engagement_daily')
      .select('day,surface,action,total', { count: 'exact' })
      .gte('day', dates[0]).lte('day', dates.at(-1))
      .order('day').order('surface').order('action').range(rows.length, rows.length + 499);
    if (error || count == null) throw new Error('Cannot read engagement counters');
    expected ??= count;
    if (count !== expected || rows.length + data.length > count || (!data.length && rows.length < count)) {
      throw new Error('Incomplete or changing engagement data');
    }
    for (const { day, surface, action, total } of data) {
      const key = [day, surface, action].join(':');
      const amount = Number(total);
      if (!dates.includes(day) || typeof surface !== 'string' || typeof action !== 'string'
        || !readEngagement(new URLSearchParams({ surface, action }))
        || keys.has(key) || !['string', 'number'].includes(typeof total) || !/^[1-9]\d*$/.test(total)
        || !Number.isSafeInteger(sum + amount)) {
        throw new Error('Invalid engagement counter');
      }
      sum += amount;
      keys.add(key);
      rows.push({ day, surface, action, total: amount });
    }
  } while (rows.length < expected);
  return { generated: now.toISOString(), dates, rows };
}

// Shared between the offline document and the reporting tests.
export function summarize({ dates, rows }, days, surface = '', action = '') {
  const window = dates.slice(-2 * days);
  const daily = new Map(window.map(date => [date, 0]));
  const pairs = new Map();
  const totals = {};
  for (const row of rows) {
    if (!daily.has(row.day) || (surface && row.surface !== surface)) continue;
    const current = row.day >= window[days];
    if (current) totals[row.action] = (totals[row.action] ?? 0) + row.total;
    if (action && row.action !== action) continue;
    daily.set(row.day, daily.get(row.day) + row.total);
    const key = row.surface + ':' + row.action;
    if (!pairs.has(key)) pairs.set(key, { surface: row.surface, action: row.action, current: 0, previous: 0 });
    pairs.get(key)[current ? 'current' : 'previous'] += row.total;
  }
  function period(dates) {
    const counts = dates.map(date => daily.get(date));
    return { dates, counts, sum: counts.reduce((a, b) => a + b, 0), active: counts.filter(Boolean).length };
  }
  return {
    current: period(window.slice(days)), previous: period(window.slice(0, days)),
    pairs: [...pairs.values()], totals,
    ctr: totals.prompt_view ? (totals.prompt_click ?? 0) / totals.prompt_view : null,
    findingRate: totals.finding_view ? (totals.finding_open ?? 0) / totals.finding_view : null,
  };
}

function dashboard(snapshot, summarize, labels, actions, surfaces) {
  const get = id => document.getElementById(id);
  const number = n => n.toLocaleString('en-US');
  const date = iso => new Date(iso).toLocaleDateString('en-GB', { timeZone: 'UTC', month: 'short', day: 'numeric' });
  const range = period => date(period.dates[0]) + ' – ' + date(period.dates.at(-1));
  const change = (a, b) => b ? ((a / b - 1) * 100).toLocaleString('en-US',
    { maximumFractionDigits: 1, signDisplay: 'exceptZero' }) + '%' : '—';
  const name = key => labels[key] ?? key.replaceAll('-', ' ').replace(/\b\w/g, c => c.toUpperCase());
  const feature = get('feature');
  const action = get('action');
  const horizon = get('days');
  for (const key of surfaces) feature.add(new Option(name(key), key));
  for (const key of actions) action.add(new Option(name(key), key));
  let sort = 'current';
  let direction = -1;
  let pairs;
  function table() {
    const text = sort === 'surface' || sort === 'action';
    pairs.sort((a, b) => direction * (text
      ? name(a[sort]).localeCompare(name(b[sort])) : a[sort] - b[sort]));
    for (const btn of document.querySelectorAll('th button')) {
      btn.parentElement.setAttribute('aria-sort', btn.value !== sort ? 'none' : direction === 1 ? 'ascending' : 'descending');
    }
    get('records').innerHTML = pairs.map(({ surface, action, current, previous }) =>
      `<tr><td>${name(surface)}</td><td>${name(action)}</td><td>${number(current)}</td>
        <td>${previous ? number(previous) : '—'}</td><td>${change(current, previous)}</td></tr>`
    ).join('') || '<tr><td colspan="5">No matching events in either period.</td></tr>';
  }
  for (const btn of document.querySelectorAll('th button')) {
    btn.onclick = () => {
      direction = sort === btn.value ? -direction : ['action', 'surface'].includes(btn.value) ? 1 : -1;
      sort = btn.value;
      table();
    };
  }

  function chart(current, previous) {
    const graph = get('trend');
    graph.replaceChildren();
    const peak = Math.max(...current.counts, ...previous.counts, 1);
    get('scale').textContent = number(peak);
    get('start').textContent = date(current.dates[0]);
    get('end').textContent = date(current.dates.at(-1));
    const inspect = i => {
      const value = p => date(p.dates[i]) + ': ' + (p.counts[i] ? number(p.counts[i]) : 'none recorded');
      get('detail').textContent = value(current) + '  /  ' + value(previous);
    };
    current.counts.forEach((count, i) => {
      const bar = document.createElement('div');
      bar.innerHTML = `<i style="height:${100 * previous.counts[i] / peak}%"></i><b style="height:${100 * count / peak}%"></b>`;
      bar.onpointerenter = bar.onpointerdown = () => {
        get('day').value = i;
        inspect(i);
      };
      graph.append(bar);
    });
    const slider = get('day');
    slider.max = current.counts.length - 1;
    slider.value = slider.max;
    slider.oninput = () => inspect(slider.valueAsNumber);
    inspect(slider.valueAsNumber);
  }

  function draw() {
    const days = Number(horizon.value);
    const result = summarize(snapshot, days, feature.value, action.value);
    const { current, previous, totals, ctr } = result;
    get('events').textContent = number(current.sum);
    get('dates').textContent = range(current) + ' · ' + current.active + '/' + days + ' days with events';
    get('baseline').textContent = range(previous) + (previous.sum
      ? ` · ${number(previous.sum)} events on ${previous.active}/${days} days · ${change(current.sum, previous.sum)}`
      : ' · No prior events recorded');
    chart(current, previous);
    get('totals').innerHTML = actions.map(key =>
      `<div><dt>${name(key)}</dt><dd>${number(totals[key] ?? 0)}</dd></div>`).join('');
    get('ctr').textContent = ctr == null ? '—' : (100 * ctr).toFixed(2) + '%';
    get('finding-rate').textContent = result.findingRate == null ? '—' : (100 * result.findingRate).toFixed(2) + '%';
    pairs = result.pairs;
    table();
  }
  horizon.onchange = action.onchange = feature.onchange = draw;
  draw();
}

const styles = `
*{box-sizing:border-box}
:root{color-scheme:dark;--paper:#070b42;--line:#313667;--quiet:#bbc4e7;--accent:#f8d269;--past:#8697d6}
body{margin:0 auto;padding:20px clamp(16px,4vw,48px) 48px;max-width:1280px;background:var(--paper);color:white;font:400 15px/1.5 Geist,sans-serif;font-variant-numeric:tabular-nums}
header,.axis,dl>div,.filters{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px}
header{border-bottom:1px solid var(--line);padding-bottom:16px}
strong{font-size:18px;letter-spacing:-.04em}
p,.axis,header span,label,th,output{color:var(--quiet);font-size:14px}
h1,h2,p,dl,dd{margin:0}
h1{font-size:clamp(32px,5vw,48px);line-height:1.15;letter-spacing:-.055em;margin:24px 0 6px}
h2{font-size:20px;letter-spacing:-.03em}
.filters{margin-block:24px;gap:12px}
label{flex:1 1 140px;min-width:0}
select,button{color:white;font:inherit;cursor:pointer;min-height:44px}
select{width:100%;margin-top:4px;border:1px solid #515a90;border-radius:8px;padding:6px;background:#101650}
button{border:0;padding:0;background:none}
button:hover,button:focus-visible,#ctr,[aria-sort=ascending] button,[aria-sort=descending] button{color:var(--accent)}
:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
[aria-sort=ascending] button::after{content:' ↑'}
[aria-sort=descending] button::after{content:' ↓'}
section,footer{border-top:1px solid var(--line);padding-top:20px;margin-top:24px}
section{min-width:0}
#events{font-size:clamp(36px,6vw,60px);letter-spacing:-.055em;line-height:1.3;overflow-wrap:anywhere}
#dates::before,#baseline::before{content:'';display:inline-block;background:var(--accent);margin-right:8px;width:9px;height:9px}
#baseline::before,#trend i{background:var(--past)}
#scale{display:block;margin-top:16px;font-size:13px;color:var(--quiet)}
#trend{display:flex;height:190px;border-block:1px solid var(--line);background:linear-gradient(transparent 49.6%,var(--line) 50%,transparent 50.4%)}
#trend div{flex:1;display:flex;align-items:end;justify-content:center}
#trend div:hover{background:#ffffff18}
#trend b,#trend i{width:39%;max-width:34px;background:var(--accent)}
.axis{margin-top:5px}
input{accent-color:var(--accent);width:100%;margin:0;min-height:32px;cursor:ew-resize}
output{display:block;text-align:center}
dl{margin-top:12px;font-size:14px}
dl>div{border-bottom:1px solid var(--line);padding-block:4px}
dd{font-weight:600}
.scroll{overflow:auto}
table{width:100%;border-spacing:0;font-size:14px}
th,td{text-align:right;white-space:nowrap;border-bottom:1px solid var(--line);padding:8px 14px 8px 0}
:is(th,td):nth-child(-n+2){text-align:left}
tbody tr:hover{background:#ffffff0b}
@media(min-width:850px){
  main{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:40px}
  main section{margin-top:0}
  #trend{height:230px}
}
@media(prefers-reduced-motion:no-preference){
  button,#trend div,tbody tr{transition:background-color .14s,color .14s}
  #trend b,#trend i{transform-origin:bottom;animation:rise .22s ease-out}
  @keyframes rise{from{transform:scaleY(0)}}
}
`;

export async function dashboardHtml(snapshot) {
  const fonts = await Promise.all([400, 600].map(async weight => {
    const file = import.meta.resolve(`@fontsource/geist/files/geist-latin-${weight}-normal.woff2`);
    const encoded = await readFile(new URL(file), 'base64');
    return `@font-face{font-family:Geist;font-weight:${weight};src:url(data:font/woff2;base64,${encoded}) format("woff2")}`;
  }));
  const json = value => JSON.stringify(value).replaceAll('<', '\\u003c');
  const timestamp = new Date(snapshot.generated).toISOString().slice(0, 16).replace('T', ' ');
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; base-uri 'none'; form-action 'none'">
<title>Engagement · Yamalverse</title>
<style>${fonts.join('')}${styles}</style>
</head>
<body>
<header><strong>Yamalverse</strong><span>Private snapshot · ${timestamp} UTC</span></header>
<h1>Engagement</h1>
<p>Recorded events, not unique or returning visitors. The last UTC day is partial.</p>
<noscript>Enable JavaScript to explore this offline report.</noscript>
<div class="filters">
  <label>Period<select id="days">${periods.map(n => `<option value="${n}" ${n === 28 ? 'selected' : ''}>Last ${n} days</option>`).join('')}</select></label>
  <label>Feature<select id="feature"><option value="">All features</option></select></label>
  <label>Action<select id="action"><option value="">All actions</option></select></label>
</div>
<main>
  <section>
    <h2>Events by day</h2>
    <div aria-live="polite"><strong id="events"></strong><p id="dates"></p><p id="baseline"></p></div>
    <span id="scale"></span>
    <div id="trend" aria-hidden="true"></div>
    <div class="axis"><span id="start"></span><span id="end"></span></div>
    <input type="range" id="day" min="0" aria-label="Inspect daily totals" aria-describedby="detail">
    <output for="day" id="detail"></output>
  </section>
  <section>
    <h2>Action totals</h2>
    <p>All actions in this period</p>
    <dl id="totals"></dl>
    <dl>
      <div><dt>Prompt clicks / views</dt><dd id="ctr"></dd></div>
      <div><dt>Finding share opens / views</dt><dd id="finding-rate"></dd></div>
    </dl>
  </section>
</main>
<section>
  <h2>Feature breakdown</h2>
  <p>Change compares recorded totals with the preceding period. A dash means no baseline.</p>
  <div class="scroll" tabindex="0" role="region" aria-label="Scrollable event counts">
  <table aria-label="Events by feature and action">
    <thead><tr>
      <th><button value="surface">Feature</button></th><th><button value="action">Action</button></th>
      <th><button value="current">Current</button></th><th><button value="previous">Previous</button></th>
      <th>Change</th>
    </tr></thead>
    <tbody id="records"></tbody>
  </table>
  </div>
</section>
<footer>
  <p>Zero means no recorded events. Collection gaps and inactive days look the same.</p>
  <p>Studio exports count requests, not saved files. Accepted waitlist requests can include repeats and do not count unique signups or payments.</p>
  <p>Finding views and share opens count once per page mount. Finding link arrivals are separate from other tagged arrivals and can come from a copied link without a share open.</p>
  <p>Tagged arrivals include reloads. Draft opens and copies do not prove publication. Support clicks exclude prompt clicks. Neither confirms a donation.</p>
</footer>
<script>(${dashboard})(${json(snapshot)}, ${summarize}, ${json(labels)}, ${json(actions)}, ${json(engagementSurfaces)});</script>
</body></html>`;
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  try {
    const snapshot = await engagementSnapshot(createSupabaseServiceClient());
    const html = await dashboardHtml(snapshot);
    const directory = new URL('../.superpowers/engagement/', import.meta.url);
    const destination = new URL('index.html', directory);
    const temporary = new URL(`.${process.pid}.tmp`, directory);
    await mkdir(directory, { recursive: true, mode: 0o700 });
    await writeFile(temporary, html, { flag: 'wx', mode: 0o600 });
    await rename(temporary, destination);
    console.log('Open the private engagement snapshot locally:', fileURLToPath(destination));
  } catch {
    console.error('Snapshot unavailable. Check credentials, engagement_daily access and local file permissions; retry.');
    process.exitCode = 1;
  }
}
