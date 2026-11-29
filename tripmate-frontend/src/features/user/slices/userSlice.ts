import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { UserProfile, UserState, UpdateProfilePayload } from '../types/user.types'

const defaultProfile: UserProfile = {
  id: 'user-anuj-kumar',
  firstName: 'Anuj',
  lastName: 'Kumar',
  fullName: 'Anuj Kumar',
  email: 'anujkumar@email.com',
  phoneNumber: '+91 98765 43210',
  isPhoneVerified: true,
  isEmailVerified: true,
  dateOfBirth: '04 May 2000',
  gender: 'Male',
  role: 'guest',
  avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
  coverUrl: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1600&q=80',
  completionPercentage: 80,
  travelPreferences: ['Mountain Hiking', 'Luxury Villas', 'Local Food Dining', 'Lake Retreats'],
  createdAt: '2026-01-15T00:00:00.000Z',
}

const initialState: UserState = {
  profile: defaultProfile,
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
    setUserProfile(state, action: PayloadAction<UserProfile>) {
      state.profile = action.payload
      state.isLoading = false
      state.error = null
    },
    updateUserProfile(state, action: PayloadAction<UpdateProfilePayload>) {
      if (state.profile) {
        state.profile = {
          ...state.profile,
          ...action.payload,
          fullName:
            action.payload.firstName || action.payload.lastName
              ? `${action.payload.firstName ?? state.profile.firstName} ${action.payload.lastName ?? state.profile.lastName}`.trim()
              : state.profile.fullName,
        }
      }
    },
    setUserError(state, action: PayloadAction<string | null>) {
      state.error = action.payload
      state.isLoading = false
    },
  },
})

export const { setUserLoading, setUserProfile, updateUserProfile, setUserError } = userSlice.actions
export default userSlice.reducer
