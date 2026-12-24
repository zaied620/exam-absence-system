/*
# Switch to manual student entry (no barcode)

1. Plain-English explanation
Teachers now type absent students' names manually instead of scanning barcodes,
so an absence entry may no longer be linked to a stored student record.

2. Modified Tables
- `absence_entries`: `student_id` is now optional (nullable) since entries can be
  created from a manually typed name without a matching student record.

3. Security
- No policy or grant changes; existing RLS continues to apply.
*/

ALTER TABLE absence_entries ALTER COLUMN student_id DROP NOT NULL;
