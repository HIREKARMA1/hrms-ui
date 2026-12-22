/**
 * One-time list of salary components and their rules; employees only carry values.
 */

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { getApiErrorMessage } from '@/services/api/errors'

import {
  useListSalaryComponentsQuery,
  useUpdateSalaryComponentMutation,
  type SalaryComponentDto,
} from '../../api/payrollApi'
import { SALARY_CALC_RULE_LABELS } from '../../constants/salaryTemplates'
import { formatCurrency } from '../../utils/formatCurrency'
import { PayrollTableColGroup } from '../shared/PayrollTableColGroup'
import {
  PAYROLL_TABLE_CLASS,
  PAYROLL_TABLE_WIDTHS,
  payrollTdClass,
  payrollThClass,
  payrollTheadClass,
  payrollTrClass,
} from '../shared/payrollTableLayout'
import { SalaryTypePill } from './SalaryTypePill'

function defaultLabel(component: SalaryComponentDto) {
  if (component.calcMode === 'PERCENT_OF') return `${Number(component.defaultPercent ?? 0)} %`
  if (component.calcMode === 'BALANCING') return 'Auto'
  if (component.calcMode === 'SLAB') {
    const top = component.slabs?.find((s) => s.upTo == null)
    return top ? `${formatCurrency(top.amount)} slab` : 'By slab'
  }
  return '—'
}

type SalaryComponentsMasterTabProps = {
  canManage: boolean
  onEdit: (component: SalaryComponentDto) => void
  onMessage: (message: string) => void
}

export function SalaryComponentsMasterTab({ canManage, onEdit, onMessage }: SalaryComponentsMasterTabProps) {
  const { data, isLoading, isError } = useListSalaryComponentsQuery()
  const [updateComponent] = useUpdateSalaryComponentMutation()
  const items = data?.items ?? []

  async function toggleActive(component: SalaryComponentDto, isActive: boolean) {
    try {
      await updateComponent({ id: component.id, body: { isActive } }).unwrap()
      onMessage(`${component.name} ${isActive ? 'switched on' : 'switched off'}.`)
    } catch (cause) {
      onMessage(getApiErrorMessage(cause, 'Could not update the component.'))
    }
  }

  return (
    <Card>
      <CardHeader className="border-b border-hrms-border pb-4">
        <CardTitle className="text-base font-semibold text-hrms-navy">Salary components</CardTitle>
        <CardDescription>
          Each component has a type and a calculation rule. Employees only get the values.
        </CardDescription>
      </CardHeader>
      <CardContent className="overflow-x-auto p-0">
        <table className={PAYROLL_TABLE_CLASS}>
          <PayrollTableColGroup widths={PAYROLL_TABLE_WIDTHS.salaryComponents} />
          <thead className={payrollTheadClass}>
            <tr className="text-xs uppercase tracking-wide">
              <th className={payrollThClass('text')}>Component</th>
              <th className={payrollThClass('text')}>Type</th>
              <th className={payrollThClass('text')}>Calculation</th>
              <th className={payrollThClass('text')}>Default</th>
              <th className={payrollThClass('text')}>Taxable</th>
              <th className={payrollThClass('text')}>Counts in CTC</th>
              <th className={payrollThClass('actions')}>Active</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-hrms-text-secondary">
                  Loading components…
                </td>
              </tr>
            ) : null}
            {isError ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-hrms-danger">
                  Could not load salary components.
                </td>
              </tr>
            ) : null}
            {items.map((component) => (
              <tr key={component.id} className={payrollTrClass}>
                <td className={payrollTdClass('text', true, 'name')} title={component.name}>
                  {canManage ? (
                    <button
                      type="button"
                      className="font-semibold text-hrms-navy hover:underline"
                      onClick={() => onEdit(component)}
                    >
                      {component.name}
                    </button>
                  ) : (
                    component.name
                  )}
                </td>
                <td className={payrollTdClass('text')}>
                  <SalaryTypePill type={component.type} />
                </td>
                <td className={payrollTdClass('text')}>{SALARY_CALC_RULE_LABELS[component.calcMode]}</td>
                <td className={payrollTdClass('text', false, 'secondary')}>{defaultLabel(component)}</td>
                <td className={payrollTdClass('text')}>{component.isTaxable ? 'Yes' : 'No'}</td>
                <td className={payrollTdClass('text')}>{component.type === 'DEDUCTION' ? 'No' : 'Yes'}</td>
                <td className={payrollTdClass('actions')}>
                  <Switch
                    checked={component.isActive}
                    disabled={!canManage}
                    aria-label={`${component.name} active`}
                    onCheckedChange={(checked) => void toggleActive(component, checked)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  )
}
