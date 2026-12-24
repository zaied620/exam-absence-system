import { HIJRI_MONTHS, formatHijri, gregorianToHijri, hijriToGregorianISO } from '@/lib/hijri'

interface HijriDatePickerProps {
  value: string
  onChange: (gregorianISO: string) => void
}

const DAYS = Array.from({ length: 30 }, (_, i) => i + 1)
const YEARS = Array.from({ length: 11 }, (_, i) => 1446 + i)

export default function HijriDatePicker({ value, onChange }: HijriDatePickerProps) {
  const h = gregorianToHijri(value)

  const update = (day: number, month: number, year: number) => {
    onChange(hijriToGregorianISO({ day, month, year }))
  }

  return (
    <div>
      <div className="grid grid-cols-3 gap-2">
        <select
          value={h?.day || 1}
          onChange={(e) => update(Number(e.target.value), h?.month || 1, h?.year || 1447)}
          className="rounded-lg border border-slate-300 px-2 py-2.5 bg-white text-center focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
          aria-label="اليوم الهجري"
        >
          {DAYS.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
        <select
          value={h?.month || 1}
          onChange={(e) => update(h?.day || 1, Number(e.target.value), h?.year || 1447)}
          className="rounded-lg border border-slate-300 px-2 py-2.5 bg-white text-center focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
          aria-label="الشهر الهجري"
        >
          {HIJRI_MONTHS.map((m, i) => (
            <option key={m} value={i + 1}>{m}</option>
          ))}
        </select>
        <select
          value={h?.year || 1447}
          onChange={(e) => update(h?.day || 1, h?.month || 1, Number(e.target.value))}
          className="rounded-lg border border-slate-300 px-2 py-2.5 bg-white text-center focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
          aria-label="السنة الهجرية"
        >
          {YEARS.map((y) => (
            <option key={y} value={y}>{y} هـ</option>
          ))}
        </select>
      </div>
      <p className="text-xs text-emerald-700 mt-1.5">{h ? formatHijri(h) : ''}</p>
    </div>
  )
}
