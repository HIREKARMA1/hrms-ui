/**
 * HireKarma A4 payslip, drawn in HTML to match the server PDF.
 * Rendered at A4 size (794 × 1123) and scaled down to fit its container.
 */

import type { PayslipLine } from '../../types/payslipRecords'
import { monthLabel, payslipTableRows, type PayslipTableRow } from '../../utils/payrollRecordState'

export type PayslipDocumentData = {
  employeeName: string
  employeeCode: string
  designation: string | null
  year: number
  month: number
  payDate: string | null
  workingDays: number
  payableDays: number
  lopDays: number
  earnings: PayslipLine[]
  deductions: PayslipLine[]
  net: number
  bankLabel: string | null
  paymentMode: string | null
  revisionNo: number
  isDraft: boolean
}

const HK_SIGNATURE_URL =
  'https://hrms-migrate.s3.ap-south-1.amazonaws.com/invoice/Screenshot+2026-12-22+160807.png'

const A4_WIDTH = 794
const A4_HEIGHT = 1123

function money(n: number, decimals = 0) {
  return n.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals === 0 ? 2 : decimals,
  })
}

function payDateLabel(iso: string | null) {
  if (!iso) return 'Pending'
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? 'Pending'
    : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

function SlipTable({
  title,
  rows,
  totalLabel,
  total,
}: {
  title: string
  rows: PayslipTableRow[]
  totalLabel: string
  total: number
}) {
  return (
    <section className="mt-6">
      <h3 className="mb-2 font-serif text-[19px] font-bold text-slate-800">{title}</h3>
      <table className="w-full border-collapse text-[15px] text-slate-800">
        <thead>
          <tr className="bg-[#8DA6DC] text-[12px] font-semibold">
            <th className="w-1/2 py-2.5 text-center">Description</th>
            <th className="w-1/2 py-2.5 text-center">Amount (₹)</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={`${row.label}-${index}`} className="border border-[#C9D3E3]">
              <td className="border-r border-[#C9D3E3] px-3 py-2 font-semibold">{row.label}</td>
              <td className="px-3 py-2 text-center">{money(row.amount)}</td>
            </tr>
          ))}
          <tr className="border border-[#C9D3E3] border-t-2 border-t-[#8DA6DC] font-semibold">
            <td className="py-2 text-center">{totalLabel}</td>
            <td className="py-2 text-center">{money(total)}</td>
          </tr>
        </tbody>
      </table>
    </section>
  )
}

export function PayslipDocument({ data, width }: { data: PayslipDocumentData; width: number }) {
  const scale = width / A4_WIDTH
  const table = payslipTableRows(data.earnings, data.deductions)
  const unpaid = data.lopDays > 0 ? ` · Unpaid leave ${money(data.lopDays)}` : ''
  const fields: Array<[string, string]> = [
    ['Month', monthLabel(data.year, data.month)],
    ['Employee Name', data.employeeName],
    ['Employee ID', data.employeeCode],
    ['Designation', data.designation || '—'],
    ['Pay Date', payDateLabel(data.payDate)],
    ['Days', `Paid ${money(data.payableDays)} of ${money(data.workingDays)}${unpaid}`],
  ]

  return (
    <div
      className="relative overflow-hidden rounded-md border border-hrms-border bg-white shadow-sm"
      style={{ width, height: A4_HEIGHT * scale }}
    >
      <div
        className="absolute top-0 left-0 origin-top-left bg-white"
        style={{ width: A4_WIDTH, height: A4_HEIGHT, transform: `scale(${scale})` }}
        aria-label="Payslip preview"
      >
        <svg className="absolute top-0 left-0" width="240" height="250" aria-hidden>
          <polygon points="0,0 200,0 0,160" fill="#3D5FA8" />
          <polygon points="200,0 235,0 14,246 0,246 0,224" fill="#D6E2F3" />
          <polygon points="70,78 122,78 106,100 54,100" fill="#A9BDE6" />
        </svg>
        <svg className="absolute right-0 bottom-0" width="240" height="250" aria-hidden>
          <polygon points="240,250 40,250 240,70" fill="#3D5FA8" />
          <polygon points="5,250 40,250 240,36 240,4" fill="#D6E2F3" />
          <polygon points="118,170 170,170 154,148 102,148" fill="#A9BDE6" />
        </svg>
        {data.isDraft ? (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="-rotate-[35deg] text-[72px] font-bold whitespace-nowrap text-slate-400/20">
              DRAFT · REVISION {data.revisionNo}
            </span>
          </div>
        ) : null}

        <div className="relative px-[88px] pt-[84px]">
          <h1 className="text-center font-serif text-[32px] leading-tight font-bold text-[#3D5FA8]">
            HireKarma Pvt.Ltd
            <br />
            PAYROLL SLIP
          </h1>
          {data.revisionNo > 1 || data.isDraft ? (
            <p className="mt-1 text-center text-[11px] text-slate-500">
              Revision {data.revisionNo}
              {data.isDraft ? ' · Draft (not published)' : ''}
            </p>
          ) : null}
          <hr className="mt-5 border-t-[1.5px] border-slate-600" />

          <dl className="mt-6 grid grid-cols-[150px_1fr] gap-y-1.5 text-[12.5px] font-semibold text-slate-800">
            {fields.map(([label, value]) => (
              <div key={label} className="contents">
                <dt>{label}</dt>
                <dd>: {value}</dd>
              </div>
            ))}
          </dl>

          <SlipTable
            title="Earnings"
            rows={table.earningRows}
            totalLabel="Total Earnings"
            total={table.totalEarnings}
          />
          <SlipTable
            title="Deductions"
            rows={table.deductionRows}
            totalLabel="Total Deductions"
            total={table.totalDeductions}
          />
        </div>

        <div className="absolute right-[88px] bottom-[64px] left-[88px] flex items-end justify-between">
          <dl className="grid grid-cols-[120px_1fr] gap-y-1.5 text-[12.5px] font-semibold text-slate-800">
            <dt>Net Pay</dt>
            <dd>: ₹{money(data.net, 2)}</dd>
            <dt>Bank Account</dt>
            <dd>: {data.bankLabel || 'As per payroll records'}</dd>
            <dt>Payment Mode</dt>
            <dd>: {data.paymentMode ?? 'Pending'}</dd>
          </dl>
          <div className="flex flex-col items-end gap-3">
            <img
              src={HK_SIGNATURE_URL}
              alt="HireKarma authorised signature"
              className="h-[104px] w-[226px] object-contain object-right-bottom"
            />
            <p className="text-right font-serif text-[11px] font-bold text-slate-800">
              Authorized by: Ganesh Chandra Dey
              <br />
              (Finance Manager)
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
