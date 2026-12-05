import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { ENV } from '@/config/env'
import { API_ENDPOINTS } from '@/constants/apiEndpoints'
import { STORAGE_KEYS } from '@/constants/storageKeys'
import { cookies } from '@/utils/cookies'
import { storage } from '@/utils/storage'
import { ApiError } from './apiError'
import type { ApiErrorResponse } from '@/types/api.types'
import type { AuthResponse } from '@/features/auth/types/auth.types'

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean
}

interface ApiAuthCallbacks {
  onRefreshSuccess?: (payload: AuthResponse) => void
  onUnauthorized?: () => void
}

let authCallbacks: ApiAuthCallbacks = {}
let refreshPromise: Promise<AuthResponse | null> | null = null

export function configureApiAuth(callbacks: ApiAuthCallbacks): void {
  authCallbacks = callbacks
}

const SKIP_REFRESH_PATHS = [
  API_ENDPOINTS.AUTH.LOGIN,
  API_ENDPOINTS.AUTH.SIGNUP,
  API_ENDPOINTS.AUTH.REGISTER,
  API_ENDPOINTS.AUTH.REFRESH,
  API_ENDPOINTS.AUTH.LOGOUT,
]

function clearSessionMetadata(): void {
  cookies.remove(STORAGE_KEYS.USER_DATA)
  storage.remove(STORAGE_KEYS.ACCESS_TOKEN)
  storage.remove(STORAGE_KEYS.REFRESH_TOKEN)
  storage.remove(STORAGE_KEYS.USER_DATA)
}

async function requestTokenRefresh(): Promise<AuthResponse | null> {
  if (!refreshPromise) {
    refreshPromise = axios
      .post<AuthResponse>(
        `${ENV.API_BASE_URL}${API_ENDPOINTS.AUTH.REFRESH}`,
        {},
        {
          withCredentials: true,
          headers: { 'Content-Type': 'application/json' },
          timeout: 15000,
        },
      )
      .then((res) => {
        const raw = res.data as AuthResponse | { success: boolean; data: AuthResponse }
        const data =
          typeof raw === 'object' &&
          raw !== null &&
          'data' in raw &&
          'success' in raw
            ? raw.data
            : (raw as AuthResponse)
        authCallbacks.onRefreshSuccess?.(data)
        return data
      })
      .catch(() => null)
      .finally(() => {
        refreshPromise = null
      })
  }
  return refreshPromise
}

export const apiClient = axios.create({
  baseURL: ENV.API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
  timeout: 15000,
})

// Response interceptor: refresh expired access cookies on 401 and standardize errors
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorResponse>) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined
    const status = error.response?.status
    const requestUrl = originalRequest?.url ?? ''
    const shouldSkipRefresh = SKIP_REFRESH_PATHS.some((path) =>
      requestUrl.includes(path),
    )

    if (status === 401 && originalRequest && !originalRequest._retry && !shouldSkipRefresh) {
      originalRequest._retry = true
      const refreshed = await requestTokenRefresh()
      if (refreshed) {
        return apiClient(originalRequest)
      }

      clearSessionMetadata()
      authCallbacks.onUnauthorized?.()
    } else if (status === 401 && !shouldSkipRefresh) {
      clearSessionMetadata()
      authCallbacks.onUnauthorized?.()
    }

    if (error.response) {
      const data = error.response.data
      const rawMessage = data?.message
      const message = Array.isArray(rawMessage)
        ? rawMessage.join(', ')
        : rawMessage || error.message || 'An unexpected error occurred'

      return Promise.reject(
        new ApiError(message, error.response.status, data?.errors),
      )
    }

    if (error.request) {
      return Promise.reject(new ApiError('Network error: Unable to connect to server', 0))
    }

    return Promise.reject(new ApiError(error.message || 'Request setup error', 500))
  },
)

