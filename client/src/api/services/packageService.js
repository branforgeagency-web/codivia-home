import { http } from '../httpClient.js'
import { ENDPOINTS } from '../endpoints.js'

export const DEFAULT_CURRENCY = Object.freeze({ code: 'INR', symbol: '₹', locale: 'en-IN' })

const PUBLIC = { withAuth: false }

const buildQuery = (params) => {
  const query = new URLSearchParams(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== '')
  ).toString()
  return query ? `?${query}` : ''
}

const toListResult = (body) => ({
  results: body.results || [],
  totalResults: body.totalResults ?? body.results?.length ?? 0,
  currency: body.currency || DEFAULT_CURRENCY,
})

export const packageService = {
  list: ({ dept } = {}) =>
    http.get(`${ENDPOINTS.PACKAGES.LIST}${buildQuery({ dept })}`, PUBLIC).then(toListResult),

  listDepartments: () => http.get(ENDPOINTS.PACKAGES.DEPARTMENTS, PUBLIC).then(toListResult),

  listByDepartment: (deptId) =>
    http.get(ENDPOINTS.PACKAGES.DEPARTMENT(deptId), PUBLIC).then((body) => ({
      ...toListResult(body),
      department: body.department || null,
    })),
}
