import type { User } from '@/features/auth/types/auth.types'

export interface SavedAddress {
  id: string
  label: string
  street: string
  city: string
  state: string
  postalCode: string
  country: string
  isDefault: boolean
}

export interface SavedPaymentMethod {
  id: string
  brand: string
  last4: string
  expiryMonth: string
  expiryYear: string
  cardholderName: string
  isDefault: boolean
}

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
  preferredCurrency?: string
  preferredLanguage?: string
  addresses?: SavedAddress[]
  paymentMethods?: SavedPaymentMethod[]
  twoFactorEnabled?: boolean
  passwordUpdatedAt?: string
}

export interface UpdateProfilePayload {
  id?: string | number
  firstName?: string
  lastName?: string
  fullName?: string
  email?: string
  phoneNumber?: string
  isPhoneVerified?: boolean
  isEmailVerified?: boolean
  dateOfBirth?: string
  gender?: string
  bio?: string
  address?: string
  avatarUrl?: string
  coverUrl?: string
  travelPreferences?: string[]
  preferredCurrency?: string
  preferredLanguage?: string
  addresses?: SavedAddress[]
  paymentMethods?: SavedPaymentMethod[]
  twoFactorEnabled?: boolean
  passwordUpdatedAt?: string
}

export interface UserState {
  profile: UserProfile | null
  isLoading: boolean
  error: string | null
}
