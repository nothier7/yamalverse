import test from 'node:test';
import assert from 'node:assert/strict';
import { draftLinks } from './socialPost.ts';
import { shareUrl } from './engagement.ts';

test('drafts preserve accents, G+A and the full filtered, tagged comparison URL exactly once', () => {
  const url = shareUrl('/fr/yamal-vs-messi-vs-ronaldo', new URLSearchParams('team=all&stat=ga&mode=games&at=100'));
  const caption = '100 matchs · Club et sélection\nButs + passes décisives : Yamal 33, Messi 40, Ronaldo —';
  const links = draftLinks({ caption, url });
  const reddit = new URL(links.reddit);
  const x = new URL(links.x);
  assert.equal(reddit.pathname, '/submit');
  assert.equal(x.pathname, '/intent/tweet');
  assert.equal(reddit.searchParams.get('title'), caption.replace('\n', ' · '));
  assert.equal(x.searchParams.get('text'), caption);
  for (const link of [reddit, x]) assert.deepEqual(link.searchParams.getAll('url'), [url]);
});
