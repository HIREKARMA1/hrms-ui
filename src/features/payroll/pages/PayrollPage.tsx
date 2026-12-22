/**
 * Payroll sections via sidebar URLs and shared demo role (Leave viewer).
 */

import { useLocation } from 'react-router-dom'

import {
  isEmployeeExperience,
  isHrAdminExperience,
  isSuperAdminExperience,
  type UserRole,
} from '@/features/leave/constants/userRoles'
import { useAppSelector } from '@/app/store/hooks'
import { selectAccessToken } from '@/features/auth/store/authSlice'
import { useLeaveViewer } from '@/features/leave/hooks/useLeaveViewer'
import { isHrAdminOnlyExperience } from '@/features/leave/constants/userRoles'
import { AdminWorkspaceNotice } from '@/features/rbac/components/AdminWorkspaceNotice'
import { adminWorkspaceFromPath } from '@/features/rbac/utils/adminWorkspaceFromPath'
import { FinanceInvoiceHistoryPage } from '@/features/finance/pages/FinanceInvoiceHistoryPage'
import { FinanceInvoicesPage } from '@/features/finance/pages/FinanceInvoicesPage'

import { PayrollPageHeader } from '../components/PayrollPageHeader'
import { PayrollErrorState } from '../components/PayrollErrorState'
import { RunPayrollDialog } from '../components/RunPayrollDialog'
import { PayrollSkeleton } from '../components/PayrollSkeleton'
import { PayrollSettingsTab } from '../components/settings/PayrollSettingsTab'
import { PayrollOverviewTab } from '../components/overview/PayrollOverviewTab'
import { FinalSettlementTab } from '../components/settlement/FinalSettlementTab'
import { EmployeePayrollTab } from '../components/employeePayroll/EmployeePayrollTab'
import { SalaryStructuresTab } from '../components/structures/SalaryStructuresTab'
import { VariablePayTab } from '../components/variablePay/VariablePayTab'
import { MyPayslipsTab } from '../components/myPayslips/MyPayslipsTab'
import { MyVariablePayTab } from '../components/myVariablePay/MyVariablePayTab'
import { PayrollPageChrome } from '../components/shared/PayrollPageChrome'
import { PayrollToastProvider } from '../components/PayrollToastProvider'
import { PayrollProvider } from '../context/PayrollProvider'
import { defaultPayrollTabForRole } from '../hooks/usePayrollPageTabs'
import { usePayrollRoute } from '../hooks/usePayrollRoute'
import { usePayroll } from '../hooks/usePayroll'
import { HR_ADMIN_PAYROLL_POLICY_NOTICE } from '../utils/payrollWorkspacePolicy'
function PayrollPagePanels() {
  const { loading, error, warning, reload } = usePayroll()
  const { viewer, role, setViewerRole } = useLeaveViewer()
  const { activeTab, goToTab } = usePayrollRoute(role)
  const { pathname } = useLocation()
  const signedIn = Boolean(useAppSelector(selectAccessToken))
  const hrAdminWorkspace =
    signedIn && isHrAdminOnlyExperience(role) && adminWorkspaceFromPath(pathname) === '/hradmin'

  const onRoleChange = (roleNext: UserRole) => {
    setViewerRole(roleNext)
    goToTab(defaultPayrollTabForRole(roleNext))
  }

  if (loading) return <PayrollSkeleton />
  if (error) return <PayrollErrorState message={error} onRetry={reload} />

  return (
    <div className="mx-auto grid w-full min-w-0 max-w-[1400px] grid-cols-1 gap-4 overflow-x-hidden overflow-y-visible">
      <PayrollPageChrome header={<PayrollPageHeader viewer={viewer} role={role} onRoleChange={onRoleChange} />} />
      {hrAdminWorkspace ? (
        <AdminWorkspaceNotice
          title="HR Admin payroll scope"
          variant="read-only"
          className="min-w-0 break-words text-[13px] leading-relaxed sm:text-sm"
        >
          {HR_ADMIN_PAYROLL_POLICY_NOTICE}
        </AdminWorkspaceNotice>
      ) : null}
      {warning ? (
        <div
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          {warning}{' '}
          <button type="button" className="font-medium underline" onClick={reload}>
            Retry
          </button>
        </div>
      ) : null}
      <section aria-label={activeTab} className="min-h-0 w-full overflow-visible" id={`payroll-page-panel-${activeTab}`}>
        {isEmployeeExperience(role) && activeTab === 'My Payslips' ? <MyPayslipsTab /> : null}
        {isEmployeeExperience(role) && activeTab === 'My Variable Pay' ? <MyVariablePayTab /> : null}
        {isHrAdminExperience(role) ? (
          <>
            {activeTab === 'Overview' ? <PayrollOverviewTab /> : null}
            {activeTab === 'Employee Payroll' ? <EmployeePayrollTab /> : null}
            {activeTab === 'Variable Pay' ? <VariablePayTab /> : null}
            {activeTab === 'Salary Structures' ? <SalaryStructuresTab /> : null}
            {activeTab === 'Final Settlement' ? <FinalSettlementTab /> : null}
            {activeTab === 'Invoices' ? <FinanceInvoicesPage /> : null}
            {activeTab === 'Invoice History' ? <FinanceInvoiceHistoryPage /> : null}
            {isSuperAdminExperience(role) && activeTab === 'Settings' ? <PayrollSettingsTab /> : null}
          </>
        ) : null}
      </section>
      {isHrAdminExperience(role) ? <RunPayrollDialog /> : null}
    </div>
  )
}

export function PayrollPage() {
  return (
    <PayrollToastProvider>
      <PayrollProvider>
        <PayrollPagePanels />
      </PayrollProvider>
    </PayrollToastProvider>
  )
}

export default PayrollPage
