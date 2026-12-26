export type FotmobFields = {
  fotmob_xg?: number | null;
  fotmob_npxg?: number | null;
  fotmob_xa?: number | null;
  expected_source_url?: string | null;
};

function metric(value: number | null | undefined) {
  return value != null && Number.isFinite(value) && value >= 0 && value <= 30 ? value : null;
}

export function fotmobExpected(row: FotmobFields) {
  const url = row.expected_source_url;
  if (!url || !/^https:\/\/www\.fotmob\.com\/match\/[1-9]\d*\?player=1467236$/.test(url)) return null;
  const xg = metric(row.fotmob_xg);
  const npxg = metric(row.fotmob_npxg);
  const xa = metric(row.fotmob_xa);
  if (xg === null && xa === null) return null;
  return { url, xg, xa, npxg: xg !== null && npxg !== null && npxg <= xg ? npxg : null };
}
