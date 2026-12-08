import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useQuery } from '../lib/useQuery'
import { useAuth } from '../lib/AuthContext'
import { can } from '../lib/roles'
import { fcfa, solde, paye, waLink } from '../lib/format'
import { Badge, Button, Chips, Empty, ErrorBox, Field, Input, Kpi, PageHeader, Select, Textarea, Icon } from '../components/UI'
import Modal from '../components/Modal'
import DataTable from '../components/DataTable'

function ClientForm({ client, onClose, onSaved }) {
  const [f, setF] = useState({ nom: '', type: 'entreprise', adresse: '', telephone: '', email: '', notes: '', ...client })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const save = async () => {
    if (!f.nom.trim()) return setErr('Le nom est obligatoire.')
    setBusy(true)
    const row = { nom: f.nom.trim(), type: f.type, adresse: f.adresse || null, telephone: f.telephone || null, email: f.email || null, notes: f.notes || null }
    const { error } = client?.id ? await supabase.from('clients').update(row).eq('id', client.id) : await supabase.from('clients').insert(row)
    setBusy(false)
    if (error) return setErr(error.message)
    onSaved()
  }
  const remove = async () => {
    if (!window.confirm(`Supprimer ${client.nom} ?`)) return
    const { error } = await supabase.from('clients').delete().eq('id', client.id)
    if (error) return setErr(error.message)
    onSaved()
  }

  return (
    <Modal title={client?.id ? 'Fiche client' : 'Nouveau client'} onClose={onClose}
      footer={<>{client?.id && <Button variant="danger" onClick={remove}>Supprimer</Button>}<Button variant="outline" onClick={onClose}>Annuler</Button><Button onClick={save} disabled={busy}>Enregistrer</Button></>}>
      <div className="flex flex-col gap-4">
        <Field label="Nom / Raison sociale"><Input value={f.nom} onChange={set('nom')} /></Field>
        <Field label="Type"><Select value={f.type} onChange={set('type')}><option value="entreprise">Entreprise</option><option value="particulier">Particulier</option></Select></Field>
        <Field label="Téléphone (avec indicatif)"><Input type="tel" inputMode="tel" value={f.telephone || ''} onChange={set('telephone')} placeholder="+221 77 000 00 00" /></Field>
        <Field label="Email"><Input type="email" value={f.email || ''} onChange={set('email')} /></Field>
        <Field label="Adresse"><Input value={f.adresse || ''} onChange={set('adresse')} /></Field>
        <Field label="Notes"><Textarea value={f.notes || ''} onChange={set('notes')} /></Field>
        <ErrorBox>{err}</ErrorBox>
      </div>
    </Modal>
  )
}

export default function Clients() {
  const { role } = useAuth()
  const [type, setType] = useState('all')
  const [q, setQ] = useState('')
  const [form, setForm] = useState(null)
  const cl = useQuery(() => supabase.from('clients').select('*').order('nom'), [])
  const cm = useQuery(() => supabase.from('commandes').select('client_id,total,statut,paiements(montant)').neq('statut', 'annulee'), [])

  const stats = {}
  cm.data.forEach((c) => {
    const s = (stats[c.client_id] ||= { ca: 0, solde: 0, n: 0 })
    s.ca += Number(c.total); s.solde += solde(c); s.n += 1
  })
  const rows = cl.data.filter((c) => (type === 'all' || c.type === type) && `${c.nom} ${c.telephone || ''}`.toLowerCase().includes(q.toLowerCase()))
  const encours = Object.values(stats).reduce((a, s) => a + s.solde, 0)
  const enRetard = Object.values(stats).filter((s) => s.solde > 0).length
  const panier = cm.data.length ? cm.data.reduce((a, c) => a + Number(c.total), 0) / cm.data.length : 0
  const reload = () => { cl.reload(); cm.reload() }

  return (
    <>
      <PageHeader title="Clients (CRM)" subtitle="Particuliers, entreprises et suivi des paiements">
        {can(role, 'clients') && <Button icon="person_add" onClick={() => setForm({})}>Nouveau client</Button>}
      </PageHeader>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
        <Kpi label="Portefeuille clients" icon="groups" value={`${cl.data.length} clients`} sub={`${cl.data.filter((c) => c.type === 'entreprise').length} entreprises · ${cl.data.filter((c) => c.type === 'particulier').length} particuliers`} />
        <Kpi label="Encours à relancer" icon="notifications_active" tone="text-error" value={fcfa(encours)} sub={`${enRetard} client(s) avec un solde`} />
        <Kpi label="Panier moyen" icon="analytics" tone="text-secondary" value={fcfa(panier)} sub="Moyenne par commande" />
      </div>
      <div className="flex flex-col gap-3 mb-4">
        <Input type="search" placeholder="Rechercher un client ou un numéro…" value={q} onChange={(e) => setQ(e.target.value)} />
        <Chips value={type} onChange={setType} options={[{ value: 'all', label: 'Tous' }, { value: 'entreprise', label: 'Entreprises' }, { value: 'particulier', label: 'Particuliers' }]} />
      </div>
      <ErrorBox>{cl.error || cm.error}</ErrorBox>
      <DataTable loading={cl.loading || cm.loading} rows={rows} onRowClick={can(role, 'clients') ? (c) => setForm(c) : undefined}
        empty={<Empty icon="groups" title="Aucun client" hint="Ajoutez votre premier client." />}
        columns={[
          { label: 'Client', primary: true, render: (c) => <div>{c.nom}<div className="text-[13px] text-muted font-normal">{c.adresse}</div></div> },
          { label: 'Type', render: (c) => <Badge tone={c.type === 'entreprise' ? 'primary' : 'neutral'}>{c.type === 'entreprise' ? 'Entreprise' : 'Particulier'}</Badge> },
          { label: 'Téléphone', render: (c) => c.telephone || '—' },
          { label: 'CA', align: 'right', render: (c) => fcfa(stats[c.id]?.ca || 0) },
          { label: 'Solde', align: 'right', render: (c) => {
            const s = stats[c.id]?.solde || 0
            return s > 0
              ? <span className="inline-flex items-center gap-2 text-error">{fcfa(s)}
                  {c.telephone && <a onClick={(e) => e.stopPropagation()} href={waLink(c.telephone, `Bonjour ${c.nom}, un solde de ${fcfa(s)} reste à régler chez G PRINT. Merci !`)} target="_blank" rel="noreferrer" aria-label="Relance WhatsApp" className="w-9 h-9 inline-flex items-center justify-center rounded hover:bg-error-container"><Icon name="chat" size={18} /></a>}
                </span>
              : <span className="text-success">À jour</span>
          } }
        ]} />
      {form && <ClientForm client={form.id ? form : null} onClose={() => setForm(null)} onSaved={() => { setForm(null); reload() }} />}
    </>
  )
}
