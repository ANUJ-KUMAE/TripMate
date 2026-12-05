import { configureStore } from '@reduxjs/toolkit'
import { authSuccess, logout } from '@/features/auth/slices/authSlice'
import { configureApiAuth } from '@/services/api/apiClient'
import { rootReducer } from './rootReducer'

export const store = configureStore({
  reducer: rootReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        // Ignore date strings or common non-serializable edge cases if needed
        ignoredActionPaths: ['payload.timestamp'],
      },
    }),
  devTools: import.meta.env.DEV,
})

configureApiAuth({
  onRefreshSuccess: (payload) => {
    store.dispatch(authSuccess(payload))
  },
  onUnauthorized: () => {
    store.dispatch(logout())
  },
})

export type AppDispatch = typeof store.dispatch

