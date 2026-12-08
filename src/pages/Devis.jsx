import { useState } from 'react'
import { createPortal } from 'react-dom'
import { supabase, COMPANY } from '../lib/supabase'
import { useQuery } from '../lib/useQuery'
import { useAuth } from '../lib/AuthContext'
import { can } from '../lib/roles'
import { fcfa, fdate, waLink } from '../lib/format'
import { Badge, Button, Empty, ErrorBox, Field, Icon, Input, PageHeader, Select } from '../components/UI'
import Modal from '../components/Modal'
import DataTable from '../components/DataTable'
import CommandeForm from './CommandeForm'

const DEVIS_STATUTS = {
  brouillon: { label: 'Brouillon', tone: 'neutral' },
  envoye: { label: 'Envoyé', tone: 'info' },
  accepte: { label: 'Accepté', tone: 'success' },
  refuse: { label: 'Refusé', tone: 'error' },
  converti: { label: 'Converti en commande', tone: 'primary' }
}

export const calc = (lignes, remise, tva) => {
  const ht = lignes.reduce((s, l) => s + (Number(l.qte) || 0) * (Number(l.pu) || 0), 0)
  const rem = ht * ((Number(remise) || 0) / 100)
  const base = ht - rem
  const t = base * ((Number(tva) || 0) / 100)
  return { ht, rem, tva: t, ttc: base + t }
}

