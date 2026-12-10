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
  address: import.meta.env.VITE_COMPANY_ADDRESS || '',
  legal: import.meta.env.VITE_COMPANY_LEGAL || '', // ex. NINEA 000000000 / RC SN.DKR.2026.A.00000
  bank: import.meta.env.VITE_COMPANY_BANK || '', // ex. Ecobank : 000 000 000 000
  terms:
    import.meta.env.VITE_PAYMENT_TERMS ||
    "Un acompte de 50% du montant total est exigible à la commande. Le solde de 50% est dû à la livraison des prestations."
}
