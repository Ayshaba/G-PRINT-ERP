import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useQuery } from '../lib/useQuery'
import { useAuth } from '../lib/AuthContext'
import { can } from '../lib/roles'
import { CATEGORIES_STOCK, fdatetime, num, stockEtat } from '../lib/format'
import { Badge, Button, Card, Chips, Empty, ErrorBox, Field, Icon, Input, PageHeader, Select } from '../components/UI'
import Modal from '../components/Modal'
import DataTable from '../components/DataTable'

function ItemForm({ item, onClose, onSaved }) {
  const [f, setF] = useState({ nom: '', categorie: CATEGORIES_STOCK[0], fournisseur: '', unite: 'rouleau', quantite: 0, seuil: 0, ...item })
  const [err, setErr] = useState('')
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const save = async () => {
    if (!f.nom.trim()) return setErr('Le nom est obligatoire.')
    const row = { nom: f.nom.trim(), categorie: f.categorie, fournisseur: f.fournisseur || null, unite: f.unite || 'unité', seuil: Number(f.seuil) || 0 }
    // La quantité ne se modifie que par les mouvements, sauf à la création (stock initial)
    const { error } = item?.id ? await supabase.from('stock_items').update(row).eq('id', item.id) : await supabase.from('stock_items').insert({ ...row, quantite: Number(f.quantite) || 0 })
    if (error) return setErr(error.message)
    onSaved()
  }
  const remove = async () => {
    if (!window.confirm(`Supprimer ${item.nom} ?`)) return
    const { error } = await supabase.from('stock_items').delete().eq('id', item.id)
    if (error) return setErr(error.message)
    onSaved()
  }
  return (
    <Modal title={item?.id ? 'Modifier la matière' : 'Nouvelle matière'} onClose={onClose}
      footer={<>{item?.id && <Button variant="danger" onClick={remove}>Supprimer</Button>}<Button variant="outline" onClick={onClose}>Annuler</Button><Button onClick={save}>Enregistrer</Button></>}>
      <div className="flex flex-col gap-4">
        <Field label="Matière / support"><Input value={f.nom} onChange={set('nom')} placeholder="Ex. Bâche PVC 440g (rouleau 3,2m)" /></Field>
        <Field label="Catégorie"><Select value={f.categorie} onChange={set('categorie')}>{CATEGORIES_STOCK.map((c) => <option key={c}>{c}</option>)}</Select></Field>
        <Field label="Fournisseur"><Input value={f.fournisseur || ''} onChange={set('fournisseur')} /></Field>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Field label="Unité"><Input value={f.unite} onChange={set('unite')} placeholder="rouleau, rame, bidon…" /></Field>
          {!item?.id && <Field label="Stock initial"><Input type="number" inputMode="decimal" min="0" value={f.quantite} onChange={set('quantite')} /></Field>}
          <Field label="Seuil d'alerte"><Input type="number" inputMode="decimal" min="0" value={f.seuil} onChange={set('seuil')} /></Field>
        </div>
        <ErrorBox>{err}</ErrorBox>
      </div>
    </Modal>
  )
}

function MoveForm({ items, onClose, onSaved }) {
  const [f, setF] = useState({ item_id: items[0]?.id || '', type: 'sortie', quantite: '', reference: '' })
  const [err, setErr] = useState('')
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const save = async () => {
    const q = Number(f.quantite)
    if (!f.item_id || !(q > 0)) return setErr('Choisissez une matière et une quantité.')
    const { error } = await supabase.from('stock_mouvements').insert({ item_id: f.item_id, type: f.type, quantite: q, reference: f.reference || null })
    if (error) return setErr(error.message)
    onSaved()
  }
  return (
    <Modal title="Entrée / Sortie de stock" onClose={onClose}
      footer={<><Button variant="outline" onClick={onClose}>Annuler</Button><Button onClick={save}>Enregistrer</Button></>}>
      <div className="flex flex-col gap-4">
        <Field label="Matière"><Select value={f.item_id} onChange={set('item_id')}>{items.map((i) => <option key={i.id} value={i.id}>{i.nom} ({num(i.quantite)} {i.unite})</option>)}</Select></Field>
        <Field label="Type"><Select value={f.type} onChange={set('type')}><option value="sortie">Sortie (consommation)</option><option value="entree">Entrée (réception)</option></Select></Field>
        <Field label="Quantité"><Input type="number" inputMode="decimal" min="0" value={f.quantite} onChange={set('quantite')} /></Field>
        <Field label="Référence"><Input value={f.reference} onChange={set('reference')} placeholder="N° commande, bon de livraison…" /></Field>
        <ErrorBox>{err}</ErrorBox>
      </div>
    </Modal>
  )
}