function DevisForm({ devis, onClose, onSaved }) {
  const clients = useQuery(() => supabase.from('clients').select('id,nom').order('nom'), [])
  const [f, setF] = useState({
    client_id: devis?.client_id || '', remise_pct: devis?.remise_pct ?? 0, tva_pct: devis?.tva_pct ?? 18,
    validite: devis?.validite || '', statut: devis?.statut || 'brouillon'
  })
  const [lignes, setLignes] = useState(devis?.lignes?.length ? devis.lignes : [{ desc: '', qte: 1, pu: '' }])
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const t = calc(lignes, f.remise_pct, f.tva_pct)
  const setL = (i, k, v) => setLignes(lignes.map((l, j) => (j === i ? { ...l, [k]: v } : l)))

  const save = async () => {
    const clean = lignes.filter((l) => l.desc.trim())
    if (!clean.length) return setErr('Ajoutez au moins une ligne.')
    setBusy(true)
    const row = {
      client_id: f.client_id || null, lignes: clean, remise_pct: Number(f.remise_pct) || 0, tva_pct: Number(f.tva_pct) || 0,
      validite: f.validite || null, statut: f.statut, total_ht: t.ht, total_ttc: t.ttc
    }
    const { error } = devis ? await supabase.from('devis').update(row).eq('id', devis.id) : await supabase.from('devis').insert(row)
    setBusy(false)
    if (error) return setErr(error.message)
    onSaved()
  }

  return (
    <Modal title={devis ? `Modifier ${devis.numero}` : 'Nouveau devis'} wide onClose={onClose}
      footer={<><Button variant="outline" onClick={onClose}>Annuler</Button><Button onClick={save} disabled={busy}>Enregistrer</Button></>}>
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Client destinataire">
            <Select value={f.client_id} onChange={(e) => setF({ ...f, client_id: e.target.value })}>
              <option value="">— Choisir —</option>
              {clients.data.map((c) => <option key={c.id} value={c.id}>{c.nom}</option>)}
            </Select>
          </Field>
          <Field label="Validité du devis"><Input type="date" value={f.validite} onChange={(e) => setF({ ...f, validite: e.target.value })} /></Field>
        </div>

        <div className="flex flex-col gap-3">
          <span className="text-[13px] font-medium text-muted">Prestations</span>
          {lignes.map((l, i) => (
            <div key={i} className="grid grid-cols-[1fr_88px_120px_44px] gap-2 items-start max-sm:grid-cols-2">
              <Input className="max-sm:col-span-2" placeholder="Prestation / support" value={l.desc} onChange={(e) => setL(i, 'desc', e.target.value)} />
              <Input type="number" inputMode="decimal" min="0" placeholder="Qté" value={l.qte} onChange={(e) => setL(i, 'qte', e.target.value)} />
              <Input type="number" inputMode="numeric" min="0" placeholder="P.U. FCFA" value={l.pu} onChange={(e) => setL(i, 'pu', e.target.value)} />
              <button type="button" aria-label="Supprimer la ligne" onClick={() => setLignes(lignes.filter((_, j) => j !== i))} className="w-11 h-11 rounded hover:bg-error-container text-error max-sm:col-span-2 max-sm:w-full"><Icon name="delete" /></button>
            </div>
          ))}
          <Button variant="outline" icon="add" onClick={() => setLignes([...lignes, { desc: '', qte: 1, pu: '' }])} className="self-start">Ajouter une ligne</Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Field label="Remise (%)"><Input type="number" inputMode="decimal" min="0" max="100" value={f.remise_pct} onChange={(e) => setF({ ...f, remise_pct: e.target.value })} /></Field>
          <Field label="TVA"><Select value={f.tva_pct} onChange={(e) => setF({ ...f, tva_pct: e.target.value })}><option value="18">TVA 18 % (Sénégal / UEMOA)</option><option value="0">Exonéré (0 %)</option></Select></Field>
          <Field label="Statut"><Select value={f.statut} onChange={(e) => setF({ ...f, statut: e.target.value })}>{Object.entries(DEVIS_STATUTS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</Select></Field>
        </div>

        <div className="rounded bg-low p-4 text-sm flex flex-col gap-1 tabular-nums">
          <div className="flex justify-between"><span className="text-muted">Sous-total HT</span><span>{fcfa(t.ht)}</span></div>
          <div className="flex justify-between"><span className="text-muted">Remise</span><span>-{fcfa(t.rem)}</span></div>
          <div className="flex justify-between"><span className="text-muted">TVA</span><span>{fcfa(t.tva)}</span></div>
          <div className="flex justify-between font-semibold text-base pt-1 border-t border-line mt-1"><span>Net à payer TTC</span><span>{fcfa(t.ttc)}</span></div>
        </div>
        <ErrorBox>{err}</ErrorBox>
      </div>
    </Modal>
  )
}

function DevisPrint({ devis, onClose }) {
  const t = calc(devis.lignes, devis.remise_pct, devis.tva_pct)
  const doc = (
    <div className="text-sm text-black">
      <div className="flex justify-between items-start gap-4 mb-6">
        <div><h2 className="font-headline font-bold text-2xl text-primary">{COMPANY.name}</h2><p>{COMPANY.address}</p><p>{COMPANY.phone}</p></div>
        <div className="text-right"><h3 className="font-headline font-semibold text-xl">DEVIS</h3><p className="font-mono">{devis.numero}</p><p>Date : {fdate(devis.created_at)}</p>{devis.validite && <p>Valable jusqu'au {fdate(devis.validite)}</p>}</div>
      </div>
      <p className="mb-4"><span className="text-muted">Client :</span> <strong>{devis.client?.nom || '—'}</strong></p>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse mb-4">
          <thead><tr className="bg-low text-left"><th className="p-2">Prestation</th><th className="p-2 text-right">Qté</th><th className="p-2 text-right">P.U.</th><th className="p-2 text-right">Total HT</th></tr></thead>
          <tbody>{devis.lignes.map((l, i) => (
            <tr key={i} className="border-b border-line"><td className="p-2">{l.desc}</td><td className="p-2 text-right tabular-nums">{l.qte}</td><td className="p-2 text-right tabular-nums">{fcfa(l.pu)}</td><td className="p-2 text-right tabular-nums">{fcfa(l.qte * l.pu)}</td></tr>
          ))}</tbody>
        </table>
      </div>
      <div className="ml-auto w-full sm:w-72 flex flex-col gap-1 tabular-nums">
        <div className="flex justify-between"><span>Sous-total HT</span><span>{fcfa(t.ht)}</span></div>
        {devis.remise_pct > 0 && <div className="flex justify-between"><span>Remise ({devis.remise_pct} %)</span><span>-{fcfa(t.rem)}</span></div>}
        <div className="flex justify-between"><span>TVA ({devis.tva_pct} %)</span><span>{fcfa(t.tva)}</span></div>
        <div className="flex justify-between font-bold text-base border-t border-black pt-1"><span>Net à payer TTC</span><span>{fcfa(t.ttc)}</span></div>
      </div>
    </div>
  )
  return (
    <>
      <Modal title={`Aperçu ${devis.numero}`} wide onClose={onClose}
        footer={<><Button variant="outline" onClick={onClose}>Fermer</Button><Button icon="picture_as_pdf" onClick={() => window.print()}>Imprimer / Enregistrer en PDF</Button></>}>
        {doc}
      </Modal>
      {createPortal(<div className="print-only">{doc}</div>, document.body)}
    </>
  )
}

export default function Devis() {
  const { role } = useAuth()
  const [form, setForm] = useState(null)
  const [print, setPrint] = useState(null)
  const [convert, setConvert] = useState(null)
  const { data, loading, error, reload } = useQuery(() => supabase.from('devis').select('*, client:clients(nom,telephone,email)').order('created_at', { ascending: false }), [])
  const w = can(role, 'devis')

  const remove = async (d) => {
    if (!window.confirm(`Supprimer ${d.numero} ?`)) return
    const { error: e } = await supabase.from('devis').delete().eq('id', d.id)
    if (e) return window.alert(e.message)
    reload()
  }
  const send = async (d) => {
    const msg = `Bonjour ${d.client?.nom || ''}, voici votre devis ${d.numero} de ${COMPANY.name} : ${fcfa(d.total_ttc)} TTC.`
    window.open(waLink(d.client?.telephone, msg), '_blank')
    if (d.statut === 'brouillon') { await supabase.from('devis').update({ statut: 'envoye' }).eq('id', d.id); reload() }
  }
  const markConverted = async (d) => { await supabase.from('devis').update({ statut: 'converti' }).eq('id', d.id); reload() }

  return (
    <>
      <PageHeader title="Gestion des devis" subtitle="Chiffrage, remises, TVA, conversion en commande et envoi WhatsApp">
        {w && <Button icon="add" onClick={() => setForm({})}>Nouveau devis</Button>}
      </PageHeader>
      <ErrorBox>{error}</ErrorBox>
      <DataTable loading={loading} rows={data}
        empty={<Empty icon="request_quote" title="Aucun devis" hint="Créez votre premier devis." />}
        columns={[
          { label: 'Devis', primary: true, render: (d) => <span className="font-mono text-[13px] text-primary">{d.numero}</span> },
          { label: 'Client', render: (d) => d.client?.nom || '—' },
          { label: 'Date', render: (d) => fdate(d.created_at) },
          { label: 'Total TTC', align: 'right', render: (d) => fcfa(d.total_ttc) },
          { label: 'Statut', render: (d) => <Badge tone={DEVIS_STATUTS[d.statut].tone}>{DEVIS_STATUTS[d.statut].label}</Badge> },
          { label: 'Actions', render: (d) => (
            <div className="flex flex-wrap gap-1 justify-end">
              <button type="button" title="Imprimer / PDF" onClick={() => setPrint(d)} className="w-10 h-10 rounded hover:bg-container"><Icon name="picture_as_pdf" /></button>
              {d.client?.telephone && <button type="button" title="Envoyer par WhatsApp" onClick={() => send(d)} className="w-10 h-10 rounded hover:bg-container"><Icon name="send" /></button>}
              {w && d.statut !== 'converti' && <button type="button" title="Convertir en commande" onClick={() => setConvert(d)} className="w-10 h-10 rounded hover:bg-container"><Icon name="shopping_bag" /></button>}
              {w && <button type="button" title="Modifier" onClick={() => setForm(d)} className="w-10 h-10 rounded hover:bg-container"><Icon name="edit" /></button>}
              {w && <button type="button" title="Supprimer" onClick={() => remove(d)} className="w-10 h-10 rounded hover:bg-error-container text-error"><Icon name="delete" /></button>}
            </div>
          ) }
        ]} />
      {form && <DevisForm devis={form.id ? form : null} onClose={() => setForm(null)} onSaved={() => { setForm(null); reload() }} />}
      {print && <DevisPrint devis={print} onClose={() => setPrint(null)} />}
      {convert && (
        <CommandeForm
          prefill={{ devis_id: convert.id, client_id: convert.client_id, total: Math.round(convert.total_ttc), titre: convert.lignes.map((l) => l.desc).join(' + ') }}
          onClose={() => setConvert(null)}
          onSaved={() => { markConverted(convert); setConvert(null) }} />
      )}
    </>
  )
}
