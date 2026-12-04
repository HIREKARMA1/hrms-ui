/**

 * Payroll routes not present in hrms-ui/.tmp-swagger-live.js — do not call until documented in Swagger.

 */



/** Strict audit: no `/payroll/*` paths in .tmp-swagger-live.js (Dec 2025 export). */

/** Payroll backend routes are live — keep false so RTK endpoints and overview widgets call the API. */
export const PAYROLL_API_SWAGGER_BLOCKED = false



export const PAYROLL_API_SWAGGER_PENDING =

  'Payroll API calls are disabled until /payroll routes appear in .tmp-swagger-live.js.'



export const PAYROLL_SETTINGS_SWAGGER_PENDING =

  'GET/PATCH /payroll/settings is not in .tmp-swagger-live.js. Company settings stay read-only until Swagger documents the route.'



export const PAYROLL_GENERATE_SWAGGER_PENDING =

  'POST /payroll/payslips/generate is not in .tmp-swagger-live.js. Payslip generate is disabled until Swagger documents the route.'



/** Paths used by payrollApi when re-enabled — none matched live Swagger at audit time. */

export const PAYROLL_SWAGGER_AUDIT_PATHS = [

  'GET /payroll/components',

  'GET|POST /payroll/structures',

  'GET /payroll/structures/{id}',

  'GET|POST /payroll/variable',

  'POST /payroll/variable/{id}/review',

  'GET|POST /payroll/runs',

  'GET /payroll/runs/{id}/eligible',

  'POST /payroll/runs/{id}/calculate',

  'POST /payroll/runs/{id}/lock',

  'POST /payroll/runs/{id}/mark-salary-sent',

  'GET /payroll/payslips',

  'GET /payroll/payslips/me',

  'GET /payroll/payslips/{id}',

  'POST /payroll/payslips/generate',

  'PATCH /payroll/payslips/{id}/status',

  'POST /payroll/payslips/status/bulk',

  'GET /payroll/payslips/{id}/pdf',

  'GET|POST /payroll/settlements',

  'POST /payroll/settlements/{id}/lock',

  'GET /payroll/dashboard',

  'GET /payroll/settings',

  'PATCH /payroll/settings',

] as const


