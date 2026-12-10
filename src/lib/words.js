// Montant en lettres (français) : 65000 -> "SOIXANTE-CINQ MILLE"
const U = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize']
const T = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante']

function below100(n, final) {
  if (n < 17) return U[n]
  if (n < 20) return 'dix-' + U[n - 10]
  if (n < 70) {
    const d = Math.floor(n / 10), u = n % 10
    return T[d] + (u === 1 ? ' et un' : u ? '-' + U[u] : '')
  }
  if (n < 80) return n === 71 ? 'soixante et onze' : 'soixante-' + below100(n - 60, final)
  if (n === 80) return final ? 'quatre-vingts' : 'quatre-vingt'
  return 'quatre-vingt-' + below100(n - 80, final)
}

function below1000(n, final) {
  const h = Math.floor(n / 100), r = n % 100
  let s = ''
  if (h > 0) s = (h === 1 ? 'cent' : U[h] + ' cent') + (r === 0 && h > 1 && final ? 's' : '')
  if (r > 0) s += (s ? ' ' : '') + below100(r, final)
  return s
}

export function amountInWords(value) {
  let n = Math.round(Number(value) || 0)
  if (n === 0) return 'ZÉRO'
  const parts = []
  const billions = Math.floor(n / 1e9); n %= 1e9
  const millions = Math.floor(n / 1e6); n %= 1e6
  const thousands = Math.floor(n / 1e3); n %= 1e3
  if (billions) parts.push(below1000(billions, false) + (billions > 1 ? ' milliards' : ' milliard'))
  if (millions) parts.push(below1000(millions, false) + (millions > 1 ? ' millions' : ' million'))
  if (thousands) parts.push(thousands === 1 ? 'mille' : below1000(thousands, false) + ' mille')
  if (n) parts.push(below1000(n, true))
  return parts.join(' ').toUpperCase()
}
