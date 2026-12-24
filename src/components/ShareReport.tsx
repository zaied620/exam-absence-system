import { useState } from 'react'
import { X, Share2, MessageCircle, Download, Loader2 } from 'lucide-react'
import { toHijriText } from '@/lib/hijri'
import type { AbsenceEntry, AbsenceReport } from '@/lib/supabase'

interface ShareReportProps {
  report: AbsenceReport & { entries: AbsenceEntry[] }
  onClose: () => void
}

export function buildReportText(report: AbsenceReport & { entries: AbsenceEntry[] }): string {
  const lines = [
    'تقرير الغياب عن الاختبار',
    '',
    `اللجنة: ${report.committee_name}`,
    `التاريخ: ${toHijriText(report.session_date)}`,
    `الفترة: ${report.session_time}`,
    `المراقبون: ${report.teacher_name}`,
    '',
    'أسماء الغائبين عن الاختبار:',
    ...report.entries.map(
      (e, i) =>
        `${i + 1}. ${e.student_name}` +
        (e.seat_number ? ` — رقم الجلوس: ${e.seat_number}` : '') +
        (e.class_name ? ` — ${e.class_name}` : '') +
        (e.subject ? ` — ${e.subject}` : '')
    ),
    '',
    `إجمالي الطلاب الغائبين: ${report.entries.length}`,
  ]
  return lines.join('\n')
}

async function generatePdfBlob(report: AbsenceReport & { entries: AbsenceEntry[] }): Promise<Blob> {
  const { default: jsPDF } = await import('jspdf')
  const { default: html2canvas } = await import('html2canvas')

  const container = document.createElement('div')
  container.setAttribute('dir', 'rtl')
  container.style.cssText =
    'position:fixed;right:-10000px;top:0;width:794px;background:#fff;padding:40px;font-family:system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;color:#111;'

  const rows = report.entries
    .map(
      (e, i) =>
        `<tr>` +
        `<td style="padding:8px;border:1px solid #ddd;text-align:center;width:36px;">${i + 1}</td>` +
        `<td style="padding:8px;border:1px solid #ddd;font-weight:700;">${e.student_name}</td>` +
        `<td style="padding:8px;border:1px solid #ddd;text-align:center;">${e.seat_number || '—'}</td>` +
        `<td style="padding:8px;border:1px solid #ddd;text-align:center;">${e.class_name || '—'}</td>` +
        `<td style="padding:8px;border:1px solid #ddd;text-align:center;">${e.subject || '—'}</td>` +
        `</tr>`
    )
    .join('')

  container.innerHTML = `
    <h1 style="text-align:center;font-size:26px;margin:0 0 6px;">تقرير الغياب عن الاختبار</h1>
    <hr style="border:none;border-top:2px solid #111;margin:0 0 20px;" />
    <table style="width:100%;border-collapse:collapse;font-size:15px;margin-bottom:20px;">
      <tr><td style="padding:6px 10px;font-weight:700;width:130px;">اللجنة:</td><td style="padding:6px 10px;">${report.committee_name}</td></tr>
      <tr><td style="padding:6px 10px;font-weight:700;">التاريخ:</td><td style="padding:6px 10px;">${toHijriText(report.session_date)}</td></tr>
      <tr><td style="padding:6px 10px;font-weight:700;">الفترة:</td><td style="padding:6px 10px;">${report.session_time}</td></tr>
      <tr><td style="padding:6px 10px;font-weight:700;">المراقبون:</td><td style="padding:6px 10px;">${report.teacher_name}</td></tr>
    </table>
    <p style="font-weight:700;font-size:16px;margin:0 0 8px;">أسماء الغائبين عن الاختبار</p>
    <table style="width:100%;border-collapse:collapse;font-size:14px;">
      <thead>
        <tr style="background:#f1f5f9;">
          <th style="padding:8px;border:1px solid #ddd;width:36px;">#</th>
          <th style="padding:8px;border:1px solid #ddd;">اسم الطالب</th>
          <th style="padding:8px;border:1px solid #ddd;">رقم الجلوس</th>
          <th style="padding:8px;border:1px solid #ddd;">الصف</th>
          <th style="padding:8px;border:1px solid #ddd;">مادة الاختبار</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
    <p style="font-size:14px;margin-top:16px;">إجمالي الطلاب الغائبين: <b>${report.entries.length}</b></p>
  `
  document.body.appendChild(container)

  try {
    const canvas = await html2canvas(container, { scale: 2, useCORS: true, backgroundColor: '#ffffff' })
    const pdf = new jsPDF({ unit: 'mm', format: 'a4' })
    const pageW = pdf.internal.pageSize.getWidth()
    const pageH = pdf.internal.pageSize.getHeight()
    const imgW = pageW - 20
    const imgH = (canvas.height * imgW) / canvas.width
    const img = canvas.toDataURL('image/png')

    let heightLeft = imgH
    let position = 10
    pdf.addImage(img, 'PNG', 10, position, imgW, imgH)
    heightLeft -= pageH - 20
    while (heightLeft > 0) {
      pdf.addPage()
      position = 10 - (imgH - heightLeft)
      pdf.addImage(img, 'PNG', 10, position, imgW, imgH)
      heightLeft -= pageH - 20
    }
    return pdf.output('blob')
  } finally {
    document.body.removeChild(container)
  }
}

