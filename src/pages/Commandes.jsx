import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useQuery } from '../lib/useQuery'
import { useAuth } from '../lib/AuthContext'
import { can } from '../lib/roles'
import { PRIORITES, STATUTS, fcfa, fdate, fdatetime, num, paye, solde } from '../lib/format'
import { Badge, Button, Chips, Empty, ErrorBox, Input, PageHeader, Select } from '../components/UI'
import Modal from '../components/Modal'
import DataTable from '../components/DataTable'
import PaymentForm from '../components/PaymentForm'
import CommandeForm from './CommandeForm'
import FacturePrint, { FACTURE_SELECT } from '../components/FacturePrint'

const SELECT = '*, client:clients(nom,telephone), assigne:profiles!assigne_a(nom), paiements(id,montant,mode,date)'

export default function Commandes() {
  const { role } = useAuth()
  const [filter, setFilter] = useState('all')
  const [q, setQ] = useState('')
  const [form, setForm] = useState(null)      // { commande? }
  const [detail, setDetail] = useState(null)  // id
  const [paying, setPaying] = useState(null)  // commandeId
  const [doc, setDoc] = useState(null)        // facture à afficher

  const { data, loading, error, reload } = useQuery(() => supabase.from('commandes').select(SELECT).order('created_at', { ascending: false }), [])
  const histo = useQuery(() => detail ? supabase.from('commande_historique').select('*, auteur:profiles!auteur_id(nom)').eq('commande_id', detail).order('created_at', { ascending: false }) : Promise.resolve({ data: [] }), [detail])

  const count = (fn) => data.filter(fn).length
  const options = [
    { value: 'all', label: `Toutes (${data.length})` },
    { value: 'urgent', label: `Urgentes (${count((c) => c.priorite === 'urgente' && !['livree', 'annulee'].includes(c.statut))})` },
    { value: 'partiel', label: `Acompte partiel (${count((c) => paye(c) > 0 && solde(c) > 0)})` },
    { value: 'impaye', label: `Non soldées (${count((c) => solde(c) > 0 && c.statut !== 'annulee')})` },
    ...Object.entries(STATUTS).map(([k, v]) => ({ value: k, label: v.label }))
  ]
  const rows = data.filter((c) => {
    if (q && !`${c.numero} ${c.titre} ${c.client?.nom || ''}`.toLowerCase().includes(q.toLowerCase())) return false
    if (filter === 'all') return true
    if (filter === 'urgent') return c.priorite === 'urgente' && !['livree', 'annulee'].includes(c.statut)
    if (filter === 'partiel') return paye(c) > 0 && solde(c) > 0
    if (filter === 'impaye') return solde(c) > 0 && c.statut !== 'annulee'
    return c.statut === filter
  })
  const current = data.find((c) => c.id === detail)

  const setStatut = async (c, statut) => {
    await supabase.from('commandes').update({ statut }).eq('id', c.id)
    await supabase.from('commande_historique').insert({ commande_id: c.id, message: `Statut passé à « ${STATUTS[statut].label} »` })
    reload(); histo.reload()
  }
  const remove = async (c) => {
    if (!window.confirm(`Supprimer ${c.numero} et ses paiements ?`)) return
    const { error: e } = await supabase.from('commandes').delete().eq('id', c.id)
    if (e) return window.alert(e.message)
    setDetail(null); reload()
  }
  const makeDoc = async (c, type) => {
    let { data: ex } = await supabase.from('factures').select('id').eq('commande_id', c.id).eq('type', type).maybeSingle()
    if (!ex) {
      const ins = await supabase.from('factures').insert({ commande_id: c.id, client_id: c.client_id, type, total: c.total }).select('id').single()
      if (ins.error) return window.alert(ins.error.message + ' — vérifiez que migration_factures.sql a été exécutée dans Supabase.')
      ex = ins.data
    }
    const { data: full } = await supabase.from('factures').select(FACTURE_SELECT).eq('id', ex.id).single()
    setDoc(full)
  }
  const refresh = () => { reload(); histo.reload() }

  return (
    <>
      <PageHeader title="Gestion des commandes" subtitle="Attribution, priorités, acomptes et historique">
        {can(role, 'commandes_create') && <Button icon="add" onClick={() => setForm({})}>Nouvelle commande</Button>}
      </PageHeader>
      <div className="flex flex-col gap-3 mb-4">
        <Input type="search" placeholder="Rechercher un numéro, un client, une prestation…" value={q} onChange={(e) => setQ(e.target.value)} />
        <Chips options={options} value={filter} onChange={setFilter} />
      </div>
      <ErrorBox>{error}</ErrorBox>
      <DataTable loading={loading} rows={rows} onRowClick={(c) => setDetail(c.id)}
        empty={<Empty icon="shopping_bag" title="Aucune commande" hint="Créez une commande ou convertissez un devis." />}
        columns={[
          { label: 'Commande', primary: true, render: (c) => <div><span className="font-mono text-[13px] text-primary">{c.numero}</span><div className="text-[13px] text-muted font-normal">{c.titre}</div></div> },
          { label: 'Client', render: (c) => c.client?.nom || '—' },
          { label: 'Assigné', render: (c) => c.assigne?.nom || '—' },
          { label: 'Livraison', render: (c) => fdate(c.date_livraison) },
          { label: 'Priorité', render: (c) => <Badge tone={PRIORITES[c.priorite].tone}>{PRIORITES[c.priorite].label}</Badge> },
          { label: 'Payé / Total', align: 'right', render: (c) => `${num(paye(c))} / ${num(c.total)} F` },
          { label: 'Statut', render: (c) => <Badge tone={STATUTS[c.statut].tone}>{STATUTS[c.statut].label}</Badge> }
        ]} />

      {current && (
        <Modal title={current.numero} wide onClose={() => setDetail(null)}
          footer={<>
            {can(role, 'commandes_delete') && <Button variant="danger" icon="delete" onClick={() => remove(current)}>Supprimer</Button>}
            {can(role, 'commandes_update') && <Button variant="outline" icon="edit" onClick={() => setForm({ commande: current })}>Modifier</Button>}
            {can(role, 'caisse') && <Button variant="outline" icon="description" onClick={() => makeDoc(current, 'proforma')}>Pro forma</Button>}
            {can(role, 'caisse') && <Button variant="outline" icon="receipt" onClick={() => makeDoc(current, 'facture')}>Facture</Button>}
            {can(role, 'caisse') && solde(current) > 0 && <Button icon="payments" onClick={() => setPaying(current.id)}>Encaisser</Button>}
          </>}>
          <div className="flex flex-col gap-5">
            <div>
              <p className="font-semibold">{current.titre}</p>
              <p className="text-[13px] text-muted">{current.client?.nom || 'Sans client'}{current.categorie ? ` · ${current.categorie}` : ''}</p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[13px]">
              <div><p className="text-muted">Total</p><p className="font-semibold tabular-nums">{fcfa(current.total)}</p></div>
              <div><p className="text-muted">Encaissé</p><p className="font-semibold tabular-nums text-success">{fcfa(paye(current))}</p></div>
              <div><p className="text-muted">Reste</p><p className={`font-semibold tabular-nums ${solde(current) ? 'text-error' : ''}`}>{fcfa(solde(current))}</p></div>
              <div><p className="text-muted">Livraison</p><p className="font-semibold">{fdatetime(current.date_livraison)}</p></div>
            </div>
            {can(role, 'commandes_update') && (
              <label className="flex flex-col gap-1.5 max-w-xs">
                <span className="text-[13px] font-medium text-muted">Changer le statut</span>
                <Select value={current.statut} onChange={(e) => setStatut(current, e.target.value)}>
                  {Object.entries(STATUTS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </Select>
              </label>
            )}
            <div>
              <h3 className="font-headline font-semibold mb-2">Historique</h3>
              {histo.data.length === 0 ? <p className="text-[13px] text-muted">Aucune activité.</p> : (
                <ul className="flex flex-col gap-2">
                  {histo.data.map((h) => (
                    <li key={h.id} className="text-[13px] border-l-2 border-line pl-3">
                      <p>{h.message}</p>
                      <p className="text-xs text-muted">{h.auteur?.nom ? `Par ${h.auteur.nom} · ` : ''}{fdatetime(h.created_at)}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </Modal>
      )}
      {doc && <FacturePrint facture={doc} onClose={() => setDoc(null)} />}
      {form && <CommandeForm commande={form.commande} onClose={() => setForm(null)} onSaved={() => { setForm(null); refresh() }} />}
      {paying && <PaymentForm commandes={data} commandeId={paying} onClose={() => setPaying(null)} onSaved={() => { setPaying(null); refresh() }} />}
    </>
  )
}
