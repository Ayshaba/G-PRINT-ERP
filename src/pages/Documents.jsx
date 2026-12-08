import { useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useQuery } from '../lib/useQuery'
import { useAuth } from '../lib/AuthContext'
import { can } from '../lib/roles'
import { fdate, fsize } from '../lib/format'
import { Badge, Button, Chips, Empty, ErrorBox, Icon, Input, PageHeader } from '../components/UI'
import DataTable from '../components/DataTable'

const GROUPS = {
  all: () => true,
  pdf: (d) => d.format === 'PDF',
  pao: (d) => ['SVG', 'PNG', 'JPG', 'JPEG', 'WEBP'].includes(d.format)
}

export default function Documents() {
  const { role } = useAuth()
  const [group, setGroup] = useState('all')
  const [q, setQ] = useState('')
  const [dossier, setDossier] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const input = useRef(null)
  const { data, loading, error, reload } = useQuery(() => supabase.from('documents').select('*').order('created_at', { ascending: false }), [])
  const w = can(role, 'documents')
  const rows = data.filter((d) => GROUPS[group](d) && `${d.nom} ${d.dossier || ''}`.toLowerCase().includes(q.toLowerCase()))

  const upload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setBusy(true); setErr('')
    const safe = file.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w.\-]+/g, '_')
    const path = `${Date.now()}_${safe}`
    const up = await supabase.storage.from('documents').upload(path, file)
    if (up.error) { setErr(up.error.message); setBusy(false); return }
    const ext = (file.name.split('.').pop() || '').toUpperCase()
    const { error: e2 } = await supabase.from('documents').insert({ nom: file.name, format: ext, dossier: dossier || null, taille: file.size, chemin: path })
    if (e2) setErr(e2.message)
    setBusy(false); input.current.value = ''; reload()
  }
  const open = async (d) => {
    const { data: s, error: e } = await supabase.storage.from('documents').createSignedUrl(d.chemin, 60)
    if (e) return setErr(e.message)
    window.open(s.signedUrl, '_blank')
  }
  const remove = async (d) => {
    if (!window.confirm(`Supprimer ${d.nom} ?`)) return
    await supabase.storage.from('documents').remove([d.chemin])
    const { error: e } = await supabase.from('documents').delete().eq('id', d.id)
    if (e) return setErr(e.message)
    reload()
  }

  return (
    <>
      <PageHeader title="Documents" subtitle="Archivage devis/factures et fichiers clients (PDF, PNG, JPG, SVG)">
        {w && (
          <>
            <Input placeholder="Dossier / client (optionnel)" value={dossier} onChange={(e) => setDossier(e.target.value)} className="w-52" />
            <input ref={input} type="file" hidden onChange={upload} />
            <Button icon="upload_file" onClick={() => input.current.click()} disabled={busy}>{busy ? 'Envoi…' : 'Importer un fichier'}</Button>
          </>
        )}
      </PageHeader>
      <div className="flex flex-col gap-3 mb-4">
        <Input type="search" placeholder="Rechercher un document ou un dossier…" value={q} onChange={(e) => setQ(e.target.value)} />
        <Chips value={group} onChange={setGroup} options={[{ value: 'all', label: `Tous (${data.length})` }, { value: 'pdf', label: 'Factures & Devis (PDF)' }, { value: 'pao', label: 'Fichiers PAO (SVG / PNG / JPG)' }]} />
      </div>
      <ErrorBox>{err || error}</ErrorBox>
      <DataTable loading={loading} rows={rows} onRowClick={open}
        empty={<Empty icon="folder_open" title="Aucun document" hint="Importez vos BAT, logos et archives." />}
        columns={[
          { label: 'Document', primary: true, render: (d) => <span className="inline-flex items-center gap-2 break-all"><Icon name="description" size={18} />{d.nom}</span> },
          { label: 'Format', render: (d) => <Badge tone="neutral">{d.format || '—'}</Badge> },
          { label: 'Client / Dossier', render: (d) => d.dossier || '—' },
          { label: 'Ajouté le', render: (d) => fdate(d.created_at) },
          { label: 'Taille', align: 'right', render: (d) => fsize(d.taille) },
          { label: '', render: (d) => w ? <button type="button" aria-label="Supprimer" onClick={(e) => { e.stopPropagation(); remove(d) }} className="w-10 h-10 rounded hover:bg-error-container text-error"><Icon name="delete" /></button> : null }
        ]} />
    </>
  )
}
