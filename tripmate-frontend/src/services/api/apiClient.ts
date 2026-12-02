import axios, { type AxiosError } from 'axios'
import { ENV } from '@/config/env'
import { STORAGE_KEYS } from '@/constants/storageKeys'
import { cookies } from '@/utils/cookies'
import { storage } from '@/utils/storage'
import { ApiError } from './apiError'
import type { ApiErrorResponse } from '@/types/api.types'

export const apiClient = axios.create({
  baseURL: ENV.API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
  timeout: 15000,
})

// Response interceptor: standardize error format
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorResponse>) => {
    if (error.response) {
      const data = error.response.data
      const rawMessage = data?.message
      const message = Array.isArray(rawMessage)
        ? rawMessage.join(', ')
        : rawMessage || error.message || 'An unexpected error occurred'
      const status = error.response.status

      if (status === 401) {
        // Token expired or invalid: clear session cookie metadata
        cookies.remove(STORAGE_KEYS.USER_DATA)
        storage.remove(STORAGE_KEYS.ACCESS_TOKEN)
        storage.remove(STORAGE_KEYS.REFRESH_TOKEN)
        storage.remove(STORAGE_KEYS.USER_DATA)
      }

      return Promise.reject(new ApiError(message, status, data?.errors))
    }

    if (error.request) {
      return Promise.reject(new ApiError('Network error: Unable to connect to server', 0))
    }

    return Promise.reject(new ApiError(error.message || 'Request setup error', 500))
  },
)

