export const NETWORK_ERROR_CODE = 'NETWORK_ERROR'
export const TIMEOUT_ERROR_CODE = 'TIMEOUT'

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'UNKNOWN_ERROR', errors = [] } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.errors = errors
  }

  get fieldErrors() {
    return this.errors.reduce((acc, { field, message }) => {
      if (field && !acc[field]) acc[field] = message
      return acc
    }, {})
  }

  static network() {
    return new ApiError('Unable to reach the server. Check your connection and try again.', {
      code: NETWORK_ERROR_CODE,
    })
  }

  static timeout() {
    return new ApiError('The server took too long to respond. Please try again.', {
      code: TIMEOUT_ERROR_CODE,
    })
  }
}
