import { Card, Empty, Loading } from './UI'

// columns: [{ label, render: row => node, primary?: true, align?: 'right' }]
// Tableau sur ordinateur / tablette, cartes empilées sur téléphone.
export default function DataTable({ columns, rows, loading, onRowClick, empty }) {
  if (loading) return <Card><Loading /></Card>
  if (!rows.length) return <Card>{empty || <Empty title="Aucune donnée" />}</Card>
  const primary = columns.find((c) => c.primary) || columns[0]
  const others = columns.filter((c) => c !== primary)
  const click = (r) => (onRowClick ? () => onRowClick(r) : undefined)

  return (
    <Card className="overflow-hidden">
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-low border-b border-line">
              {columns.map((c) => (
                <th key={c.label} className={`py-3 px-4 text-xs font-medium uppercase tracking-wider text-muted ${c.align === 'right' ? 'text-right' : ''}`}>{c.label}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => (
              <tr key={r.id} onClick={click(r)} className={`hover:bg-low transition-colors ${onRowClick ? 'cursor-pointer' : ''}`}>
                {columns.map((c) => (
                  <td key={c.label} className={`py-3.5 px-4 text-sm ${c.align === 'right' ? 'text-right tabular-nums' : ''}`}>{c.render(r)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="md:hidden divide-y divide-line">
        {rows.map((r) => (
          <li key={r.id} onClick={click(r)} className={`p-4 flex flex-col gap-1.5 ${onRowClick ? 'active:bg-low' : ''}`}>
            <div className="font-semibold text-sm">{primary.render(r)}</div>
            {others.map((c) => (
              <div key={c.label} className="flex items-start justify-between gap-3 text-[13px]">
                <span className="text-muted shrink-0">{c.label}</span>
                <span className="text-right min-w-0 break-words">{c.render(r)}</span>
              </div>
            ))}
          </li>
        ))}
      </ul>
    </Card>
  )
}
