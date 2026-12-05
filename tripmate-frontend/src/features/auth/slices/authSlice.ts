import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { STORAGE_KEYS } from '@/constants/storageKeys'
import { authApi } from '@/services/api/authApi'
import { ApiError } from '@/services/api/apiError'
import { cookies } from '@/utils/cookies'
import { storage } from '@/utils/storage'
import type {
  AuthResponse,
  AuthState,
  ChangePasswordPayload,
  LoginPayload,
  RoleOption,
  SelectRolePayload,
  SignupPayload,
  UpdateAuthProfilePayload,
  User,
  VerifyEmailPayload,
  VerifyPhonePayload,
} from '../types/auth.types'

const LOGGED_OUT_COOKIE = 'tripmate_logged_out'

// Clear any legacy localStorage auth tokens from earlier builds
storage.remove(STORAGE_KEYS.ACCESS_TOKEN)
storage.remove(STORAGE_KEYS.REFRESH_TOKEN)
storage.remove('tripmate_logged_out')

const storedLoggedOut = cookies.get<boolean>(LOGGED_OUT_COOKIE) === true
const initialUser = storedLoggedOut ? null : cookies.get<User>(STORAGE_KEYS.USER_DATA)

const initialState: AuthState = {
  user: initialUser,
  accessToken: null,
  isAuthenticated: Boolean(initialUser),
  isLoading: false,
  error: null,
  availableRoles: [],
}

function getAuthErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiError || err instanceof Error) {
    return err.message || fallback
  }
  return fallback
}

function applyAuthSuccess(state: AuthState, payload: AuthResponse): void {
  state.isLoading = false
  state.isAuthenticated = true
  state.user = payload.user
  state.accessToken = payload.tokens.accessToken
  state.error = null

  cookies.remove(LOGGED_OUT_COOKIE)
  cookies.set(STORAGE_KEYS.USER_DATA, payload.user)
  storage.remove(STORAGE_KEYS.ACCESS_TOKEN)
  storage.remove(STORAGE_KEYS.REFRESH_TOKEN)
  storage.remove(STORAGE_KEYS.USER_DATA)
}

function applyLogout(state: AuthState): void {
  state.user = null
  state.accessToken = null
  state.isAuthenticated = false
  state.isLoading = false
  state.error = null

  cookies.set(LOGGED_OUT_COOKIE, true)
  cookies.remove(STORAGE_KEYS.USER_DATA)
  storage.remove(STORAGE_KEYS.ACCESS_TOKEN)
  storage.remove(STORAGE_KEYS.REFRESH_TOKEN)
  storage.remove(STORAGE_KEYS.USER_DATA)
}

export const loginUser = createAsyncThunk<
  AuthResponse,
  LoginPayload,
  { rejectValue: string }
>('auth/loginUser', async (payload, { rejectWithValue }) => {
  try {
    return await authApi.login(payload)
  } catch (err: unknown) {
    return rejectWithValue(getAuthErrorMessage(err, 'Invalid email or password'))
  }
})

export const signupUser = createAsyncThunk<
  AuthResponse,
  SignupPayload,
  { rejectValue: string }
>('auth/signupUser', async (payload, { rejectWithValue }) => {
  try {
    return await authApi.signup(payload)
  } catch (err: unknown) {
    return rejectWithValue(getAuthErrorMessage(err, 'Registration failed'))
  }
})

export const fetchRoles = createAsyncThunk<
  RoleOption[],
  void,
  { rejectValue: string }
>('auth/fetchRoles', async (_, { rejectWithValue }) => {
  try {
    return await authApi.getRoles()
  } catch (err: unknown) {
    return rejectWithValue(getAuthErrorMessage(err, 'Failed to load roles'))
  }
})

export const selectUserRole = createAsyncThunk<
  AuthResponse,
  SelectRolePayload,
  { rejectValue: string }
>('auth/selectUserRole', async (payload, { rejectWithValue }) => {
  try {
    return await authApi.selectRole(payload)
  } catch (err: unknown) {
    return rejectWithValue(getAuthErrorMessage(err, 'Failed to save selected role'))
  }
})

export const fetchCurrentUser = createAsyncThunk<
  User,
  void,
  { rejectValue: string }
