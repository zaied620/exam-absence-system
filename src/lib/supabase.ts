import { createClient } from '@supabase/supabase-js'

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string) || ''
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string) || ''

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-key'
)

export interface Student {
  id: string
  barcode: string
  name: string
  student_number: string | null
  class_name: string | null
  created_at: string
}

export interface AbsenceReport {
  id: string
  committee_name: string
  session_date: string
  session_time: string
  teacher_name: string
  status: 'draft' | 'sent'
  sent_at: string | null
  created_at: string
}

export interface AbsenceEntry {
  id: string
  report_id: string
  student_id: string | null
  student_name: string
  seat_number: string | null
  class_name: string | null
  subject: string | null
  note: string | null
  created_at: string
}
