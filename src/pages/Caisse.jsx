import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useQuery } from '../lib/useQuery'
import { useAuth } from '../lib/AuthContext'
import { can } from '../lib/roles'
import { MODES, downloadCSV, fcfa, fdatetime, paye, solde, STATUTS } from '../lib/format'
import { inRange, periodRange } from '../lib/stats'
import { Badge, Button, Empty, ErrorBox, Icon, Kpi, PageHeader, Card } from '../components/UI'
import DataTable from '../components/DataTable'
import PaymentForm from '../components/PaymentForm'
import FacturePrint, { FACTURE_SELECT } from '../components/FacturePrint'
import { fdate } from '../lib/format'

const ICONS = { wave: 'smartphone', orange_money: 'phone_android', especes: 'payments', virement: 'account_balance' }

export default function Caisse() {
  const { role } = useAuth()
  const [paying, setPaying] = useState(false)
  const pay = useQuery(() => supabase.from('paiements').select('*, commande:commandes(numero, client:clients(nom))').order('date', { ascending: false }), [])
  const cmd = useQuery(() => supabase.from('commandes').select('id,numero,titre,total,statut,created_at,client:clients(nom),paiements(montant)').neq('statut', 'annulee'), [])

  const fac = useQuery(() => supabase.from('factures').select(FACTURE_SELECT).order('created_at', { ascending: false }), [])
  const [doc, setDoc] = useState(null)
  const month = periodRange('month')
  const monthPays = pay.data.filter((p) => inRange(p.date, month))
  const total = monthPays.reduce((a, p) => a + Number(p.montant), 0)
  const by = (m) => monthPays.filter((p) => p.mode === m).reduce((a, p) => a + Number(p.montant), 0)
  const impayes = cmd.data.filter((c) => solde(c) > 0)
  const impayeTotal = impayes.reduce((a, c) => a + solde(c), 0)
  const reload = () => { pay.reload(); cmd.reload() }

  const exportCsv = () => downloadCSV(`caisse-${new Date().toISOString().slice(0, 10)}.csv`, [
    ['Date', 'Commande', 'Client', 'Mode', 'Référence', 'Montant (FCFA)'],
    ...pay.data.map((p) => [new Date(p.date).toLocaleString('fr-FR'), p.commande?.numero, p.commande?.client?.nom, MODES[p.mode], p.reference, p.montant])
  ])

  return (
    <>
      <PageHeader title="Facturation & Caisse" subtitle="Wave, Orange Money, espèces et virements">
        <Button variant="outline" icon="download" onClick={exportCsv} disabled={!pay.data.length}>Export CSV</Button>
        {can(role, 'caisse') && <Button icon="payments" onClick={() => setPaying(true)} disabled={!impayes.length}>Encaisser paiement</Button>}
      </PageHeader>
      <ErrorBox>{pay.error || cmd.error}</ErrorBox>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        {['wave', 'orange_money', 'especes'].map((m) => (
          <Kpi key={m} label={`${MODES[m]} (mois)`} icon={ICONS[m]} value={fcfa(by(m))} sub={total ? `${Math.round((by(m) / total) * 100)} % des encaissements` : 'Aucun encaissement'} />
        ))}
        <Kpi label="Virements & impayés" icon="account_balance" value={fcfa(by('virement'))} sub={`Impayés : ${fcfa(impayeTotal)}`} subTone={impayeTotal ? 'text-error' : 'text-muted'} />
      </div>

      <h2 className="font-headline font-semibold text-lg mb-3">Journal des encaissements</h2>
      <DataTable loading={pay.loading} rows={pay.data}
        empty={<Empty icon="point_of_sale" title="Aucun encaissement" hint="Les paiements enregistrés sur les commandes apparaissent ici." />}
        columns={[
          { label: 'Date', primary: true, render: (p) => fdatetime(p.date) },
          { label: 'Commande', render: (p) => <span className="font-mono text-[13px] text-primary">{p.commande?.numero}</span> },
          { label: 'Client', render: (p) => p.commande?.client?.nom || '—' },
          { label: 'Mode', render: (p) => <span className="inline-flex items-center gap-1.5"><Icon name={ICONS[p.mode]} size={16} />{MODES[p.mode]}{p.reference ? ` · ${p.reference}` : ''}</span> },
          { label: 'Montant', align: 'right', render: (p) => fcfa(p.montant) }
        ]} />

      <h2 className="font-headline font-semibold text-lg mt-8 mb-3">Soldes à encaisser</h2>
      <DataTable loading={cmd.loading} rows={impayes}
        empty={<Empty icon="check_circle" title="Tout est soldé" />}
        columns={[
          { label: 'Commande', primary: true, render: (c) => <span className="font-mono text-[13px] text-primary">{c.numero}</span> },
          { label: 'Client', render: (c) => c.client?.nom || '—' },
          { label: 'Statut', render: (c) => <Badge tone={STATUTS[c.statut].tone}>{STATUTS[c.statut].label}</Badge> },
          { label: 'Payé / Total', align: 'right', render: (c) => `${fcfa(paye(c))} / ${fcfa(c.total)}` },
          { label: 'Reste', align: 'right', render: (c) => <span className="text-error font-medium">{fcfa(solde(c))}</span> }
        ]} />
      <h2 className="font-headline font-semibold text-lg mt-8 mb-3">Factures & pro forma</h2>
      <DataTable loading={fac.loading} rows={fac.data} onRowClick={(f) => setDoc(f)}
        empty={<Empty icon="receipt" title="Aucune facture" hint="Ouvrez une commande puis appuyez sur « Facture » ou « Pro forma »." />}
        columns={[
          { label: 'N° pièce', primary: true, render: (f) => <span className="font-mono text-[13px] text-primary">{f.numero}</span> },
          { label: 'Client', render: (f) => f.client?.nom || '—' },
          { label: 'Type', render: (f) => <Badge tone={f.type === 'proforma' ? 'warning' : 'primary'}>{f.type === 'proforma' ? 'Pro forma' : 'Facture'}</Badge> },
          { label: 'Date', render: (f) => fdate(f.created_at) },
          { label: 'Payé / Total', align: 'right', render: (f) => `${fcfa(paye(f.commande || { paiements: [] }))} / ${fcfa(f.total)}` }
        ]} />
      {doc && <FacturePrint facture={doc} onClose={() => setDoc(null)} />}
      {paying && <PaymentForm commandes={cmd.data} onClose={() => setPaying(false)} onSaved={() => { setPaying(false); reload(); fac.reload() }} />}
    </>
  )
}
