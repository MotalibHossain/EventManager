-- Self-hosted short links: a code for each row, looked up by the Worker at /s/CODE.
ALTER TABLE shorts ADD COLUMN code TEXT;
CREATE UNIQUE INDEX shorts_code ON shorts (code);
