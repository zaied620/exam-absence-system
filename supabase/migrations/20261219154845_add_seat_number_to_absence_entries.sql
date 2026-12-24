/*
# Add seat number to absence entries

1. Plain-English explanation
When recording an absent student manually, the teacher now also enters the
student's seat number (رقم الجلوس) alongside the name and class.

2. Modified Tables
- `absence_entries`: new nullable column `seat_number` (text) — the student's
  exam seat number. Nullable so older records without it remain valid.

3. Security
- No policy or grant changes; existing RLS continues to apply. The table-level
  INSERT/UPDATE grants already cover new columns.
*/

ALTER TABLE absence_entries ADD COLUMN IF NOT EXISTS seat_number text;
