/** Returns `/hradmin` or `/superadmin` when the path is an admin workspace; otherwise null. */
export function adminWorkspaceFromPath(pathname: string): `/hradmin` | `/superadmin` | null {
  if (pathname.startsWith('/superadmin')) return '/superadmin'
  if (pathname.startsWith('/hradmin')) return '/hradmin'
  return null
}

export function isAdminWorkspacePath(pathname: string): boolean {
  return adminWorkspaceFromPath(pathname) !== null
}