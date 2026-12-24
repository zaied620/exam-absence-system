import { useState, useEffect } from 'react'
import {
  ClipboardList, Send, Trash2, UserPlus,
  UserX, CheckCircle2, Clock, FileText, ArrowRight, Printer, Loader2,
  Inbox, CalendarDays, Users, Pencil, X
} from 'lucide-react'
import { supabase, type AbsenceEntry, type AbsenceReport } from '@/lib/supabase'
import { toHijriText } from '@/lib/hijri'
import HijriDatePicker from '@/components/HijriDatePicker'
import ShareReport from '@/components/ShareReport'

type Tab = 'record' | 'archive'

interface DraftEntry {
  key: number
  name: string
  seatNumber: string
  className: string
  subject: string
}

const SESSION_TIMES = ['الفترة الأولى', 'الفترة الثانية', 'الفترة الثالثة', 'الفترة الرابعة']

const GRADES = ['أول ثانوي', 'ثاني ثانوي', 'ثالث ثانوي']

function loadSaved(key: string, fallback: string): string {
  return localStorage.getItem(key) || fallback
}

export default function App() {
  const [tab, setTab] = useState<Tab>('record')
  const [committeeName, setCommitteeName] = useState(() => loadSaved('committee_name', ''))
  const [sessionDate, setSessionDate] = useState(() => loadSaved('session_date', new Date().toISOString().slice(0, 10)))
  const [sessionTime, setSessionTime] = useState(() => loadSaved('session_time', SESSION_TIMES[0]))
  const [observerNames, setObserverNames] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('observer_names') || '[]')
      return Array.isArray(saved) && saved.length > 0 ? saved : ['']
    } catch {
      return ['']
    }
  })
  const [entries, setEntries] = useState<DraftEntry[]>([])
  const [newName, setNewName] = useState('')
  const [newSeat, setNewSeat] = useState('')
  const [newClass, setNewClass] = useState('')
  const [newSubject, setNewSubject] = useState('')
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [sending, setSending] = useState(false)

  const [reports, setReports] = useState<(AbsenceReport & { entries: AbsenceEntry[] })[]>([])
  const [loadingReports, setLoadingReports] = useState(false)
  const [selectedReport, setSelectedReport] = useState<(AbsenceReport & { entries: AbsenceEntry[] }) | null>(null)
  const [filterDate, setFilterDate] = useState('')
  const [shareReport, setShareReport] = useState<(AbsenceReport & { entries: AbsenceEntry[] }) | null>(null)

  useEffect(() => {
    localStorage.setItem('committee_name', committeeName)
    localStorage.setItem('session_date', sessionDate)
    localStorage.setItem('session_time', sessionTime)
    localStorage.setItem('observer_names', JSON.stringify(observerNames))
  }, [committeeName, sessionDate, sessionTime, observerNames])

  useEffect(() => {
    if (tab === 'archive') loadReports()
  }, [tab])

  useEffect(() => {
    if (!notice) return
    const t = setTimeout(() => setNotice(null), 4000)
    return () => clearTimeout(t)
  }, [notice])

  const addStudent = () => {
    const name = newName.trim()
    if (!name) {
      setNotice({ type: 'error', text: 'اكتب اسم الطالب أولاً' })
      return
    }
    if (entries.some((e) => e.name === name)) {
      setNotice({ type: 'error', text: 'هذا الطالب مسجل مسبقاً في التقرير الحالي' })
      return
    }
    setEntries((prev) => [
      ...prev,
      { key: Date.now() + Math.random(), name, seatNumber: newSeat.trim(), className: newClass.trim(), subject: newSubject.trim() },
    ])
    setNewName('')
    setNewSeat('')
    setNewSubject('')
    setNotice({ type: 'success', text: `تم تسجيل غياب: ${name}` })
  }

  const sendReport = async () => {
    const observers = observerNames.map((o) => o.trim()).filter(Boolean)
    if (!committeeName.trim() || observers.length === 0) {
      setNotice({ type: 'error', text: 'يرجى إدخال رقم اللجنة واسم المراقب' })
      return
    }
    if (entries.length === 0) {
      setNotice({ type: 'error', text: 'لا يوجد طلاب غياب لتسجيلهم' })
      return
    }
    setSending(true)
    const { data: report, error: reportError } = await supabase
      .from('absence_reports')
      .insert({
        committee_name: committeeName.trim(),
        session_date: sessionDate,
        session_time: sessionTime,
        teacher_name: observers.join('، '),
        status: 'sent',
        sent_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (reportError || !report) {
      setNotice({ type: 'error', text: 'تعذر إرسال التقرير. حاول مرة أخرى.' })
      setSending(false)
      return
    }

    const { data: savedEntries, error: entriesError } = await supabase
      .from('absence_entries')
      .insert(
        entries.map((e) => ({
          report_id: report.id,
          student_id: null,
          student_name: e.name,
          seat_number: e.seatNumber || null,
          class_name: e.className || null,
          subject: e.subject || null,
        }))
      )
      .select()

    if (entriesError) {
      setNotice({ type: 'error', text: 'تم إنشاء التقرير لكن تعذر حفظ قائمة الطلاب.' })
      setSending(false)
      return
    }

    const savedReport: AbsenceReport & { entries: AbsenceEntry[] } = {
      ...report,
      entries: (savedEntries as AbsenceEntry[]) || [],
    }

    localStorage.setItem('observer_names', JSON.stringify(observers))
    setEntries([])
    setSending(false)
    setNotice({ type: 'success', text: 'تم إرسال التقرير إلى مسؤول الغياب وحفظه في الأرشيف' })
    setShareReport({ ...report, entries: [] })
  }

  const loadReports = async () => {
    setLoadingReports(true)
    const { data, error } = await supabase
      .from('absence_reports')
      .select('*, absence_entries(*)')
      .order('created_at', { ascending: false })

    setLoadingReports(false)
    if (error) {
      console.error('Failed to load reports:', error)
      setNotice({ type: 'error', text: 'تعذر تحميل التقارير. تأكد من الاتصال ثم أعد المحاولة.' })
      setReports([])
      return
    }
    setReports(
      (data || []).map((r) => ({
        ...r,
        entries: (r.absence_entries as AbsenceEntry[] | null) ?? [],
      }))
    )
  }

  const deleteReport = async (id: string) => {
    if (!window.confirm('حذف هذا التقرير نهائياً؟')) return
    const { error } = await supabase.from('absence_reports').delete().eq('id', id)
    if (error) {
      setNotice({ type: 'error', text: 'تعذر حذف التقرير' })
      return
    }
    setReports((prev) => prev.filter((r) => r.id !== id))
    setSelectedReport(null)
  }

  const printReport = () => {
    window.print()
  }

  const todayStr = new Date().toISOString().slice(0, 10)

  const filteredReports = filterDate
    ? reports.filter((r) => r.session_date === filterDate)
    : reports
  const todayReports = reports.filter((r) => r.session_date === todayStr)
  const todayAbsences = todayReports.reduce((sum, r) => sum + r.entries.length, 0)

  return (
    <div className="min-h-screen bg-slate-100" dir="rtl">
      <header className="bg-slate-900 text-white sticky top-0 z-40 shadow-lg print:hidden">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-emerald-500 p-2 rounded-xl">
              <ClipboardList className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-bold text-lg leading-tight">غياب لجان الاختبار</h1>
              <p className="text-xs text-slate-300">تسجيل الغياب إلكترونياً</p>
            </div>
          </div>
        </div>
        <div className="max-w-4xl mx-auto px-4 flex gap-1">
          {([
            { id: 'record', label: 'تسجيل الغياب', icon: UserX },
            { id: 'archive', label: 'تقارير المشرف', icon: Inbox },
          ] as const).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-t-lg transition-colors ${
                tab === id ? 'bg-slate-100 text-slate-900' : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6 print:max-w-none">
        {notice && (
          <div
            className={`mb-4 rounded-xl px-4 py-3 text-sm font-medium flex items-center gap-2 print:hidden ${
              notice.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-red-50 text-red-800 border border-red-200'
            }`}
          >
            {notice.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 shrink-0" />
            ) : (
              <Clock className="w-5 h-5 shrink-0" />
            )}
            {notice.text}
          </div>
        )}

        {tab === 'record' && (
          <div className="space-y-5">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 print:hidden">
              <h2 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                <Pencil className="w-5 h-5 text-emerald-600" />
                بيانات اللجنة
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="text-sm text-slate-600 mb-1 block">رقم اللجنة *</span>
                  <input
                    value={committeeName}
                    onChange={(e) => setCommitteeName(e.target.value)}
                    placeholder="مثال: لجنة رقم 3"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-sm text-slate-600 mb-1 block">أسماء المراقبين *</span>
                  <div className="space-y-2">
                    {observerNames.map((name, idx) => (
                      <div key={idx} className="flex gap-2">
                        <input
                          value={name}
                          onChange={(e) =>
                            setObserverNames((prev) =>
                              prev.map((x, i) => (i === idx ? e.target.value : x))
                            )
                          }
                          placeholder={`اسم المراقب ${idx + 1}`}
                          className="flex-1 rounded-lg border border-slate-300 px-3 py-2.5 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                        />
                        {observerNames.length > 1 && (
                          <button
                            onClick={() =>
                              setObserverNames((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="text-red-500 hover:text-red-700 p-2 transition-colors"
                            aria-label="حذف المراقب"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))}
                    <button
                      onClick={() => setObserverNames((prev) => [...prev, ''])}
                      className="flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:text-emerald-800 transition-colors"
                    >
                      <UserPlus className="w-4 h-4" />
                      إضافة مراقب آخر
                    </button>
                  </div>
                </label>
                <label className="block">
                  <span className="text-sm text-slate-600 mb-1 block">التاريخ (هجري)</span>
                  <HijriDatePicker value={sessionDate} onChange={setSessionDate} />
                </label>
                <label className="block">
                  <span className="text-sm text-slate-600 mb-1 block">الفترة</span>
                  <select
                    value={sessionTime}
                    onChange={(e) => setSessionTime(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 bg-white focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                  >
                    {SESSION_TIMES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 print:hidden">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-slate-800 flex items-center gap-2">
                  <UserX className="w-5 h-5 text-red-500" />
                  أسماء الغائبين عن الاختبار
                  <span className="bg-red-100 text-red-700 text-xs font-bold px-2 py-0.5 rounded-full">
                    {entries.length}
                  </span>
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-[1fr_130px_130px_130px_auto] gap-2 mb-2">
                <input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addStudent()}
                  placeholder="اسم الطالب الغائب"
                  className="rounded-lg border border-slate-300 px-3 py-2.5 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                />
                <input
                  value={newSeat}
                  onChange={(e) => setNewSeat(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addStudent()}
                  placeholder="رقم الجلوس"
                  className="rounded-lg border border-slate-300 px-3 py-2.5 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                />
                <select
                  value={newClass}
                  onChange={(e) => setNewClass(e.target.value)}
                  className="rounded-lg border border-slate-300 px-2 py-2.5 bg-white focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                  aria-label="الصف"
                >
                  <option value="">الصف</option>
                  {GRADES.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
                <input
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addStudent()}
                  placeholder="مادة الاختبار"
                  className="rounded-lg border border-slate-300 px-3 py-2.5 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                />
                <button
                  onClick={addStudent}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 rounded-lg flex items-center justify-center gap-1.5 text-sm font-bold transition-colors whitespace-nowrap"
                >
                  <UserPlus className="w-4 h-4" />
                  إضافة
                </button>
              </div>
              <p className="text-xs text-slate-400">
                اكتب اسم الطالب ورقم جلوسه وصفه ومادة الاختبار ثم اضغط إضافة، وكرر ذلك لكل طالب
              </p>

              {entries.length === 0 ? (
                <p className="text-center text-slate-400 text-sm py-8">
                  لم يتم تسجيل أي طالب غائب بعد
                </p>
              ) : (
                <ul className="space-y-2 mt-4">
                  {entries.map((e) => (
                    <li
                      key={e.key}
                      className="flex flex-col sm:flex-row sm:items-center gap-2 bg-red-50 border border-red-100 rounded-xl px-4 py-3"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-slate-800">{e.name}</p>
                        <p className="text-xs text-slate-500">
                          {[
                            e.seatNumber && `رقم الجلوس: ${e.seatNumber}`,
                            e.className,
                            e.subject,
                          ].filter(Boolean).join(' — ')}
                        </p>
                      </div>
                      <button
                        onClick={() => setEntries((prev) => prev.filter((x) => x.key !== e.key))}
                        className="text-red-500 hover:text-red-700 p-1.5 self-start sm:self-center transition-colors"
                        aria-label="حذف"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <button
              onClick={sendReport}
              disabled={sending}
              className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-bold py-4 rounded-2xl transition-colors shadow-lg print:hidden"
            >
              {sending ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Send className="w-5 h-5" />
              )}
              {sending ? 'جارٍ الإرسال...' : 'إرسال التقرير إلى مسؤول الغياب'}
            </button>
          </div>
        )}

        {tab === 'archive' && (
          <div className="space-y-4">
            {!selectedReport && (
              <>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 text-center">
                    <Users className="w-5 h-5 mx-auto text-red-500 mb-1.5" />
                    <p className="text-2xl font-bold text-slate-900">{todayAbsences}</p>
                    <p className="text-xs text-slate-500">طلاب غائبون اليوم</p>
                  </div>
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 text-center">
                    <FileText className="w-5 h-5 mx-auto text-emerald-600 mb-1.5" />
                    <p className="text-2xl font-bold text-slate-900">{todayReports.length}</p>
                    <p className="text-xs text-slate-500">تقارير اليوم</p>
                  </div>
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 text-center col-span-2 sm:col-span-1">
                    <Inbox className="w-5 h-5 mx-auto text-slate-500 mb-1.5" />
                    <p className="text-2xl font-bold text-slate-900">{reports.length}</p>
                    <p className="text-xs text-slate-500">إجمالي التقارير الواردة</p>
                  </div>
                </div>
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex items-center gap-3">
                  <CalendarDays className="w-5 h-5 text-slate-400 shrink-0" />
                  <HijriDatePicker value={filterDate || todayStr} onChange={setFilterDate} />
                  {filterDate && (
                    <button
                      onClick={() => setFilterDate('')}
                      className="text-sm text-emerald-700 hover:text-emerald-800 font-medium whitespace-nowrap"
                    >
                      إظهار الكل
                    </button>
                  )}
                </div>
              </>
            )}
            {selectedReport ? (
              <>
                <button
                  onClick={() => setSelectedReport(null)}
                  className="flex items-center gap-2 text-slate-600 hover:text-slate-900 text-sm font-medium print:hidden transition-colors"
                >
                  <ArrowRight className="w-4 h-4" />
                  رجوع إلى التقارير
                </button>
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                  <div className="text-center border-b-2 border-slate-800 pb-3 mb-4">
                    <h1 className="text-xl font-bold text-slate-900">تقرير الغياب عن الاختبار</h1>
                  </div>
                  <div className="flex items-start justify-between gap-4 pb-4 mb-4">
                    <div>
                      <h2 className="font-bold text-lg text-slate-900">
                        تقرير غياب — {selectedReport.committee_name}
                      </h2>
                      <p className="text-sm text-slate-500 mt-1">
                        {toHijriText(selectedReport.session_date)} — {selectedReport.session_time} — المراقب: {selectedReport.teacher_name}
                      </p>
                    </div>
                    <span className="bg-emerald-100 text-emerald-700 text-xs font-bold px-3 py-1 rounded-full whitespace-nowrap">
                      مرسل
                    </span>
                  </div>
                  <ul className="space-y-2">
                    {selectedReport.entries.map((e: AbsenceEntry, i: number) => (
                      <li
                        key={e.id}
                        className="flex items-center gap-3 bg-slate-50 rounded-xl px-4 py-3"
                      >
                        <span className="text-slate-400 text-sm font-bold w-6">{i + 1}.</span>
                        <div className="flex-1">
                          <p className="font-bold text-slate-800">{e.student_name}</p>
                          <p className="text-xs text-slate-500">
                            {[
                              e.seat_number && `رقم الجلوس: ${e.seat_number}`,
                              e.class_name,
                              e.subject,
                            ].filter(Boolean).join(' — ')}
                          </p>
                        </div>
                        {e.subject && (
                          <span className="text-xs bg-emerald-100 text-emerald-800 px-2 py-1 rounded-full whitespace-nowrap">
                            {e.subject}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                  <p className="text-sm text-slate-500 mt-4 border-t border-slate-200 pt-3">
                    إجمالي الطلاب الغائبين: <span className="font-bold text-slate-800">{selectedReport.entries.length}</span>
                  </p>
                  <div className="flex flex-wrap gap-2 mt-4">
                    <button
                      onClick={printReport}
                      className="flex items-center gap-2 bg-slate-800 hover:bg-slate-900 text-white font-medium px-4 py-2.5 rounded-xl text-sm transition-colors print:hidden"
                    >
                      <Printer className="w-4 h-4" />
                      طباعة / حفظ PDF
                    </button>
                    <button
                      onClick={() => setShareReport(selectedReport)}
                      className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium px-4 py-2.5 rounded-xl text-sm transition-colors print:hidden"
                    >
                      <Send className="w-4 h-4" />
                      مشاركة / إرسال PDF
                    </button>
                  </div>
                </div>
              </>
            ) : loadingReports ? (
              <div className="flex justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin text-slate-400" />
              </div>
            ) : filteredReports.length === 0 ? (
              <div className="text-center py-16 text-slate-400">
                <FileText className="w-12 h-12 mx-auto mb-3" />
                <p>{filterDate ? 'لا توجد تقارير في هذا اليوم' : 'لا توجد تقارير واردة بعد'}</p>
              </div>
            ) : (
              <ul className="space-y-3">
                {filteredReports.map((r) => (
                  <li key={r.id}>
                    <button
                      onClick={() => setSelectedReport(r)}
                      className="w-full text-right bg-white hover:border-emerald-300 rounded-2xl shadow-sm border border-slate-200 p-5 transition-colors group"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="font-bold text-slate-800 group-hover:text-emerald-700 transition-colors">
                            {r.committee_name}
                          </p>
                          <p className="text-xs text-slate-500 mt-1">
                            {toHijriText(r.session_date)} — {r.session_time} — {r.teacher_name}
                          </p>
                        </div>
                        <div className="text-left">
                          <span className="bg-red-100 text-red-700 text-xs font-bold px-2.5 py-1 rounded-full whitespace-nowrap">
                            {r.entries.length} غائب
                          </span>
                          <p className="text-[10px] text-slate-400 mt-1 flex items-center gap-1 justify-end">
                            <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                            مرسل
                          </p>
                        </div>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {selectedReport && (
              <button
                onClick={() => deleteReport(selectedReport.id)}
                className="w-full flex items-center justify-center gap-2 text-red-600 hover:bg-red-50 border border-red-200 font-medium py-3 rounded-xl transition-colors print:hidden"
              >
                <Trash2 className="w-4 h-4" />
                حذف التقرير
              </button>
            )}
          </div>
        )}

        {tab === 'record' && entries.length > 0 && (
          <div className="mt-6 bg-white rounded-2xl shadow-sm border border-slate-200 p-5 hidden print:block">
            <div className="text-center border-b-2 border-slate-800 pb-3 mb-4">
              <h1 className="text-xl font-bold text-slate-900">تقرير الغياب عن الاختبار</h1>
            </div>
            <h2 className="font-bold text-lg">
              اللجنة: {committeeName} — {toHijriText(sessionDate)} — {sessionTime}
            </h2>
            <p className="text-sm text-slate-500 mb-4">المراقب: {observerNames.filter((o) => o.trim()).join('، ')}</p>
            <ul className="space-y-1">
              {entries.map((e, i) => (
                <li key={e.key} className="flex gap-2 text-sm border-b border-slate-100 py-1.5">
                  <span className="w-6">{i + 1}.</span>
                  <span className="font-bold">{e.name}</span>
                  {e.seatNumber && <span className="text-slate-500">— رقم الجلوس: {e.seatNumber}</span>}
                  {e.className && <span className="text-slate-500">— {e.className}</span>}
                  {e.subject && <span className="text-slate-500">— {e.subject}</span>}
                </li>
              ))}
            </ul>
          </div>
        )}
      </main>

      {shareReport && (
        <ShareReport report={shareReport} onClose={() => setShareReport(null)} />
      )}
    </div>
  )
}
