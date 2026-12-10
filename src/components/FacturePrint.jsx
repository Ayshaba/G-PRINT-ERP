import { createPortal } from 'react-dom'
import Modal from './Modal'
import { Button } from './UI'
import { fcfa, paye } from '../lib/format'
import DocLayout from './DocLayout'
import { calc } from '../pages/Devis'

export const FACTURE_SELECT =
  '*, client:clients(nom,telephone,adresse), commande:commandes(numero,titre,total,paiements(montant,mode,date),devis:devis(lignes,remise_pct,tva_pct,objet))'

export default function FacturePrint({ facture, onClose }) {
  const c = facture.commande
  const d = c?.devis
  const isPro = facture.type === 'proforma'
  const lignes = d?.lignes?.length ? d.lignes : [{ desc: c?.titre || 'Prestation', qte: 1, pu: Number(facture.total) }]
  const t = d ? { ...calc(lignes, d.remise_pct, d.tva_pct), remPct: d.remise_pct, tvaPct: d.tva_pct } : null
  const dejaPaye = paye(c || { paiements: [] })
  const reste = Math.max(0, Number(facture.total) - dejaPaye)

  const extra = isPro ? null : (
    <>
      <div className="flex justify-between px-3"><span className="text-muted">Déjà payé</span><span>{fcfa(dejaPaye)}</span></div>
      <div className="flex justify-between px-3 font-semibold"><span>Reste à payer</span><span>{fcfa(reste)}</span></div>
      {reste === 0 && <p className="text-right font-bold text-success px-3">ACQUITTÉE</p>}
    </>
  )
  const doc = (
    <DocLayout title={isPro ? 'Facture pro forma' : 'Facture'} numero={facture.numero} date={facture.created_at}
      client={facture.client?.nom} objet={d?.objet || 'Supports de communication'} lignes={lignes} totals={t}
      total={facture.total} noun={isPro ? 'la présente facture pro forma' : 'la présente facture'} extra={extra} />
  )

  return (
    <>
      <Modal title={facture.numero} wide onClose={onClose}
        footer={<><Button variant="outline" onClick={onClose}>Fermer</Button><Button icon="picture_as_pdf" onClick={() => window.print()}>Imprimer / Enregistrer en PDF</Button></>}>
        {doc}
      </Modal>
      {createPortal(<div className="print-only">{doc}</div>, document.body)}
    </>
  )
}
