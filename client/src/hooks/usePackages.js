import { packageService } from '../api/services/packageService.js'
import { useCachedQuery } from './useCachedQuery.js'

export function usePackages() {
  const query = useCachedQuery('packages:all', packageService.list)
  const packages = query.data?.results || []

  return {
    ...query,
    packages,
    currency: query.data?.currency,

    isEmpty: query.isSuccess && packages.length === 0,
  }
}
