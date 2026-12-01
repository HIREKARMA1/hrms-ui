/**
 * Payroll sections via sidebar URLs and shared demo role (Leave viewer).
 */

import {
  isEmployeeExperience,
  isHrAdminExperience,
  type UserRole,
} from '@/features/leave/constants/userRoles'
import { useLeaveViewer } from '@/features/leave/hooks/useLeaveViewer'
import { FinanceInvoiceHistoryPage } from '@/features/finance/pages/FinanceInvoiceHistoryPage'
import { FinanceInvoicesPage } from '@/features/finance/pages/FinanceInvoicesPage'

import { PayrollPageHeader } from '../components/PayrollPageHeader'
import { PayrollErrorState } from '../components/PayrollErrorState'
import { PayrollSkeleton } from '../components/PayrollSkeleton'
import { PayrollOverviewTab } from '../components/overview/PayrollOverviewTab'
import { FinalSettlementTab } from '../components/settlement/FinalSettlementTab'
import { EmployeePayrollTab } from '../components/employeePayroll/EmployeePayrollTab'
import { SalaryStructuresTab } from '../components/structures/SalaryStructuresTab'
import { VariablePayTab } from '../components/variablePay/VariablePayTab'
import { MyPayslipsTab } from '../components/myPayslips/MyPayslipsTab'
import { PayrollPageChrome } from '../components/shared/PayrollPageChrome'
import { PayrollToastProvider } from '../components/PayrollToastProvider'
import { PayrollProvider } from '../context/PayrollProvider'
import { defaultPayrollTabForRole } from '../hooks/usePayrollPageTabs'
import { usePayrollRoute } from '../hooks/usePayrollRoute'
import { usePayroll } from '../hooks/usePayroll'
function PayrollPagePanels() {
  const { loading, error, warning, reload } = usePayroll()
  const { viewer, role, setViewerRole } = useLeaveViewer()
  const { activeTab, goToTab } = usePayrollRoute(role)

  const onRoleChange = (roleNext: UserRole) => {
    setViewerRole(roleNext)
    goToTab(defaultPayrollTabForRole(roleNext))
  }

  if (loading) return <PayrollSkeleton />
  if (error) return <PayrollErrorState message={error} onRetry={reload} />

  return (
    <div className="mx-auto grid w-full max-w-[1400px] grid-cols-1 gap-4 overflow-visible">
      <PayrollPageChrome header={<PayrollPageHeader viewer={viewer} role={role} onRoleChange={onRoleChange} />} />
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
        {isHrAdminExperience(role) ? (
          <>
            {activeTab === 'Overview' ? <PayrollOverviewTab /> : null}
            {activeTab === 'Employee Payroll' ? <EmployeePayrollTab /> : null}
            {activeTab === 'Variable Pay' ? <VariablePayTab /> : null}
            {activeTab === 'Salary Structures' ? <SalaryStructuresTab /> : null}
            {activeTab === 'Final Settlement' ? <FinalSettlementTab /> : null}
            {activeTab === 'Invoices' ? <FinanceInvoicesPage /> : null}
            {activeTab === 'Invoice History' ? <FinanceInvoiceHistoryPage /> : null}
          </>
        ) : null}
      </section>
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
