import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useQuery } from '../lib/useQuery'
import { useAuth } from '../lib/AuthContext'
import { can } from '../lib/roles'
import { CATEGORIES_PRESTATION, ETAPES, PRIORITES, STATUTS, fdatetime, solde } from '../lib/format'
import { Badge, Chips, Empty, ErrorBox, Icon, Loading, PageHeader } from '../components/UI'

const NEXT = { attente_bat: 'impression', impression: 'finition', finition: 'pret', pret: 'livree' }
const PREV = { impression: 'attente_bat', finition: 'impression', pret: 'finition' }
const TITLES = { attente_bat: '1. Réception & PAO', impression: '2. Impression', finition: '3. Finition & textile', pret: '4. Prêt / Livraison' }

export default function Production() {
  const { role } = useAuth()
  const [cat, setCat] = useState('all')
  const { data, loading, error, reload } = useQuery(() => supabase.from('commandes')
    .select('id,numero,titre,categorie,statut,priorite,date_livraison,total,client:clients(nom),assigne:profiles!assigne_a(nom),paiements(montant)')
    .in('statut', ETAPES).order('date_livraison', { ascending: true, nullsFirst: false }), [])
  const w = can(role, 'commandes_update')

  const move = async (c, statut) => {
    await supabase.from('commandes').update({ statut }).eq('id', c.id)
    await supabase.from('commande_historique').insert({ commande_id: c.id, message: `Statut passé à « ${STATUTS[statut].label} »` })
    reload()
  }
  const extras = [...new Set(data.map((c) => c.categorie).filter((x) => x && !CATEGORIES_PRESTATION.includes(x)))]
  const rows = data.filter((c) => cat === 'all' || c.categorie === cat)

  return (
    <>
      <PageHeader title="Production atelier" subtitle="De la réception à la livraison — les 12 pôles de prestations" />
      <div className="mb-4">
        <Chips value={cat} onChange={setCat} options={[{ value: 'all', label: `Toutes (${data.length})` }, ...[...CATEGORIES_PRESTATION, ...extras].map((c) => ({ value: c, label: c }))]} />
      </div>
      <ErrorBox>{error}</ErrorBox>
      {loading ? <Loading /> : (
        <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-4 -mx-4 px-4 lg:mx-0 lg:px-0 lg:grid lg:grid-cols-4">
          {ETAPES.map((e) => {
            const items = rows.filter((c) => c.statut === e)
            return (
              <section key={e} className="snap-center shrink-0 w-[86%] sm:w-[48%] lg:w-auto bg-low rounded-md p-3 flex flex-col gap-3">
                <div className="flex items-center justify-between px-1">
                  <h2 className="font-headline font-semibold text-[15px]">{TITLES[e]}</h2>
                  <span className="min-w-[24px] h-6 px-2 rounded-full bg-card text-primary text-xs font-semibold inline-flex items-center justify-center">{items.length}</span>
                </div>
                {items.length === 0 && <Empty icon="inbox" title="Rien ici" />}
                {items.map((c) => (
                  <article key={c.id} className="bg-card border border-line rounded p-3 flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[13px] text-primary">{c.numero}</span>
                      {c.priorite !== 'normale' && <Badge tone={PRIORITES[c.priorite].tone}>{PRIORITES[c.priorite].label}</Badge>}
                    </div>
                    <p className="text-sm font-medium">{c.titre}</p>
                    <p className="text-[13px] text-muted">{c.client?.nom || 'Sans client'}{c.categorie ? ` · ${c.categorie}` : ''}</p>
                    <p className="text-[13px] text-muted">{c.assigne?.nom ? `${c.assigne.nom} · ` : ''}Liv. {fdatetime(c.date_livraison)}</p>
                    {e === 'pret' && solde(c) > 0 && <Badge tone="warning">Solde à encaisser</Badge>}
                    {w && (
                      <div className="flex gap-2 pt-1">
                        {PREV[e] && <button type="button" aria-label="Étape précédente" onClick={() => move(c, PREV[e])} className="w-11 h-11 rounded border border-line hover:bg-low"><Icon name="arrow_back" /></button>}
                        <button type="button" onClick={() => move(c, NEXT[e])} className="flex-1 min-h-[44px] rounded bg-primary text-on-primary text-[13px] font-semibold inline-flex items-center justify-center gap-1.5">
                          {e === 'pret' ? <>Marquer livrée <Icon name="check" size={18} /></> : <>Étape suivante <Icon name="arrow_forward" size={18} /></>}
                        </button>
                      </div>
                    )}
                  </article>
                ))}
              </section>
            )
          })}
        </div>
      )}
    </>
  )
}
