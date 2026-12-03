/**
 * Phase E — Swagger coverage for Super Admin / HR Admin shared wire-up.
 * Source: hrms-ui/.tmp-swagger-live.js (leave module); payroll routes used by payrollApi but omitted from that export.
 *
 * Admin policy (implemented): payroll company settings + monthly input saves → `/superadmin/payroll` only
 * (`payrollWorkspacePolicy.ts`). HR Admin keeps existing payroll tabs without Settings; comp-off when API ships
 * is shared on Requests (`LEAVE_COMP_OFF_SERVER_API`); leave audit log UI remains Super Admin Audit tab only.
 */

export type PhaseESwaggerStatus = 'wired' | 'partial' | 'missing'

export type PhaseESwaggerItem = {
  id: string
  status: PhaseESwaggerStatus
  swaggerPaths: string[]
  frontend: string
  notes: string
}

export const PHASE_E_SWAGGER_MAP: PhaseESwaggerItem[] = [
  {
    id: 'payroll-company-settings',
    status: 'missing',
    swaggerPaths: [],
    frontend: 'PayrollSettingsTab (commented RTK until Swagger)',
    notes: 'GET/PATCH /payroll/settings not in .tmp-swagger-live.js — endpoints commented in payrollApi.ts.',
  },
  {
    id: 'payroll-monthly-inputs',
    status: 'missing',
    swaggerPaths: [],
    frontend: 'EmployeeMonthlyInputsCard / DetailPanelFooter',
    notes: 'POST /payroll/payslips/generate not in .tmp-swagger-live.js — generate mutation commented in payrollApi.ts.',
  },
  {
    id: 'payroll-rtk-blocked',
    status: 'missing',
    swaggerPaths: [],
    frontend: 'payrollApi (all /payroll/*)',
    notes:
      'PAYROLL_API_SWAGGER_BLOCKED: zero /payroll paths in .tmp-swagger-live.js. Endpoints unregistered; stub hooks + PAYROLL_SWAGGER_AUDIT_PATHS.',
  },
  {
    id: 'leave-audit-history',
    status: 'missing',
    swaggerPaths: [],
    frontend: 'Leave Audit tab',
    notes: 'No global leave settings audit log. Policy lists use GET /leave-policies/accrual and /carry-forward.',
  },
  {
    id: 'leave-comp-off',
    status: 'missing',
    swaggerPaths: [],
    frontend: 'HrRequestsTab comp-off segment',
    notes: 'No comp-off endpoints in Swagger. Segment hidden in server mode.',
  },
  {
    id: 'leave-approval-history',
    status: 'wired',
    swaggerPaths: ['/api/v1/leave-approval/history/{leaveRequestId}'],
    frontend: 'leaveApprovalApi.getApprovalHistory',
    notes: 'Per-request trail in request detail, not org-wide audit.',
  },
  {
    id: 'leave-balance-adjustments',
    status: 'partial',
    swaggerPaths: ['/api/v1/employee-leave-policies/adjustments'],
    frontend: 'leaveApi.adjustLeaveBalance',
    notes: 'POST only; no list endpoint for audit feed.',
  },
]