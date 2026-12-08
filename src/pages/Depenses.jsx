import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useQuery } from '../lib/useQuery'
import { useAuth } from '../lib/AuthContext'
import { can } from '../lib/roles'
import { CATEGORIES_DEPENSE, MODES, downloadCSV, fcfa, fdate } from '../lib/format'
import { Button, Chips, Empty, ErrorBox, Field, Input, Kpi, PageHeader, Select } from '../components/UI'
import Modal from '../components/Modal'
import DataTable from '../components/DataTable'

function DepenseForm({ dep, onClose, onSaved }) {
  const [f, setF] = useState({ date: new Date().toISOString().slice(0, 10), categorie: CATEGORIES_DEPENSE[0], libelle: '', mode: 'virement', montant: '', ...dep })
  const [err, setErr] = useState('')
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const save = async () => {
    if (!f.libelle.trim() || !(Number(f.montant) >= 0) || f.montant === '') return setErr('Libellé et montant obligatoires.')
    const row = { date: f.date, categorie: f.categorie, libelle: f.libelle.trim(), mode: f.mode || null, montant: Number(f.montant) }
    const { error } = dep?.id ? await supabase.from('depenses').update(row).eq('id', dep.id) : await supabase.from('depenses').insert(row)
    if (error) return setErr(error.message)
    onSaved()
  }
  const remove = async () => {
    if (!window.confirm('Supprimer cette dépense ?')) return
    const { error } = await supabase.from('depenses').delete().eq('id', dep.id)
    if (error) return setErr(error.message)
    onSaved()
  }
  return (
    <Modal title={dep?.id ? 'Modifier la dépense' : 'Nouvelle dépense'} onClose={onClose}
      footer={<>{dep?.id && <Button variant="danger" onClick={remove}>Supprimer</Button>}<Button variant="outline" onClick={onClose}>Annuler</Button><Button onClick={save}>Enregistrer</Button></>}>
      <div className="flex flex-col gap-4">
        <Field label="Date"><Input type="date" value={f.date} onChange={set('date')} /></Field>
        <Field label="Catégorie"><Select value={f.categorie} onChange={set('categorie')}>{CATEGORIES_DEPENSE.map((c) => <option key={c}>{c}</option>)}</Select></Field>
        <Field label="Libellé"><Input value={f.libelle} onChange={set('libelle')} /></Field>
        <Field label="Paiement"><Select value={f.mode || ''} onChange={set('mode')}><option value="">—</option>{Object.entries(MODES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></Field>
        <Field label="Montant (FCFA)"><Input type="number" inputMode="numeric" min="0" value={f.montant} onChange={set('montant')} /></Field>
        <ErrorBox>{err}</ErrorBox>
      </div>
    </Modal>
  )
}

export default function Depenses() {
  const { role } = useAuth()
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7))
  const [cat, setCat] = useState('all')
  const [form, setForm] = useState(null)
  const [y, m] = month.split('-').map(Number)
  const from = `${month}-01`
  const to = new Date(y, m, 1).toISOString().slice(0, 10)

  const dep = useQuery(() => supabase.from('depenses').select('*').gte('date', from).lt('date', to).order('date', { ascending: false }), [month])
  const cmd = useQuery(() => supabase.from('commandes').select('total,created_at').neq('statut', 'annulee').gte('created_at', new Date(y, m - 1, 1).toISOString()).lt('created_at', new Date(y, m, 1).toISOString()), [month])

  const recettes = cmd.data.reduce((a, c) => a + Number(c.total), 0)
  const total = dep.data.reduce((a, d) => a + Number(d.montant), 0)
  const profit = recettes - total
  const rows = dep.data.filter((d) => cat === 'all' || d.categorie === cat)

  const exportCsv = () => downloadCSV(`depenses-${month}.csv`, [
    ['Date', 'Catégorie', 'Libellé', 'Paiement', 'Montant (FCFA)'],
    ...dep.data.map((d) => [d.date, d.categorie, d.libelle, MODES[d.mode] || '', d.montant])
  ])

  return (
    <>
      <PageHeader title="Dépenses & bénéfices" subtitle="Salaires, loyer, électricité, transport, achats matières">
        <Input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} className="w-auto" />
        <Button variant="outline" icon="download" onClick={exportCsv} disabled={!dep.data.length}>Export CSV</Button>
        {can(role, 'depenses') && <Button icon="add" onClick={() => setForm({})}>Nouvelle dépense</Button>}
      </PageHeader>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
        <Kpi label="Total recettes (CA)" icon="trending_up" value={fcfa(recettes)} sub="Commandes créées sur le mois" />
        <Kpi label="Total dépenses" icon="receipt_long" tone="text-secondary" value={fcfa(total)} />
        <Kpi label="Bénéfice net calculé" icon="account_balance_wallet" tone={profit >= 0 ? 'text-success' : 'text-error'} value={fcfa(profit)}
          sub={recettes ? `Marge nette : ${((profit / recettes) * 100).toFixed(1).replace('.', ',')} %` : 'Pas de recettes sur ce mois'} />
      </div>
      <div className="mb-4"><Chips value={cat} onChange={setCat} options={[{ value: 'all', label: 'Toutes' }, ...CATEGORIES_DEPENSE.map((c) => ({ value: c, label: c }))]} /></div>
      <ErrorBox>{dep.error || cmd.error}</ErrorBox>
      <DataTable loading={dep.loading} rows={rows} onRowClick={can(role, 'depenses') ? (d) => setForm(d) : undefined}
        empty={<Empty icon="receipt_long" title="Aucune dépense ce mois-ci" />}
        columns={[
          { label: 'Date', primary: true, render: (d) => fdate(d.date) },
          { label: 'Catégorie', render: (d) => d.categorie },
          { label: 'Libellé', render: (d) => d.libelle },
          { label: 'Paiement', render: (d) => MODES[d.mode] || '—' },
          { label: 'Montant', align: 'right', render: (d) => fcfa(d.montant) }
        ]} />
      {form && <DepenseForm dep={form.id ? form : null} onClose={() => setForm(null)} onSaved={() => { setForm(null); dep.reload() }} />}
    </>
  )
}
