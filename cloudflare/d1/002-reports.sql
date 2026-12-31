-- Private reporting tables. Do not expose these through the public match reader.
CREATE TABLE IF NOT EXISTS engagement_daily (
  day TEXT NOT NULL,
  surface TEXT NOT NULL,
  action TEXT NOT NULL,
  total INTEGER NOT NULL CHECK (total > 0),
  PRIMARY KEY (day, surface, action)
) STRICT;

-- Swap the catalogue atomically and retain the original ordering. A title
-- can occur multiple times, including different seasons and source URLs.
CREATE TABLE IF NOT EXISTS honour_catalogue (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  entries TEXT NOT NULL CHECK (json_valid(entries) AND json_array_length(entries) > 0)
) STRICT;

CREATE VIEW IF NOT EXISTS honours AS
SELECT item.key AS position,
       item.value ->> '$.title' AS title,
       item.value ->> '$.category' AS category,
       item.value ->> '$.team' AS team,
       item.value ->> '$.times' AS times,
       item.value -> '$.seasons' AS seasons,
       item.value ->> '$.sourceUrl' AS source_url
FROM honour_catalogue, json_each(entries) AS item;