export default function ShareReport({ report, onClose }: ShareReportProps) {
  const [generating, setGenerating] = useState(false)
  const [pdfBlob, setPdfBlob] = useState<Blob | null>(null)
  const [error, setError] = useState<string | null>(null)

  const share = async () => {
    setError(null)
    setGenerating(true)
    try {
      const blob = pdfBlob || (await generatePdfBlob(report))
      setPdfBlob(blob)
      const file = new File([blob], `تقرير-غياب-${report.committee_name}.pdf`, {
        type: 'application/pdf',
      })

      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: 'تقرير الغياب عن الاختبار',
          text: `تقرير غياب اللجنة ${report.committee_name} — ${toHijriText(report.session_date)}`,
          files: [file],
        })
      } else {
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = file.name
        a.click()
        URL.revokeObjectURL(url)
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') {
        setError('تعذر إنشاء الملف. حاول مرة أخرى.')
      }
    } finally {
      setGenerating(false)
    }
  }

  const sendWhatsApp = async () => {
    setError(null)
    setGenerating(true)
    try {
      const blob = pdfBlob || (await generatePdfBlob(report))
      setPdfBlob(blob)
      const file = new File([blob], `تقرير-غياب-${report.committee_name}.pdf`, {
        type: 'application/pdf',
      })

      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: 'تقرير الغياب عن الاختبار',
          files: [file],
          text: buildReportText(report),
        })
      } else {
        window.open(
          `https://wa.me/?text=${encodeURIComponent(buildReportText(report))}`,
          '_blank'
        )
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') {
        setError('تعذر إنشاء الملف. حاول مرة أخرى.')
      }
    } finally {
      setGenerating(false)
    }
  }

  const downloadPdf = async () => {
    setError(null)
    setGenerating(true)
    try {
      const blob = pdfBlob || (await generatePdfBlob(report))
      setPdfBlob(blob)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `تقرير-غياب-${report.committee_name}.pdf`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      setError('تعذر إنشاء الملف. حاول مرة أخرى.')
    } finally {
      setGenerating(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center sm:p-4" dir="rtl">
      <div className="bg-white rounded-t-2xl sm:rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 bg-slate-900 text-white">
          <div className="flex items-center gap-2">
            <Share2 className="w-5 h-5" />
            <h3 className="font-bold">إرسال التقرير</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 transition-colors"
            aria-label="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-3">
          <p className="text-sm text-slate-500">
            اختر طريقة إرسال تقرير غياب اللجنة {report.committee_name}
          </p>

          <button
            onClick={share}
            disabled={generating}
            className="w-full flex items-center gap-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold py-3.5 px-4 rounded-xl transition-colors"
          >
            {generating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Share2 className="w-5 h-5" />}
            مشاركة عبر التطبيقات (واتساب، تلغرام…)
          </button>

          <button
            onClick={sendWhatsApp}
            disabled={generating}
            className="w-full flex items-center gap-3 bg-[#25D366] hover:bg-[#1fb857] disabled:opacity-60 text-white font-bold py-3.5 px-4 rounded-xl transition-colors"
          >
            {generating ? <Loader2 className="w-5 h-5 animate-spin" /> : <MessageCircle className="w-5 h-5" />}
            إرسال عبر واتساب
          </button>

          <button
            onClick={downloadPdf}
            disabled={generating}
            className="w-full flex items-center gap-3 bg-slate-800 hover:bg-slate-700 disabled:opacity-60 text-white font-bold py-3.5 px-4 rounded-xl transition-colors"
          >
            {generating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}
            تنزيل PDF على الجهاز
          </button>

          {error && (
            <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>
          )}
          <p className="text-xs text-slate-400">
            عند اختيار المشاركة ستظهر لك قائمة تطبيقات جهازك لاختيار التطبيق والمراسل له مباشرة
          </p>
        </div>
      </div>
    </div>
  )
}
