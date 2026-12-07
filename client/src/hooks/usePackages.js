import { packageService } from '../api/services/packageService.js'
import { useCachedQuery } from './useCachedQuery.js'

export function usePackages({ deptId } = {}) {
  const query = useCachedQuery(`packages:${deptId || 'all'}`, () =>
    deptId ? packageService.listByDepartment(deptId) : packageService.list()
  )

  const packages = query.data?.results || []

  return {
    ...query,
    packages,
    currency: query.data?.currency,
    department: query.data?.department || null,
    isEmpty: query.isSuccess && packages.length === 0,
  }
}