export default function Stocks() {
  const { role } = useAuth()
  const [cat, setCat] = useState('all')
  const [form, setForm] = useState(null)
  const [move, setMove] = useState(false)
  const items = useQuery(() => supabase.from('stock_items').select('*').order('nom'), [])
  const mv = useQuery(() => supabase.from('stock_mouvements').select('*, item:stock_items(nom,unite), auteur:profiles!auteur_id(nom)').order('created_at', { ascending: false }).limit(20), [])
  const rows = items.data.filter((i) => cat === 'all' || i.categorie === cat)
  const reload = () => { items.reload(); mv.reload() }

  return (
    <>
      <PageHeader title="Stocks & Matières premières" subtitle="Papiers, encres, bâches, vinyles et seuils d'alerte">
        {can(role, 'stock_mouvements') && <Button variant="outline" icon="swap_vert" onClick={() => setMove(true)} disabled={!items.data.length}>Entrée / Sortie</Button>}
        {can(role, 'stock_items') && <Button icon="add" onClick={() => setForm({})}>Nouvelle matière</Button>}
      </PageHeader>
      <div className="mb-4"><Chips value={cat} onChange={setCat} options={[{ value: 'all', label: 'Tout' }, ...CATEGORIES_STOCK.map((c) => ({ value: c, label: c }))]} /></div>
      <ErrorBox>{items.error || mv.error}</ErrorBox>
      <DataTable loading={items.loading} rows={rows} onRowClick={can(role, 'stock_items') ? (i) => setForm(i) : undefined}
        empty={<Empty icon="inventory_2" title="Aucune matière" hint="Ajoutez vos matières premières et leurs seuils d'alerte." />}
        columns={[
          { label: 'Matière / support', primary: true, render: (i) => i.nom },
          { label: 'Fournisseur', render: (i) => i.fournisseur || '—' },
          { label: 'Stock', align: 'right', render: (i) => `${num(i.quantite)} ${i.unite}` },
          { label: 'Seuil', align: 'right', render: (i) => `${num(i.seuil)} ${i.unite}` },
          { label: 'État', render: (i) => { const e = stockEtat(i); return <Badge tone={e.tone}>{e.label}</Badge> } }
        ]} />
      <Card className="mt-6 p-5">
        <h2 className="font-headline font-semibold text-lg mb-3 flex items-center gap-2"><Icon name="history" />Historique des mouvements</h2>
        {mv.data.length === 0 ? <p className="text-[13px] text-muted">Aucun mouvement.</p> : (
          <ul className="divide-y divide-line">
            {mv.data.map((m) => (
              <li key={m.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                <div className="min-w-0"><p className="truncate">{m.item?.nom}</p><p className="text-xs text-muted">{m.reference ? `${m.reference} · ` : ''}{m.auteur?.nom ? `${m.auteur.nom} · ` : ''}{fdatetime(m.created_at)}</p></div>
                <span className={`font-semibold tabular-nums ${m.type === 'entree' ? 'text-success' : 'text-error'}`}>{m.type === 'entree' ? '+' : '−'}{num(m.quantite)} {m.item?.unite}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
      {form && <ItemForm item={form.id ? form : null} onClose={() => setForm(null)} onSaved={() => { setForm(null); reload() }} />}
      {move && <MoveForm items={items.data} onClose={() => setMove(false)} onSaved={() => { setMove(false); reload() }} />}
    </>
  )
}
