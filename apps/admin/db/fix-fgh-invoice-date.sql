-- ============================================================================
-- ALREADY APPLIED to the live database (confirmed 2026-12-17). Do not run
-- STEP 2 again: it renumbers invoices and rewrites ledger reference numbers.
-- Kept as a record of what was changed. STEP 1 is read-only.
-- ============================================================================

-- One-time fix: re-date invoice XLU-008/26-27 (orders id 25, FGH - Future
-- Glass House, ₹5,000) from 8 Dec 2026 to 11 Nov 2026, then renumber the
-- FY 26-27 invoices so their numbers run in date order again.
--
-- The invoice date on the receipt is orders.created_at. Numbers are
-- reassigned 001, 002, 003 … in date order (by id when two share a time).
-- Any financial_ledger row whose reference_number holds an old invoice
-- number is updated to the new one.
--
-- Run in the Supabase SQL Editor: STEP 1 first and read it, then STEP 2.


-- ── STEP 1: Preview (changes nothing) ─────────────────────────────────
-- Lists every FY 26-27 invoice with its current and new number. Only rows
-- where old_number and new_number differ will change.

WITH fy AS (
    SELECT
        id,
        client_name,
        invoice_number AS old_number,
        CASE WHEN id = 25 THEN '2026-11-11 12:00:00' ELSE created_at END AS new_date
    FROM orders
    WHERE invoice_number LIKE 'XLU-%/26-27'
)
SELECT
    id,
    client_name,
    new_date,
    old_number,
    'XLU-' || LPAD(ROW_NUMBER() OVER (ORDER BY new_date, id)::TEXT, 3, '0') || '/26-27' AS new_number
FROM fy
ORDER BY new_date, id;


-- ── STEP 2: Apply ──────────────────────────────────────────────────────

BEGIN;

-- 1. Move invoice 25 to 11 Nov 2026 (midday, so it reads 11 Nov in any
--    timezone).
UPDATE orders
SET created_at = '2026-11-11 12:00:00',
    updated_at = NOW()
WHERE id = 25
  AND invoice_number = 'XLU-008/26-27';

-- 2. Work out each FY 26-27 invoice's new number from its date.
CREATE TEMP TABLE invoice_renumber AS
SELECT
    id,
    invoice_number AS old_number,
    'XLU-' || LPAD(ROW_NUMBER() OVER (ORDER BY created_at, id)::TEXT, 3, '0') || '/26-27' AS new_number
FROM orders
WHERE invoice_number LIKE 'XLU-%/26-27';

DELETE FROM invoice_renumber WHERE old_number = new_number;

-- 3. Keep ledger reference numbers in step with the invoices they name.
UPDATE financial_ledger fl
SET reference_number = r.new_number
FROM invoice_renumber r
WHERE fl.reference_number = r.old_number;

-- 4. Renumber in two passes. Swapping numbers in one pass (008 → 007 while
--    007 → 008) would trip the unique invoice-number rule halfway through.
UPDATE orders o
SET invoice_number = 'TMP-' || o.id
FROM invoice_renumber r
WHERE o.id = r.id;

UPDATE orders o
SET invoice_number = r.new_number,
    updated_at = NOW()
FROM invoice_renumber r
WHERE o.id = r.id;

-- 5. The next invoice continues straight after the last one. This also
--    closes any gap left by invoices that were deleted earlier.
UPDATE invoice_fy_sequences
SET last_number = (SELECT COUNT(*) FROM orders WHERE invoice_number LIKE 'XLU-%/26-27')
WHERE fiscal_year = '26-27';

DROP TABLE invoice_renumber;

COMMIT;


-- ── STEP 3: Check ──────────────────────────────────────────────────────

SELECT id, invoice_number, client_name, created_at, linked_transaction_id
FROM orders
WHERE invoice_number LIKE 'XLU-%/26-27'
ORDER BY created_at, id;
