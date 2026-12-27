import assert from 'node:assert/strict';

export function matchPreviewPath(url, origin, id, lang) {
  const filename = lang.split('-')[0] + '-preview.png';
  const version = new URL(url).pathname.match(/^\/card-archive\/\d+\/([a-f0-9]{16})\//)?.[1];
  const path = version ? '/card-archive/' + id + '/' + version + '/' + filename
    : '/cards/match/' + id + '/' + filename;
  assert.equal(url, origin + path, 'canonical match preview');
  return path;
}

// Only image metadata contains a version. Never discard it from the shared
// page URL, or accept it on routes whose parsers do not support versioning.
export function chartFilters(image, lang) {
  const params = new URLSearchParams(image.search);
  assert.deepEqual(params.getAll('locale'), [lang.split('-')[0]], image.href);
  params.delete('locale');
  const path = image.pathname;
  if (path === '/opponents/preview' || (path.endsWith('/chart') &&
      path !== '/world-cup/chart' && path !== '/competitions/chart' &&
      !path.startsWith('/yamal-vs-messi-vs-ronaldo/'))) {
    assert.match(image.search, /&v=[0-9a-f]{16}$/, image.href);
    assert.equal(params.getAll('v').length, 1, image.href);
    params.delete('v');
  } else {
    assert.ok(!params.has('v'), image.href);
  }
  return params;
}
