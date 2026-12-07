const formatterCache = new Map()

const getFormatter = (locale, code) => {
  const key = `${locale}|${code}`
  if (!formatterCache.has(key)) {
    formatterCache.set(
      key,
      new Intl.NumberFormat(locale, { style: 'currency', currency: code, maximumFractionDigits: 0 })
    )
  }
  return formatterCache.get(key)
}

export const formatCurrency = (amount, currency = { code: 'INR', symbol: '₹', locale: 'en-IN' }) => {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) return ''
  try {
    return getFormatter(currency.locale || 'en-IN', currency.code || 'INR').format(Number(amount))
  } catch {
    return `${currency.symbol || ''}${Number(amount).toLocaleString()}`
  }
}
