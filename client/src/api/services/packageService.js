import { http } from '../httpClient.js'
import { ENDPOINTS } from '../endpoints.js'

export const DEFAULT_CURRENCY = Object.freeze({ code: 'INR', symbol: '₹', locale: 'en-IN' })

const PUBLIC = { withAuth: false }


const toListResult = (body) => ({
  results: body.results || [],
  totalResults: body.totalResults ?? body.results?.length ?? 0,
  currency: body.currency || DEFAULT_CURRENCY,
})

export const packageService = {
  list: () => http.get(ENDPOINTS.PACKAGES.LIST, PUBLIC).then(toListResult),
}
