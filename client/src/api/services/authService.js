import { http, refreshAccessToken } from '../httpClient.js'
import { ENDPOINTS } from '../endpoints.js'
import { tokenStore } from '../tokenStore.js'

const applySession = ({ user, tokens }) => {
  tokenStore.setSession(tokens)
  return user
}

export const authService = {
  register: ({ name, email, password, phone, organization, organizationType }) =>
    http.post(ENDPOINTS.AUTH.REGISTER, { name, email, password, phone, organization, organizationType }).then(applySession),

  login: ({ email, password, rememberMe = true }) =>
    http.post(ENDPOINTS.AUTH.LOGIN, { email, password, rememberMe }).then(applySession),

  restoreSession: async () => {
    if (!tokenStore.hasSessionHint()) return null
    const session = await refreshAccessToken()
    return session.user
  },

  getCurrentUser: () => http.get(ENDPOINTS.AUTH.ME).then(({ user }) => user),

  logout: async () => {
    try {
      await http.post(ENDPOINTS.AUTH.LOGOUT)
    } finally {
      tokenStore.clear({ notify: false })
    }
  },

  logoutAllDevices: async () => {
    try {
      await http.post(ENDPOINTS.AUTH.LOGOUT_ALL)
    } finally {
      tokenStore.clear({ notify: false })
    }
  },
}
