import { useState } from 'react'
import Modal from './Modal'
import { Button, ErrorBox, Field, Input, Select, Textarea } from './UI'
import { supabase } from '../lib/supabase'
import { MODES, fcfa, solde } from '../lib/format'

// commandes : liste de commandes (avec paiements) ; commandeId : présélection
export default function PaymentForm({ commandes, commandeId, onClose, onSaved }) {
  const open = commandes.filter((c) => solde(c) > 0 && c.statut !== 'annulee')
  const first = commandes.find((c) => c.id === commandeId) || open[0]
  const [cid, setCid] = useState(first?.id || '')
  const cmd = commandes.find((c) => c.id === cid)
  const [montant, setMontant] = useState(first ? solde(first) : '')
  const [mode, setMode] = useState('wave')
  const [reference, setReference] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const pick = (id) => {
    setCid(id)
    const c = commandes.find((x) => x.id === id)
    if (c) setMontant(solde(c))
  }

  const save = async () => {
    setErr('')
    const m = Number(montant)
    if (!cid) return setErr('Choisissez une commande.')
    if (!(m > 0)) return setErr('Montant invalide.')
    if (cmd && m > solde(cmd)) return setErr(`Le montant dépasse le solde (${fcfa(solde(cmd))}).`)
    setBusy(true)
    const { error } = await supabase.from('paiements').insert({ commande_id: cid, montant: m, mode, reference: reference || null, note: note || null })
    if (!error) {
      await supabase.from('commande_historique').insert({
        commande_id: cid,
        message: `Paiement de ${fcfa(m)} encaissé (${MODES[mode]})`
      })
    }
    setBusy(false)
    if (error) return setErr(error.message)
    onSaved()
  }

  return (
    <Modal
      title="Encaisser un paiement"
      onClose={onClose}
      footer={<><Button variant="outline" onClick={onClose}>Annuler</Button><Button icon="payments" onClick={save} disabled={busy}>Encaisser</Button></>}
    >
      <div className="flex flex-col gap-4">
        <Field label="Commande">
          <Select value={cid} onChange={(e) => pick(e.target.value)}>
            {open.length === 0 && <option value="">Aucune commande avec solde</option>}
            {open.map((c) => (
              <option key={c.id} value={c.id}>{c.numero} — {c.client?.nom || 'Sans client'} (reste {fcfa(solde(c))})</option>
            ))}
          </Select>
        </Field>
        <Field label="Montant (FCFA)"><Input type="number" inputMode="numeric" min="0" value={montant} onChange={(e) => setMontant(e.target.value)} /></Field>
        <Field label="Mode de paiement">
          <Select value={mode} onChange={(e) => setMode(e.target.value)}>
            {Object.entries(MODES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </Select>
        </Field>
        <Field label="Référence (optionnel)"><Input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="N° transaction, reçu…" /></Field>
        <Field label="Note (optionnel)"><Textarea value={note} onChange={(e) => setNote(e.target.value)} /></Field>
        <ErrorBox>{err}</ErrorBox>
      </div>
    </Modal>
  )
}
