# Project memory

## Product intent & audience

- Arabic-language app (RTL) for school exam committees: teachers record student absences via manual data entry (barcode scanning removed).
- Audience: exam supervisors/observers (المراقبون) who record absences, and an absence supervisor who reviews reports in a dedicated "تقارير المشرف" tab.
- Core flow: manual entry → submit → supervisor reviews; archived reports retrievable later.

## Brand personality & voice

- Practical, official/institutional tool; UI text in Arabic (e.g., "إرسال التقرير إلى مسؤول الغياب", "الأرشيف", "تقارير المشرف", "أسماء الغائبين عن الاختبار").

## Visual design & UX direction

- Mobile-first form layout; no camera/barcode UI.
- Tabs pattern: absence recording, archive, supervisor reports.
- Entry form: committee data (committee number, observer names, date, period, subject) persists across sessions; users add absent students one at a time via "إضافة", then submit once.
- Multiple observers supported: repeatable "أسماء المراقبين" fields with an "إضافة مراقب آخر" button; all saved and shown in supervisor report.
- Date input shows a Hijri equivalent beneath the Gregorian picker; Hijri used in supervisor reports and print output.
- Student entry fields: name, seat number (رقم الجلوس), grade (الصف), subject (المادة); subject shown as a badge in supervisor detail view.
- Grade (الصف) is now a dropdown picker with three fixed options: أول ثنوي، ثاني ثنوي، ثالث ثنوي — not free text.
- Print output: committee data labeled "اللجنة: [رقم اللجنة]" (label + value) rather than a bare number, alongside Hijri date and period.
- Supervisor dashboard: summary stats, report list (committee/date/period/observers/absentee count), date filter, print / save-as-PDF.
- Report title pattern: supervisor detail view and print/PDF open with centered bold heading "تقرير الغياب عن الاختبار".
- Robustness pattern: always handle empty lists and load failures gracefully — Arabic error message with retry ("تعذر تحميل التقارير") instead of blank screen.

## Decisions, constraints & rationale

- Barcode scanning replaced with manual entry; committee data persists; single submit saves and sends to supervisor.
- Schema evolution: multiple observer names; per-student seat number, grade, subject; list titled "أسماء الغائبين عن الاختبار"; Hijri date display.
- Fixed report title in supervisor detail and print output (user request).
- Grade became a structured picker (user request) — replaces earlier free-text assumption.
- Print labeling "اللجنة: X" format is a user preference to keep consistent in future print layouts.
- Cloud database stores students and absence reports; reports sorted by date; error handling hardened after a past white-screen bug.
- No authentication implemented; treat as constraint/risk. Auth requirements/credentials belong only in secure storage, never here.

## Open questions & assumptions

- Assumed each report belongs to one committee/period with multiple observers; subject stored per-student (may repeat within one report).
- No auth/roles: how is the supervisor distinguished from observers (currently just a tab)?
- Whether a school logo should appear on printed reports (offered, awaiting answer).
- Editing/correcting an archived report after submission — not yet supported.
- Offline behavior if network unavailable — unaddressed.
- Whether legacy barcode fields in the database are still needed since the UI no longer collects them.
- Whether seat number should be unique/validated per committee, or free-form.
- Whether the grade picker's three options are exhaustive or may need more grades later.