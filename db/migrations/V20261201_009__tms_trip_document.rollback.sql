-- MANUAL, REQUIRES APPROVAL. Never run automatically (no-drop rule).
-- Removes ONLY what V20261201_009 added. Every uploaded Trip Document is lost (the files exist only in this table).
-- DROP TABLE tms_trip_documents;
-- ALTER TABLE fixed_transactions DROP COLUMN TripDocument;
-- ALTER TABLE adhoc_transactions DROP COLUMN TripDocument;
SELECT 'Manual rollback: see comments in this file' AS note;
