/**
 * Single place where Vite environment variables are read.
 * Everything else in the app should import from here.
 */
function requireEnv(name: keyof ImportMetaEnv): string {
  const value = import.meta.env[name]
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(
      `Missing environment variable ${name}. Copy .env.example to .env and set it.`,
    )
  }
  return value.trim()
}

/** Opt-in boolean flag: only the exact string `true` enables it. */
function readFlag(name: keyof ImportMetaEnv): boolean {
  const value = import.meta.env[name]
  return typeof value === 'string' && value.trim().toLowerCase() === 'true'
}

/**
 * When the UI is opened via LAN IP (phone/tablet), rewrite localhost API hosts
 * to the same hostname so login does not hit the device itself.
 */
function resolveApiBaseUrl(): string {
  const configured = requireEnv('API_BASE_URL').replace(/\/+$/, '')
  if (typeof window === 'undefined') return configured

  try {
    const apiUrl = new URL(configured)
    const pageHost = window.location.hostname
    const apiIsLoopback =
      apiUrl.hostname === 'localhost' || apiUrl.hostname === '127.0.0.1'
    const pageIsLoopback =
      pageHost === 'localhost' || pageHost === '127.0.0.1'

    if (apiIsLoopback && !pageIsLoopback) {
      apiUrl.hostname = pageHost
      return apiUrl.toString().replace(/\/+$/, '')
    }
  } catch {
    // Keep configured URL if parsing fails.
  }

  return configured
}

export const env = {
  apiBaseUrl: resolveApiBaseUrl(),
  publicFrontendBaseUrl: (
    import.meta.env.VITE_PUBLIC_FRONTEND_BASE_URL?.trim() ||
    (typeof window === 'undefined' ? '' : window.location.origin)
  ).replace(/\/+$/, ''),
  /** Send employee profile photos to POST /uploads. Off unless explicitly enabled. */
  employeePhotoUploadEnabled: readFlag('VITE_EMPLOYEE_PHOTO_UPLOAD_ENABLED'),
} as const
