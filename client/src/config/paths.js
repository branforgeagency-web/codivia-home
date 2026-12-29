// Real URL paths (the home and department pages use the hash instead).
export const VERIFY_CERTIFICATE_PATH = '/verify-certificate'

export const isVerifyCertificatePath = () =>
  window.location.pathname.replace(/\/+$/, '').toLowerCase() === VERIFY_CERTIFICATE_PATH
