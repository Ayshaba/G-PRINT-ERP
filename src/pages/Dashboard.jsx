import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useQuery } from '../lib/useQuery'
import { useAuth } from '../lib/AuthContext'
import { can } from '../lib/roles'
import { MODES, STATUTS, fcfa, fdate, num, paye, solde, stockEtat } from '../lib/format'
import { delta, inRange, monthsBack, periodRange, sumBy } from '../lib/stats'
import { Badge, Card, Empty, ErrorBox, Icon, Kpi, Loading, PageHeader } from '../components/UI'
import CommandeForm from './CommandeForm'

const PERIODS = [['day', "Aujourd'hui"], ['month', 'Ce mois'], ['year', 'Cette année']]
const LABELS = {
  day: { ca: 'CA du jour', profit: 'Bénéfice du jour', vs: 'vs hier' },
  month: { ca: 'CA du mois', profit: 'Bénéfice net', vs: 'vs mois précédent' },
  year: { ca: 'CA annuel', profit: 'Bénéfice annuel', vs: 'vs année précédente' }
}

export default function Dashboard() {
  const { role } = useAuth()
  const [period, setPeriod] = useState('month')
  const [creating, setCreating] = useState(false)

  const cmds = useQuery(() => supabase.from('commandes')
    .select('id,numero,titre,statut,total,date_livraison,created_at,client:clients(nom),assigne:profiles!assigne_a(nom),paiements(montant,mode,date)')
    .neq('statut', 'annulee').order('created_at', { ascending: false }), [])
  const deps = useQuery(() => supabase.from('depenses').select('date,montant'), [])
  const stock = useQuery(() => supabase.from('stock_items').select('id,nom,quantite,seuil,unite'), [])

  const s = useMemo(() => {
    const range = periodRange(period), prev = periodRange(period, 1)
    const ca = sumBy(cmds.data, 'created_at', 'total', range)
    const caPrev = sumBy(cmds.data, 'created_at', 'total', prev)
    const dep = sumBy(deps.data, 'date', 'montant', range)

    const today = periodRange('day')
    const pays = cmds.data.flatMap((c) => c.paiements || []).filter((p) => inRange(p.date, today))
    const byMode = Object.keys(MODES).map((k) => [k, pays.filter((p) => p.mode === k).reduce((a, p) => a + Number(p.montant), 0)])
    const caisse = byMode.reduce((a, [, v]) => a + v, 0)

    const count = (st) => cmds.data.filter((c) => c.statut === st).length
    const actives = cmds.data.filter((c) => c.statut !== 'livree')
    const impayes = cmds.data.filter((c) => solde(c) > 0)
    const now = Date.now()

    const months = monthsBack(6).map((m) => ({
      label: m.label,
      ca: sumBy(cmds.data, 'created_at', 'total', [m.start, m.end]),
      dep: sumBy(deps.data, 'date', 'montant', [m.start, m.end])
    }))

    const alerts = [
      ...stock.data.filter((i) => stockEtat(i).label !== 'Disponible').map((i) => ({
        icon: 'inventory_2', tone: 'bg-tertiary-container/50',
        title: `Stock ${stockEtat(i).label.toLowerCase()} : ${i.nom}`, text: `${num(i.quantite)} ${i.unite} restant(s) — seuil ${num(i.seuil)}.`, link: '/stocks'
      })),
      ...actives.filter((c) => c.date_livraison && new Date(c.date_livraison).getTime() < now && c.statut !== 'pret').map((c) => ({
        icon: 'schedule', tone: 'bg-warning-container/60',
        title: `Livraison en retard : ${c.numero}`, text: `${c.client?.nom || 'Sans client'} — prévue le ${fdate(c.date_livraison)}.`, link: '/commandes'
      })),
      ...impayes.filter((c) => now - new Date(c.created_at).getTime() > 15 * 864e5).map((c) => ({
        icon: 'payments', tone: 'bg-error-container/50',
        title: 'Relance impayé (> 15 jours)', text: `${c.client?.nom || 'Sans client'} — solde de ${fcfa(solde(c))} (${c.numero}).`, link: '/caisse'
      }))
    ]

    return {
      ca, dep, profit: ca - dep, d: delta(ca, caPrev), caisse, byMode,
      attente: count('attente_bat'), atelier: count('impression') + count('finition'), prets: count('pret'),
      livrees: cmds.data.filter((c) => c.statut === 'livree' && inRange(c.created_at, periodRange('month'))).length,
      actives: actives.length,
      impayeTotal: impayes.reduce((a, c) => a + solde(c), 0), impayeN: impayes.length,
      months, alerts
    }
  }, [cmds.data, deps.data, stock.data, period])

  const loading = cmds.loading || deps.loading || stock.loading
  const L = LABELS[period]
  const maxV = Math.max(1, ...s.months.flatMap((m) => [m.ca, m.dep]))
  const recent = cmds.data.slice(0, 6)

  return (
    <>
      <PageHeader title="Tableau de bord" subtitle={new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })}>
        <div role="tablist" className="inline-flex p-1 rounded bg-low border border-line">
          {PERIODS.map(([k, l]) => (
            <button key={k} type="button" role="tab" aria-selected={period === k} onClick={() => setPeriod(k)}
              className={`px-3 min-h-[36px] rounded-sm text-xs font-medium ${period === k ? 'bg-card text-primary shadow-sm' : 'text-muted'}`}>{l}</button>
          ))}
        </div>
        {can(role, 'commandes_create') && (
          <button type="button" onClick={() => setCreating(true)} className="inline-flex items-center gap-2 px-4 min-h-[44px] rounded bg-primary text-on-primary text-sm font-semibold"><Icon name="add" size={18} />Nouvelle commande</button>
        )}
      </PageHeader>

      <ErrorBox>{cmds.error || deps.error || stock.error}</ErrorBox>
      {loading ? <Loading /> : (
        <div className="flex flex-col gap-6">
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <Kpi label={L.ca} value={fcfa(s.ca)} icon="payments"
              sub={s.d === null ? 'Pas encore de période de comparaison' : `${s.d >= 0 ? '+' : ''}${s.d.toFixed(1).replace('.', ',')} % ${L.vs}`}
              subTone={s.d === null ? 'text-muted' : s.d >= 0 ? 'text-success' : 'text-error'} />
            <Kpi label="Commandes actives" value={`${s.actives}`} icon="shopping_bag" tone="text-secondary" sub={`${s.attente} attente · ${s.atelier} atelier · ${s.prets} prêtes`} />
            <Kpi label={L.profit} value={fcfa(s.profit)} icon="account_balance_wallet" tone="text-success" sub={`Dépenses : ${fcfa(s.dep)}`} />
            <Kpi label="Caisse du jour" value={fcfa(s.caisse)} icon="point_of_sale"
              sub={s.caisse ? s.byMode.filter(([, v]) => v).map(([k, v]) => `${MODES[k]} ${num(v)}`).join(' · ') : 'Aucun encaissement aujourd\'hui'} />
          </section>

          <Card className="p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {[['En attente (BAT)', s.attente, 'warning', 'À valider'], ['En atelier', s.atelier, 'info', 'En cours'], ['Prêtes', s.prets, 'primary', 'À livrer'], ['Livrées (mois)', s.livrees, 'success', 'Soldées ou non']].map(([l, v, t, b]) => (
              <div key={l} className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-muted">{l}</span>
                <div className="flex flex-wrap items-center justify-between gap-2"><span className="font-headline font-semibold text-[22px] tabular-nums">{v}</span><Badge tone={t}>{b}</Badge></div>
              </div>
            ))}
            <div className="flex flex-col gap-1.5 col-span-2 sm:col-span-1">
              <span className="text-xs font-medium text-muted">Impayés clients</span>
              <div className="flex flex-wrap items-center justify-between gap-2"><span className="font-headline font-semibold text-[22px] tabular-nums text-error">{fcfa(s.impayeTotal)}</span><Badge tone="error">{s.impayeN} en cours</Badge></div>
            </div>
          </Card>

          <section className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <Card className="xl:col-span-2 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div><h2 className="font-headline font-semibold text-lg">Chiffre d'affaires vs Dépenses</h2><p className="text-[13px] text-muted">6 derniers mois, en FCFA</p></div>
                <div className="flex gap-3 text-xs font-medium">
                  <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-primary" />CA</span>
                  <span className="inline-flex items-center gap-1.5 text-muted"><span className="w-3 h-3 rounded-sm bg-variant" />Dépenses</span>
                </div>
              </div>
              <svg viewBox="0 0 640 220" className="w-full h-52" role="img" aria-label="CA et dépenses sur 6 mois">
                <line x1="8" y1="190" x2="632" y2="190" className="stroke-line" />
                {s.months.map((m, i) => {
                  const x = 20 + i * 104, h1 = (m.ca / maxV) * 160, h2 = (m.dep / maxV) * 160
                  return (
                    <g key={m.label + i}>
                      <rect x={x} y={190 - h1} width="34" height={Math.max(h1, 0)} rx="4" className="fill-primary" />
                      <rect x={x + 38} y={190 - h2} width="34" height={Math.max(h2, 0)} rx="4" className="fill-variant" />
                      <text x={x + 36} y="210" textAnchor="middle" className="fill-muted" fontSize="12">{m.label}</text>
                    </g>
                  )
                })}
              </svg>
              <p className="text-xs text-muted">Échelle max : {fcfa(maxV)}</p>
            </Card>

            <Card className="p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between"><h2 className="font-headline font-semibold text-lg">Alertes & priorités</h2><Badge tone={s.alerts.length ? 'error' : 'success'}>{s.alerts.length}</Badge></div>
              {s.alerts.length === 0 ? <Empty icon="check_circle" title="Rien à signaler" /> : (
                <div className="flex flex-col gap-2 max-h-[320px] overflow-y-auto">
                  {s.alerts.map((a, i) => (
                    <Link key={i} to={a.link} className={`p-3 rounded border border-line flex gap-2.5 ${a.tone}`}>
                      <Icon name={a.icon} className="shrink-0 mt-0.5" />
                      <div className="min-w-0"><p className="text-[13px] font-semibold">{a.title}</p><p className="text-[13px] text-muted">{a.text}</p></div>
                    </Link>
                  ))}
                </div>
              )}
            </Card>
          </section>

          <Card className="overflow-hidden">
            <div className="p-5 border-b border-line"><h2 className="font-headline font-semibold text-lg">Commandes récentes</h2></div>
            {recent.length === 0 ? <Empty icon="shopping_bag" title="Aucune commande" hint="Créez votre première commande pour alimenter le tableau de bord." /> : (
              <ul className="divide-y divide-line">
                {recent.map((c) => (
                  <li key={c.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                    <div className="min-w-0">
                      <p className="font-mono text-[13px] text-primary">{c.numero}</p>
                      <p className="text-sm font-medium truncate">{c.titre}</p>
                      <p className="text-[13px] text-muted truncate">{c.client?.nom || 'Sans client'}{c.assigne ? ` · ${c.assigne.nom}` : ''}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm tabular-nums">{fcfa(c.total)}</p>
                      <p className="text-xs text-muted tabular-nums mb-1">Payé : {fcfa(paye(c))}</p>
                      <Badge tone={STATUTS[c.statut].tone}>{STATUTS[c.statut].label}</Badge>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}
      {creating && <CommandeForm onClose={() => setCreating(false)} onSaved={() => { setCreating(false); cmds.reload() }} />}
    </>
  )
}
