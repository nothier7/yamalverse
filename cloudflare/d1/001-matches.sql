CREATE TABLE IF NOT EXISTS match_snapshots (
  revision TEXT NOT NULL PRIMARY KEY CHECK (length(revision) = 36),
  payload TEXT NOT NULL CHECK (json_valid(payload) AND json_type(payload) = 'array'),
  digest TEXT NOT NULL CHECK (length(digest) = 64),
  row_count INTEGER NOT NULL CHECK (row_count > 0 AND row_count = json_array_length(payload))
) STRICT;

-- Supply the verified revision in every query: multiple revisions coexist.
CREATE VIEW IF NOT EXISTS yamal_matches AS
  SELECT s.revision, json_extract(m.value, '$.id') AS id, m.value AS data
  FROM match_snapshots AS s, json_each(s.payload) AS m;
