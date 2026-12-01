/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Backend API base URL including the global prefix, e.g. http://localhost:3000/api/v1 */
  readonly API_BASE_URL: string
  /** Optional canonical public site origin used when building share links. */
  readonly VITE_PUBLIC_FRONTEND_BASE_URL?: string
  /** `true` to upload employee profile photos via POST /uploads. Optional; off by default. */
  readonly VITE_EMPLOYEE_PHOTO_UPLOAD_ENABLED?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
