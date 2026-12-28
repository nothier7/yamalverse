import { Buffer } from 'node:buffer';

// Next embeds Flight text in JS strings. Escape the enclosing script as
// well as the string itself; never splice untrusted text into the document.
function inline(value) {
  return JSON.stringify(value).slice(1, -1).replace(/[<>&\u2028\u2029]/g,
    char => '\\u' + char.charCodeAt(0).toString(16).padStart(4, '0'));
}

const label = 'home-insight-title';
const start = '["$","aside",null,{"aria-labelledby":"' + label + '"';

function range(source, needle) {
  const offset = source.indexOf(needle);
  if (offset === -1 || offset !== source.lastIndexOf(needle)) throw Error('Missing or ambiguous home card');
  return [offset, offset + needle.length];
}

// Split the two public documents once at build time. Keep only immutable
// shell pieces, never live news or per-request state, in the Worker bundle.
export function homeCardTemplate(html, flight) {
  const aside = html.match(/<aside aria-labelledby="home-insight-title"[^>]*>([\s\S]*?)<\/aside>/);
  if (!aside?.[1].includes('Form guide')) throw Error('Missing archive form guide');
  const offset = flight.indexOf(start);
  if (offset < 0) throw Error('No Flight form guide');
  const line = flight.slice(offset).split('\n', 1)[0];
  for (let end = line.indexOf('}]'); end !== -1; end = line.indexOf('}]', end + 2)) {
    const model = line.slice(0, end + 2);
    let tree;
    try { tree = JSON.parse(model); } catch { continue; }
    const { className } = tree[3];
    if (!className || !model.includes('Form guide') || !aside[0].includes('class="' + className + '"')) break;
    const [a, b] = range(html, aside[1]);
    const [c, d] = range(html, inline(model));
    const [e, f] = range(flight, model);
    if (b >= c) throw Error('Unexpected home card order');
    return { className, html: [html.slice(0, a), html.slice(b, c), html.slice(d)],
      flight: [flight.slice(0, e), flight.slice(f)] };
  }
  throw Error('Unknown Flight form guide');
}

// Encode each immutable build shell once per isolate. Do not retain news
// text or response bodies between requests.
const shells = new WeakMap();
function encoded(parts) {
  let bytes = shells.get(parts);
  if (!bytes) {
    bytes = parts.map(part => Buffer.from(part));
    shells.set(parts, bytes);
  }
  return bytes;
}

export function insertHomeCard(template, markup, flight) {
  const model = JSON.stringify(['$', 'aside', null, {
    'aria-labelledby': label, className: template.className, dangerouslySetInnerHTML: { __html: markup },
  }]);
  if (flight) {
    const [before, after] = encoded(template.flight);
    return Buffer.concat([before, Buffer.from(model), after]);
  }
  const [before, between, after] = encoded(template.html);
  return Buffer.concat([before, Buffer.from(markup), between, Buffer.from(inline(model)), after]);
}
