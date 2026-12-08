export function periodRange(period, offset = 0) {
  const now = new Date()
  let start, end
  if (period === 'day') {
    start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset)
    end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1)
  } else if (period === 'year') {
    start = new Date(now.getFullYear() - offset, 0, 1)
    end = new Date(start.getFullYear() + 1, 0, 1)
  } else {
    start = new Date(now.getFullYear(), now.getMonth() - offset, 1)
    end = new Date(start.getFullYear(), start.getMonth() + 1, 1)
  }
  return [start, end]
}

export const inRange = (d, [a, b]) => {
  const t = new Date(d).getTime()
  return t >= a.getTime() && t < b.getTime()
}

export const sumBy = (rows, field, amountField, range) =>
  rows.reduce((s, r) => (inRange(r[field], range) ? s + Number(r[amountField] || 0) : s), 0)

export const delta = (cur, prev) => (prev > 0 ? ((cur - prev) / prev) * 100 : null)

export const monthsBack = (n) => {
  const now = new Date()
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (n - 1 - i), 1)
    return { start: d, end: new Date(d.getFullYear(), d.getMonth() + 1, 1), label: d.toLocaleDateString('fr-FR', { month: 'short' }) }
  })
}
