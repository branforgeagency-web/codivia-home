import { departmentService } from '../api/services/departmentService.js'
import { totalDepartments } from '../data/departments.js'
import { useCachedQuery } from './useCachedQuery.js'

export function usePublicDepartments() {
  const query = useCachedQuery('departments:public', departmentService.listPublic)

  return {
    ...query,
    departments: query.data?.results || [],
    totalDepartments: query.data?.totalResults ?? totalDepartments,
  }
}
