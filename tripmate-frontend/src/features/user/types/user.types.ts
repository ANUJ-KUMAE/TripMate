import type { User } from '@/features/auth/types/auth.types'

export interface UserProfile extends User {
  firstName: string
  lastName: string
  phoneNumber?: string
  isPhoneVerified?: boolean
  dateOfBirth?: string
  gender?: string
  coverUrl?: string
  avatarUrl?: string
  bio?: string
  address?: string
  completionPercentage?: number
  travelPreferences?: string[]
}

export interface UpdateProfilePayload {
  firstName?: string
  lastName?: string
  fullName?: string
  email?: string
  phoneNumber?: string
  dateOfBirth?: string
  gender?: string
  bio?: string
  address?: string
  avatarUrl?: string
  coverUrl?: string
}

export interface UserState {
  profile: UserProfile | null
  isLoading: boolean
  error: string | null
}
