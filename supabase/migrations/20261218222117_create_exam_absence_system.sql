/*
# Exam absence tracking system (barcode-based, single-tenant)

1. Plain-English explanation
Teachers scan a student's barcode during exam committee sessions to mark a
student absent, and the report is sent to the absence supervisor digitally
instead of on paper. All sent reports are archived so they can be revisited.

2. New Tables
- `students`
  - `id` (uuid, primary key)
  - `barcode` (text, unique, not null) — the value encoded in the student's ID card barcode
  - `name` (text, not null) — student full name
  - `student_number` (text) — school student number
  - `class_name` (text) — class / section
  - `created_at` (timestamp)
- `absence_reports`
  - `id` (uuid, primary key)
  - `committee_name` (text, not null) — exam committee name
  - `session_date` (date, not null) — date of the exam session
  - `session_time` (text, not null) — period label, e.g. "الفترة الأولى"
  - `teacher_name` (text, not null) — name of the recording teacher
  - `status` (text, not null, default 'draft') — 'draft' or 'sent'
  - `sent_at` (timestamptz) — when the report was sent to the supervisor
  - `created_at` (timestamp)
- `absence_entries`
  - `id` (uuid, primary key)
  - `report_id` (uuid, not null, foreign key to absence_reports, cascade delete)
  - `student_id` (uuid, not null, foreign key to students)
  - `student_name` (text, not null) — snapshot of the student's name at record time
  - `class_name` (text) — snapshot of the class
  - `note` (text) — optional note
  - `created_at` (timestamp)

3. Security
- Enable RLS on all three tables.
- Grant SELECT/INSERT/UPDATE/DELETE to anon + authenticated (single-tenant, no sign-in).
- Policies allow full CRUD to anon, authenticated since data is intentionally shared
  within the school team.
*/

CREATE TABLE IF NOT EXISTS students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  barcode text UNIQUE NOT NULL,
  name text NOT NULL,
  student_number text,
  class_name text,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS absence_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  committee_name text NOT NULL,
  session_date date NOT NULL,
  session_time text NOT NULL,
  teacher_name text NOT NULL,
  status text NOT NULL DEFAULT 'draft',
  sent_at timestamptz,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS absence_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id uuid NOT NULL REFERENCES absence_reports(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES students(id),
  student_name text NOT NULL,
  class_name text,
  note text,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_absence_entries_report ON absence_entries(report_id);
CREATE INDEX IF NOT EXISTS idx_absence_reports_status ON absence_reports(status);
CREATE INDEX IF NOT EXISTS idx_absence_reports_date ON absence_reports(session_date DESC);

ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE absence_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE absence_entries ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON students TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON absence_reports TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON absence_entries TO anon, authenticated;

DROP POLICY IF EXISTS "students_public_read" ON students;
CREATE POLICY "students_public_read" ON students FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "students_public_insert" ON students;
CREATE POLICY "students_public_insert" ON students FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "students_public_update" ON students;
CREATE POLICY "students_public_update" ON students FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "students_public_delete" ON students;
CREATE POLICY "students_public_delete" ON students FOR DELETE
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "reports_public_read" ON absence_reports;
CREATE POLICY "reports_public_read" ON absence_reports FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "reports_public_insert" ON absence_reports;
CREATE POLICY "reports_public_insert" ON absence_reports FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "reports_public_update" ON absence_reports;
CREATE POLICY "reports_public_update" ON absence_reports FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "reports_public_delete" ON absence_reports;
CREATE POLICY "reports_public_delete" ON absence_reports FOR DELETE
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "entries_public_read" ON absence_entries;
CREATE POLICY "entries_public_read" ON absence_entries FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "entries_public_insert" ON absence_entries;
CREATE POLICY "entries_public_insert" ON absence_entries FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "entries_public_update" ON absence_entries;
CREATE POLICY "entries_public_update" ON absence_entries FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "entries_public_delete" ON absence_entries;
CREATE POLICY "entries_public_delete" ON absence_entries FOR DELETE
TO anon, authenticated USING (true);
