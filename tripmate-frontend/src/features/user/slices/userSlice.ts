import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { logout, logoutUser } from '@/features/auth/slices/authSlice'
import { storage } from '@/utils/storage'
import type { UserProfile, UserState, UpdateProfilePayload } from '../types/user.types'

const PROFILE_STORAGE_PREFIX = 'tripmate_profile_'

function loadStoredProfile(userId: string | number): UserProfile | null {
  return storage.get<UserProfile>(`${PROFILE_STORAGE_PREFIX}${userId}`)
}

function saveStoredProfile(profile: UserProfile | null): void {
  if (!profile || !profile.id) return
  storage.set(`${PROFILE_STORAGE_PREFIX}${profile.id}`, profile)
}

const initialState: UserState = {
  profile: null,
  isLoading: false,
  error: null,
}

export const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    setUserLoading(state, action: PayloadAction<boolean>) {
      state.isLoading = action.payload
    },
    hydrateUserProfile(state, action: PayloadAction<string | number>) {
      const stored = loadStoredProfile(action.payload)
      if (stored) {
        state.profile = stored
      }
    },
    setUserProfile(state, action: PayloadAction<UserProfile | null>) {
      state.profile = action.payload
      state.isLoading = false
      state.error = null
      saveStoredProfile(state.profile)
    },
    updateUserProfile(state, action: PayloadAction<UpdateProfilePayload>) {
      const prev = state.profile
      const nextFirstName = action.payload.firstName ?? prev?.firstName ?? ''
      const nextLastName = action.payload.lastName ?? prev?.lastName ?? ''
      const computedFullName =
        action.payload.firstName !== undefined || action.payload.lastName !== undefined
          ? `${nextFirstName} ${nextLastName}`.trim()
          : action.payload.fullName ?? prev?.fullName ?? ''

      state.profile = {
        id: action.payload.id ?? prev?.id ?? '',
        email: action.payload.email ?? prev?.email ?? '',
        role: prev?.role ?? 'customer',
        isEmailVerified: action.payload.isEmailVerified ?? prev?.isEmailVerified ?? false,
        createdAt: prev?.createdAt ?? new Date().toISOString(),
        ...prev,
        ...action.payload,
        firstName: nextFirstName,
        lastName: nextLastName,
        fullName: computedFullName,
      }
      saveStoredProfile(state.profile)
    },
    clearUserProfile(state) {
      state.profile = null
      state.isLoading = false
      state.error = null
    },
    setUserError(state, action: PayloadAction<string | null>) {
      state.error = action.payload
      state.isLoading = false
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(logout, (state) => {
        state.profile = null
        state.error = null
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.profile = null
        state.error = null
      })
      .addCase(logoutUser.rejected, (state) => {
        state.profile = null
        state.error = null
      })
  },
})

export const {
  setUserLoading,
  hydrateUserProfile,
  setUserProfile,
  updateUserProfile,
  clearUserProfile,
  setUserError,
} = userSlice.actions
export default userSlice.reducer
