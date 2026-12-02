import { authApi } from '@/services/api/authApi'

export const authService = {
  login: authApi.login,
  register: authApi.signup,
  signup: authApi.signup,
  getCurrentUser: authApi.getCurrentUser,
  logout: authApi.logout,
}
