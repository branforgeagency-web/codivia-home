import { packageService } from '../api/services/packageService.js'
import { useCachedQuery } from './useCachedQuery.js'

export function usePackageDepartments() {
  const query = useCachedQuery('packages:departments', packageService.listDepartments)

  return {
    ...query,
    departments: query.data?.results || [],
    currency: query.data?.currency,
  }
}
