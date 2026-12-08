import { useState } from 'react'
import Modal from '../components/Modal'
import { Button, ErrorBox, Field, Input, Select, Textarea } from '../components/UI'
import { supabase } from '../lib/supabase'
import { useQuery } from '../lib/useQuery'
import { CATEGORIES_PRESTATION, PRIORITES, STATUTS, toLocalInput } from '../lib/format'

export default function CommandeForm({ commande, prefill = {}, onClose, onSaved }) {
  const clients = useQuery(() => supabase.from('clients').select('id,nom').order('nom'), [])
  const team = useQuery(() => supabase.from('profiles').select('id,nom,role').eq('actif', true).order('nom'), [])
  const c = commande
  const [f, setF] = useState({
    client_id: c?.client_id || prefill.client_id || '',
    titre: c?.titre || prefill.titre || '',
    categorie: c?.categorie || '',
    assigne_a: c?.assigne_a || '',
    priorite: c?.priorite || 'normale',
    statut: c?.statut || 'attente_bat',
    date_livraison: toLocalInput(c?.date_livraison),
    total: c?.total ?? prefill.total ?? '',
    notes: c?.notes || '',
    devis_id: c?.devis_id || prefill.devis_id || null
  })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const save = async () => {
    setErr('')
    if (!f.titre.trim()) return setErr('Indiquez la prestation.')
    const row = {
      client_id: f.client_id || null, titre: f.titre.trim(), categorie: f.categorie || null,
      assigne_a: f.assigne_a || null, priorite: f.priorite, statut: f.statut,
      date_livraison: f.date_livraison ? new Date(f.date_livraison).toISOString() : null,
      total: Number(f.total) || 0, notes: f.notes || null, devis_id: f.devis_id
    }
    setBusy(true)
    let error
    if (c) {
      ;({ error } = await supabase.from('commandes').update(row).eq('id', c.id))
      if (!error && c.statut !== row.statut) {
        await supabase.from('commande_historique').insert({ commande_id: c.id, message: `Statut passé à « ${STATUTS[row.statut].label} »` })
      }
    } else {
      const res = await supabase.from('commandes').insert(row).select('id').single()
      error = res.error
      if (!error) await supabase.from('commande_historique').insert({ commande_id: res.data.id, message: prefill.devis_id ? 'Commande créée depuis un devis' : 'Commande créée' })
    }
    setBusy(false)
    if (error) return setErr(error.message)
    onSaved()
  }

  return (
    <Modal title={c ? `Modifier ${c.numero}` : 'Nouvelle commande'} onClose={onClose}
      footer={<><Button variant="outline" onClick={onClose}>Annuler</Button><Button onClick={save} disabled={busy}>Enregistrer</Button></>}>
      <div className="flex flex-col gap-4">
        <Field label="Client">
          <Select value={f.client_id} onChange={set('client_id')}>
            <option value="">— Sans client —</option>
            {clients.data.map((x) => <option key={x.id} value={x.id}>{x.nom}</option>)}
          </Select>
        </Field>
        <Field label="Prestation / description"><Input value={f.titre} onChange={set('titre')} placeholder="Ex. 4 Kakemonos + 2 000 Flyers A5" /></Field>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Pôle de production">
            <Select value={f.categorie} onChange={set('categorie')}>
              <option value="">—</option>
              {CATEGORIES_PRESTATION.map((x) => <option key={x}>{x}</option>)}
            </Select>
          </Field>
          <Field label="Assigné à">
            <Select value={f.assigne_a} onChange={set('assigne_a')}>
              <option value="">— Personne —</option>
              {team.data.map((x) => <option key={x.id} value={x.id}>{x.nom || x.id.slice(0, 6)} ({x.role})</option>)}
            </Select>
          </Field>
          <Field label="Priorité">
            <Select value={f.priorite} onChange={set('priorite')}>{Object.entries(PRIORITES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</Select>
          </Field>
          <Field label="Statut">
            <Select value={f.statut} onChange={set('statut')}>{Object.entries(STATUTS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</Select>
          </Field>
          <Field label="Livraison prévue"><Input type="datetime-local" value={f.date_livraison} onChange={set('date_livraison')} /></Field>
          <Field label="Montant total (FCFA)"><Input type="number" inputMode="numeric" min="0" value={f.total} onChange={set('total')} /></Field>
        </div>
        <Field label="Notes"><Textarea value={f.notes} onChange={set('notes')} /></Field>
        <ErrorBox>{err}</ErrorBox>
      </div>
    </Modal>
  )
}
