const nf = new Intl.NumberFormat('fr-FR')

export const fcfa = (n) => `${nf.format(Math.round(Number(n) || 0)).replace(/[\u202f\u00a0]/g, '\u00a0')}\u00a0FCFA`
export const num = (n) => nf.format(Number(n) || 0)

export const fdate = (d) =>
  d ? new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'
export const fdatetime = (d) =>
  d
    ? new Date(d).toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
    : '—'
export const fsize = (b) => {
  if (!b) return '—'
  if (b < 1024) return `${b} o`
  if (b < 1048576) return `${Math.round(b / 1024)} Ko`
  return `${(b / 1048576).toFixed(1).replace('.', ',')} Mo`
}
export const toLocalInput = (d) => {
  if (!d) return ''
  const x = new Date(d)
  x.setMinutes(x.getMinutes() - x.getTimezoneOffset())
  return x.toISOString().slice(0, 16)
}

export const STATUTS = {
  attente_bat: { label: 'En attente (BAT)', tone: 'warning' },
  impression: { label: 'Impression', tone: 'info' },
  finition: { label: 'Finition', tone: 'info' },
  pret: { label: 'Prêt', tone: 'primary' },
  livree: { label: 'Livrée', tone: 'success' },
  annulee: { label: 'Annulée', tone: 'error' }
}
export const ETAPES = ['attente_bat', 'impression', 'finition', 'pret']

export const PRIORITES = {
  normale: { label: 'Normale', tone: 'neutral' },
  haute: { label: 'Haute', tone: 'warning' },
  urgente: { label: 'Urgente', tone: 'error' }
}

export const MODES = {
  wave: 'Wave',
  orange_money: 'Orange Money',
  especes: 'Espèces',
  virement: 'Virement'
}

export const CATEGORIES_PRESTATION = [
  'Impression numérique', 'Impression grand format', 'Bâches & banderoles', 'Flyers & affiches',
  'Cartes de visite', 'Dépliants', 'Kakemonos', 'Autocollants & stickers', 'Sérigraphie',
  'Broderie & textile', 'Packaging & étiquettes', 'Conception graphique'
]
export const CATEGORIES_DEPENSE = [
  'Matières premières', 'Salaires', 'Loyer', 'Électricité', 'Transport', 'Autres'
]
export const CATEGORIES_STOCK = ['Papiers', 'Encres', 'Bâches & Vinyles', 'Supports & Consommables']

export const paye = (cmd) => (cmd.paiements || []).reduce((s, p) => s + Number(p.montant), 0)
export const solde = (cmd) => Math.max(0, Number(cmd.total) - paye(cmd))

export const stockEtat = (i) => {
  const q = Number(i.quantite), s = Number(i.seuil)
  if (q <= s / 2) return { label: 'Critique', tone: 'error' }
  if (q <= s) return { label: 'Bas', tone: 'warning' }
  return { label: 'Disponible', tone: 'success' }
}

export const waLink = (phone, text) => {
  const p = String(phone || '').replace(/[^\d]/g, '')
  return `https://wa.me/${p}?text=${encodeURIComponent(text)}`
}

export const downloadCSV = (name, rows) => {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const csv = '\ufeff' + rows.map((r) => r.map(esc).join(';')).join('\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  a.download = name
  a.click()
  URL.revokeObjectURL(a.href)
}
