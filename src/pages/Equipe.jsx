import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useQuery } from '../lib/useQuery'
import { useAuth } from '../lib/AuthContext'
import { ROLES, MODULES } from '../lib/roles'
import { Badge, Button, Card, ErrorBox, Icon, Input, Loading, PageHeader, Select } from '../components/UI'
import Modal from '../components/Modal'

export default function Equipe() {
  const { profile } = useAuth()
  const { data, loading, error, reload } = useQuery(() => supabase.from('profiles').select('*').order('created_at'), [])
  const [invite, setInvite] = useState(false)
  const [err, setErr] = useState('')

  const update = async (p, patch) => {
    setErr('')
    const { error: e } = await supabase.from('profiles').update(patch).eq('id', p.id)
    if (e) setErr(e.message)
    reload()
  }

  return (
    <>
      <PageHeader title="Équipe & Permissions" subtitle="Contrôle d'accès par rôle">
        <Button icon="person_add" onClick={() => setInvite(true)}>Inviter un membre</Button>
      </PageHeader>
      <ErrorBox>{err || error}</ErrorBox>
      {loading ? <Loading /> : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 mb-8">
          {data.map((p) => (
            <Card key={p.id} className="p-4 flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-primary text-on-primary flex items-center justify-center font-semibold shrink-0">{(p.nom || p.email || '?').slice(0, 2).toUpperCase()}</div>
                <div className="min-w-0 flex-1">
                  <Input defaultValue={p.nom} aria-label="Nom" onBlur={(e) => e.target.value !== p.nom && update(p, { nom: e.target.value })} className="font-medium" />
                  <p className="text-xs text-muted truncate mt-1">{p.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Select value={p.role} disabled={p.id === profile.id} onChange={(e) => update(p, { role: e.target.value })} aria-label="Rôle">
                  {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </Select>
                <Button variant={p.actif ? 'outline' : 'primary'} disabled={p.id === profile.id} onClick={() => update(p, { actif: !p.actif })}>{p.actif ? 'Désactiver' : 'Activer'}</Button>
              </div>
              {!p.actif && <Badge tone="error">Compte désactivé</Badge>}
            </Card>
          ))}
        </div>
      )}

      <Card className="overflow-hidden">
        <div className="p-5 border-b border-line"><h2 className="font-headline font-semibold text-lg">Accès par rôle</h2><p className="text-[13px] text-muted">Modules visibles pour chaque rôle</p></div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="bg-low text-left"><th className="p-3 font-medium text-muted">Module</th>{Object.values(ROLES).map((r) => <th key={r} className="p-3 font-medium text-muted text-center">{r}</th>)}</tr></thead>
            <tbody className="divide-y divide-line">
              {MODULES.map((m) => (
                <tr key={m.key}><td className="p-3">{m.label}</td>{Object.keys(ROLES).map((r) => <td key={r} className="p-3 text-center">{m.roles.includes(r) ? <Icon name="check" className="text-success" /> : <span className="text-outline">—</span>}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {invite && (
        <Modal title="Inviter un membre" onClose={() => setInvite(false)} footer={<Button onClick={() => setInvite(false)}>Compris</Button>}>
          <ol className="list-decimal pl-5 flex flex-col gap-2 text-sm">
            <li>Dans Supabase : <strong>Authentication → Users → Add user</strong> (email + mot de passe, cochez « Auto Confirm User »).</li>
            <li>Son profil apparaît ici automatiquement avec le rôle « Resp. commercial ».</li>
            <li>Changez son rôle et son nom depuis cette page, puis communiquez-lui ses identifiants.</li>
          </ol>
          <p className="text-[13px] text-muted mt-4">La création de comptes se fait côté Supabase pour ne jamais exposer de clé d'administration dans l'application.</p>
        </Modal>
      )}
    </>
  )
}
