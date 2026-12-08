import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

export const configured = Boolean(url && key)
export const supabase = createClient(url || 'http://localhost', key || 'missing', {
  auth: { persistSession: true, autoRefreshToken: true }
})

export const COMPANY = {
  name: import.meta.env.VITE_COMPANY_NAME || 'G PRINT',
  phone: import.meta.env.VITE_COMPANY_PHONE || '',
  address: import.meta.env.VITE_COMPANY_ADDRESS || ''
}
