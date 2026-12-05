import type { UserRole } from '@/types/common.types'

export interface User {
  id: string | number
  firstName?: string
  lastName?: string
  email: string
  fullName: string
  phone?: string | null
  dateOfBirth?: string | null
  gender?: string | null
  role: UserRole
  roles?: UserRole[]
  status?: string
  avatarUrl?: string
  isEmailVerified: boolean
  isPhoneVerified?: boolean
  createdAt: string
}

export interface LoginPayload {
  email: string
  password: string
  rememberMe?: boolean
}

export interface SignupPayload {
  firstName?: string
  lastName?: string
  fullName?: string
  email: string
  phone?: string | null
  password: string
  role?: Exclude<UserRole, 'admin'>
}

export interface RoleOption {
  id: number
  code: UserRole
  name: string
}

export interface SelectRolePayload {
  roleCode: UserRole
  email?: string
}

export interface UpdateAuthProfilePayload {
  firstName?: string
  lastName?: string
  email?: string
  phone?: string | null
  dateOfBirth?: string | null
  gender?: string | null
}

export interface VerifyEmailPayload {
  code: string
  email?: string
}

export interface VerifyPhonePayload {
  phone: string
  code: string
}

export interface ChangePasswordPayload {
  currentPassword: string
  newPassword: string
}

export interface AuthTokens {
  accessToken: string
  refreshToken: string
}

export interface AuthResponse {
  user: User
  tokens: AuthTokens
}

export interface AuthState {
  user: User | null
  accessToken: string | null
  isAuthenticated: boolean
  isLoading: boolean
  error: string | null
  availableRoles: RoleOption[]
}