>('auth/fetchCurrentUser', async (_, { rejectWithValue }) => {
  try {
    return await authApi.getCurrentUser()
  } catch (err: unknown) {
    return rejectWithValue(getAuthErrorMessage(err, 'Failed to fetch user'))
  }
})

export const updateAuthProfile = createAsyncThunk<
  User,
  UpdateAuthProfilePayload,
  { rejectValue: string }
>('auth/updateAuthProfile', async (payload, { rejectWithValue }) => {
  try {
    return await authApi.updateProfile(payload)
  } catch (err: unknown) {
    return rejectWithValue(getAuthErrorMessage(err, 'Failed to update profile'))
  }
})

export const verifyUserEmail = createAsyncThunk<
  AuthResponse,
  VerifyEmailPayload,
  { rejectValue: string }
>('auth/verifyUserEmail', async (payload, { rejectWithValue }) => {
  try {
    return await authApi.verifyEmail(payload)
  } catch (err: unknown) {
    return rejectWithValue(getAuthErrorMessage(err, 'Email verification failed'))
  }
})

export const verifyUserPhone = createAsyncThunk<
  User,
  VerifyPhonePayload,
  { rejectValue: string }
>('auth/verifyUserPhone', async (payload, { rejectWithValue }) => {
  try {
    return await authApi.verifyPhone(payload)
  } catch (err: unknown) {
    return rejectWithValue(getAuthErrorMessage(err, 'Phone verification failed'))
  }
})

export const changeUserPassword = createAsyncThunk<
  { success: boolean },
  ChangePasswordPayload,
  { rejectValue: string }
>('auth/changeUserPassword', async (payload, { rejectWithValue }) => {
  try {
    return await authApi.changePassword(payload)
  } catch (err: unknown) {
    return rejectWithValue(getAuthErrorMessage(err, 'Failed to change password'))
  }
})

export const logoutUser = createAsyncThunk<void, void>(
  'auth/logoutUser',
  async () => {
    try {
      await authApi.logout()
    } catch {
      // Clear local auth session state even if the API is unreachable
    }
  },
)

export const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    authStart(state) {
      state.isLoading = true
      state.error = null
    },
    authSuccess(state, action: PayloadAction<AuthResponse>) {
      applyAuthSuccess(state, action.payload)
    },
    authFailure(state, action: PayloadAction<string>) {
      state.isLoading = false
      state.error = action.payload
    },
    clearAuthError(state) {
      state.error = null
    },
    setUser(state, action: PayloadAction<User>) {
      state.user = action.payload
      cookies.set(STORAGE_KEYS.USER_DATA, action.payload)
    },
    logout(state) {
      applyLogout(state)
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginUser.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        applyAuthSuccess(state, action.payload)
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload ?? 'Invalid email or password'
      })
      .addCase(signupUser.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(signupUser.fulfilled, (state, action) => {
        applyAuthSuccess(state, action.payload)
      })
      .addCase(signupUser.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload ?? 'Registration failed'
      })
      .addCase(fetchRoles.fulfilled, (state, action) => {
        state.availableRoles = action.payload
      })
      .addCase(selectUserRole.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(selectUserRole.fulfilled, (state, action) => {
        applyAuthSuccess(state, action.payload)
      })
      .addCase(selectUserRole.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload ?? 'Failed to save selected role'
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        state.user = action.payload
        state.isAuthenticated = true
        cookies.set(STORAGE_KEYS.USER_DATA, action.payload)
      })
      .addCase(updateAuthProfile.fulfilled, (state, action) => {
        state.user = action.payload
        state.error = null
        cookies.set(STORAGE_KEYS.USER_DATA, action.payload)
      })
      .addCase(verifyUserEmail.fulfilled, (state, action) => {
        applyAuthSuccess(state, action.payload)
      })
      .addCase(verifyUserPhone.fulfilled, (state, action) => {
        state.user = action.payload
        state.error = null
        cookies.set(STORAGE_KEYS.USER_DATA, action.payload)
      })
      .addCase(logoutUser.fulfilled, (state) => {
        applyLogout(state)
      })
      .addCase(logoutUser.rejected, (state) => {
        applyLogout(state)
      })
  },
})

export const {
  authStart,
  authSuccess,
  authFailure,
  clearAuthError,
  setUser,
  logout,
} = authSlice.actions
export default authSlice.reducer

