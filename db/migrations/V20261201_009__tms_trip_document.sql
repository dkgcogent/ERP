-- V20261201_009__tms_trip_document.sql
-- Daily Vehicle Entry: one "Trip Document" per entry, for every placement type, stored in MySQL (not Azure).
-- Fixed entries live in fixed_transactions; Adhoc and Replacement entries live in adhoc_transactions.
-- Their TransactionIDs can overlap, so documents are keyed by (trip_table, transaction_id).
-- <table>.TripDocument holds only the file name, so list rows show whether a document exists.
-- Files are capped at 4 MB by the API (Vercel rejects request bodies over 4.5 MB).
-- Additive and idempotent.

CALL suite_add_column('fixed_transactions', 'TripDocument', 'VARCHAR(255) NULL AFTER ParkingChargesDoc');
CALL suite_add_column('adhoc_transactions', 'TripDocument', 'VARCHAR(255) NULL AFTER ParkingChargesDoc');

CREATE TABLE IF NOT EXISTS tms_trip_documents (
  id              INT          NOT NULL AUTO_INCREMENT PRIMARY KEY,
  trip_table      VARCHAR(30)  NOT NULL,              -- 'fixed_transactions' | 'adhoc_transactions'
  transaction_id  INT          NOT NULL,
  file_name       VARCHAR(255) NOT NULL,
  mime_type       VARCHAR(100) NOT NULL,              -- application/pdf | image/jpeg | image/png
  size_bytes      INT          NOT NULL,
  data            MEDIUMBLOB   NOT NULL,              -- up to 16 MB; the API allows 4 MB
  created_at      TIMESTAMP    NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP    NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_tms_trip_documents_entry (trip_table, transaction_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
