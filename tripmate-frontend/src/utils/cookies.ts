/**
 * Cookie storage helper for client-side session metadata.
 * Auth JWT tokens are stored in HttpOnly cookies managed by the backend.
 */
export const cookies = {
  get<T>(name: string, defaultValue: T | null = null): T | null {
    if (typeof document === 'undefined') {
      return defaultValue
    }

    try {
      const target = `${encodeURIComponent(name)}=`
      for (const rawPart of document.cookie.split(';')) {
        const part = rawPart.trim()
        if (!part.startsWith(target)) continue
        const encodedVal = part.slice(target.length)
        const decoded = decodeURIComponent(encodedVal)
        return JSON.parse(decoded) as T
      }
      return defaultValue
    } catch {
      return defaultValue
    }
  },

  set<T>(name: string, value: T, maxAgeSeconds: number = 60 * 60 * 24 * 7): void {
    if (typeof document === 'undefined') {
      return
    }

    try {
      const secureFlag = window.location.protocol === 'https:' ? '; Secure' : ''
      const encoded = encodeURIComponent(JSON.stringify(value))
      document.cookie = `${encodeURIComponent(name)}=${encoded}; Path=/; Max-Age=${maxAgeSeconds}; SameSite=Lax${secureFlag}`
    } catch (error) {
      console.error(`Error saving ${name} cookie:`, error)
    }
  },

  remove(name: string): void {
    if (typeof document === 'undefined') {
      return
    }

    try {
      const secureFlag = window.location.protocol === 'https:' ? '; Secure' : ''
      document.cookie = `${encodeURIComponent(name)}=; Path=/; Max-Age=0; SameSite=Lax${secureFlag}`
    } catch (error) {
      console.error(`Error removing ${name} cookie:`, error)
    }
  },
}

