import { http } from '../httpClient.js'
import { ENDPOINTS } from '../endpoints.js'

export const departmentService = {
  // Every active department that has charts. The department id comes back as `key`.
  listPublic: () =>
    http.get(ENDPOINTS.DEPARTMENTS.PUBLIC, { withAuth: false }).then((body) => ({
      results: body.results || [],
      totalResults: body.totalResults ?? body.results?.length ?? 0,
    })),
}
