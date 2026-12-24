const HIJRI_MONTHS = [
  'محرم', 'صفر', 'ربيع الأول', 'ربيع الثاني', 'جمادى الأولى', 'جمادى الآخرة',
  'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'
]

const hijriFmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
  day: 'numeric',
  month: 'numeric',
  year: 'numeric',
  timeZone: 'UTC'
})

export interface HijriDate {
  day: number
  month: number
  year: number
}

export function gregorianToHijri(iso: string): HijriDate | null {
  const parts = iso.split('-').map(Number)
  if (parts.length !== 3 || parts.some(isNaN)) return null
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]))
  const p = hijriFmt.formatToParts(d)
  const day = Number(p.find((x) => x.type === 'day')?.value)
  const month = Number(p.find((x) => x.type === 'month')?.value)
  const year = Number(p.find((x) => x.type === 'year')?.value.replace(/[^0-9]/g, ''))
  if (isNaN(day) || isNaN(month) || isNaN(year)) return null
  return { day, month, year }
}

export function hijriToGregorianISO(h: HijriDate): string {
  // Estimate from an anchor, then scan ±5 days for an exact match.
  const anchorH: HijriDate = { day: 24, month: 9, year: 1420 }
  const anchorMs = Date.UTC(2000, 0, 1)
  const totalMonths = (h.year - anchorH.year) * 12 + (h.month - anchorH.month)
  const ms =
    anchorMs + totalMonths * 29.530589 * 86400000 + (h.day - anchorH.day) * 86400000

  for (let off = -5; off <= 5; off++) {
    const iso = new Date(ms + off * 86400000).toISOString().slice(0, 10)
    const cur = gregorianToHijri(iso)
    if (cur && cur.year === h.year && cur.month === h.month && cur.day === h.day) {
      return iso
    }
  }
  return new Date(ms).toISOString().slice(0, 10)
}

export function formatHijri(h: HijriDate): string {
  return `${h.day} ${HIJRI_MONTHS[h.month - 1] || h.month} ${h.year} هـ`
}

export function toHijriText(iso: string): string {
  const h = gregorianToHijri(iso)
  return h ? formatHijri(h) : iso
}

export { HIJRI_MONTHS }
