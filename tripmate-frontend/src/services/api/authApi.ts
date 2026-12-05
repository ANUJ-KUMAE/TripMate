import { API_ENDPOINTS } from '@/constants/apiEndpoints'
import type { ApiResponse } from '@/types/api.types'
import type {
  AuthResponse,
  ChangePasswordPayload,
  LoginPayload,
  RoleOption,
  SelectRolePayload,
  SignupPayload,
  UpdateAuthProfilePayload,
  User,
  VerifyEmailPayload,
  VerifyPhonePayload,
} from '@/features/auth/types/auth.types'
import { apiClient } from './apiClient'

type MaybeWrapped<T> = T | ApiResponse<T>

function unwrapData<T>(payload: MaybeWrapped<T>): T {
  if (
    typeof payload === 'object' &&
    payload !== null &&
    'data' in payload &&
    'success' in payload
  ) {
    return (payload as ApiResponse<T>).data
  }
  return payload as T
}

/**
 * Dedicated API integration layer for authentication endpoints.
 */
export const authApi = {
  async login(payload: LoginPayload): Promise<AuthResponse> {
    const response = await apiClient.post<MaybeWrapped<AuthResponse>>(
      API_ENDPOINTS.AUTH.LOGIN,
      payload,
    )
    return unwrapData(response.data)
  },

  async signup(payload: SignupPayload): Promise<AuthResponse> {
    const response = await apiClient.post<MaybeWrapped<AuthResponse>>(
      API_ENDPOINTS.AUTH.SIGNUP,
      payload,
    )
    return unwrapData(response.data)
  },

  async getRoles(): Promise<RoleOption[]> {
    const response = await apiClient.get<MaybeWrapped<RoleOption[]>>(
      API_ENDPOINTS.AUTH.ROLES,
    )
    return unwrapData(response.data)
  },

  async selectRole(payload: SelectRolePayload): Promise<AuthResponse> {
    const response = await apiClient.post<MaybeWrapped<AuthResponse>>(
      API_ENDPOINTS.AUTH.SELECT_ROLE,
      payload,
    )
    return unwrapData(response.data)
  },

  async updateProfile(payload: UpdateAuthProfilePayload): Promise<User> {
    const response = await apiClient.patch<MaybeWrapped<User>>(
      API_ENDPOINTS.AUTH.PROFILE,
      payload,
    )
    return unwrapData(response.data)
  },

  async verifyEmail(payload: VerifyEmailPayload): Promise<AuthResponse> {
    const response = await apiClient.post<MaybeWrapped<AuthResponse>>(
      API_ENDPOINTS.AUTH.VERIFY_EMAIL,
      payload,
    )
    return unwrapData(response.data)
  },

  async verifyPhone(payload: VerifyPhonePayload): Promise<User> {
    const response = await apiClient.post<MaybeWrapped<User>>(
      API_ENDPOINTS.AUTH.VERIFY_PHONE,
      payload,
    )
    return unwrapData(response.data)
  },

  async changePassword(payload: ChangePasswordPayload): Promise<{ success: boolean }> {
    const response = await apiClient.post<MaybeWrapped<{ success: boolean }>>(
      API_ENDPOINTS.AUTH.CHANGE_PASSWORD,
      payload,
    )
    return unwrapData(response.data)
  },

  async getCurrentUser(): Promise<User> {
    const response = await apiClient.get<MaybeWrapped<User>>(API_ENDPOINTS.AUTH.ME)
    return unwrapData(response.data)
  },

  async logout(): Promise<void> {
    await apiClient.post(API_ENDPOINTS.AUTH.LOGOUT)
  },
}

