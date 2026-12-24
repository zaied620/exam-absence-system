/*
# Add subject field to absence entries

1. Plain-English explanation
When recording an absent student, the teacher now also enters the exam subject
(اسم المادة) for that student, so the supervisor knows which exam was missed.

2. Modified Tables
- `absence_entries`: new nullable column `subject` (text) — the exam subject.
  Nullable so older records without it remain valid.

3. Security
- No policy or grant changes; existing RLS continues to apply.
*/

ALTER TABLE absence_entries ADD COLUMN IF NOT EXISTS subject text;
