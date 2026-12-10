import { COMPANY } from '../lib/supabase'
import { fcfa } from '../lib/format'
import { amountInWords } from '../lib/words'

const longDate = (d) => new Date(d || Date.now()).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })

// Document commercial (devis, facture, pro forma) au format du modèle client.
// totals : { ht, rem, tva, remPct, tvaPct } ou null (total simple, hors TVA)
export default function DocLayout({ title, numero, date, client, objet, lignes, totals, total, noun, extra, terms = true }) {
  const hasTva = totals && Number(totals.tvaPct) > 0
  return (
    <div className="light bg-white text-ink font-body text-[13px] leading-5 rounded overflow-hidden">
      <div className="p-6 sm:p-8">
        <div className="flex justify-between items-start gap-4">
          <img src="/logo.png" alt={COMPANY.name} className="h-14 sm:h-16 w-auto" />
          <p className="font-semibold text-sm whitespace-nowrap">{longDate(date)}</p>
        </div>

        <div className="flex flex-wrap items-start justify-between gap-4 mt-8">
          <div>
            <h2 className="font-headline text-3xl font-normal">{title}</h2>
            <p className="text-muted text-xs">N° {numero}</p>
          </div>
          <div className="min-w-[200px] sm:min-w-[260px] border border-line rounded px-4 py-3 bg-low">
            <p className="font-semibold">{client || '—'}</p>
          </div>
        </div>

        {objet && <p className="mt-5"><strong>Objet :</strong> {objet}</p>}

        <div className="overflow-x-auto mt-4">
          <table className="w-full border-collapse min-w-[420px]">
            <thead>
              <tr className="bg-low text-left text-xs font-semibold text-muted">
                <th className="py-2.5 px-3">Désignations</th><th className="py-2.5 px-3 text-right">Qté</th>
                <th className="py-2.5 px-3 text-right">P.U.</th><th className="py-2.5 px-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {lignes.map((l, i) => (
                <tr key={i} className="border-b border-line">
                  <td className="py-2.5 px-3 font-semibold">{l.desc}</td>
                  <td className="py-2.5 px-3 text-right tabular-nums">{l.qte}</td>
                  <td className="py-2.5 px-3 text-right tabular-nums">{fcfa(l.pu)}</td>
                  <td className="py-2.5 px-3 text-right tabular-nums font-semibold">{fcfa(l.qte * l.pu)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="ml-auto w-full sm:w-[360px] mt-3 flex flex-col gap-1 tabular-nums">
          {hasTva && (
            <>
              <div className="flex justify-between"><span className="text-muted">Sous-total HT</span><span>{fcfa(totals.ht)}</span></div>
              {Number(totals.remPct) > 0 && <div className="flex justify-between"><span className="text-muted">Remise ({totals.remPct} %)</span><span>-{fcfa(totals.rem)}</span></div>}
              <div className="flex justify-between"><span className="text-muted">TVA ({totals.tvaPct} %)</span><span>{fcfa(totals.tva)}</span></div>
            </>
          )}
          {!hasTva && totals && Number(totals.remPct) > 0 && (
            <div className="flex justify-between"><span className="text-muted">Remise ({totals.remPct} %)</span><span>-{fcfa(totals.rem)}</span></div>
          )}
          <div className="flex justify-between font-semibold text-sm bg-low rounded px-3 py-2">
            <span>{hasTva ? 'Total TTC' : 'Total (Hors champs de TVA)'}</span><span>{fcfa(total)}</span>
          </div>
          {extra}
        </div>

        <div className="mt-5 bg-low border-l-4 border-primary px-4 py-3">
          <p>Arrêter {noun} à la somme de :</p>
          <p className="font-semibold">{amountInWords(total)} Franc Cfa.</p>
        </div>

        {terms && (
          <div className="mt-5 border border-line rounded px-4 py-3">
            <p className="font-semibold text-xs">Conditions de règlement</p>
            {COMPANY.bank && <p className="mt-2 pt-2 border-t border-line text-muted">{COMPANY.bank}</p>}
            <p className="mt-2 text-muted">Conditions de règlement : {COMPANY.terms}</p>
          </div>
        )}

        <div className="flex justify-end mt-8 min-h-[90px]">
          <img src="/cachet.png" alt="" className="h-24 w-auto" onError={(e) => { e.currentTarget.style.display = 'none' }} />
        </div>

        <div className="mt-6 text-center text-muted text-xs leading-5">
          {COMPANY.address && <p>{COMPANY.address}</p>}
          {COMPANY.legal && <p>{COMPANY.legal}</p>}
          {COMPANY.phone && <p>{COMPANY.phone}</p>}
        </div>
      </div>
      <div className="h-2 bg-gradient-to-r from-primary via-primary to-secondary" />
    </div>
  )
}
