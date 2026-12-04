/**
 * Non-seed payroll settings for signed-in sessions when no company settings API exists.
 * Statutory toggles are off; component list may be filled from GET /payroll/components.
 */

import type { PayrollSettings } from '../types/payrollSettings'

export const neutralPayrollSettings: PayrollSettings = {
  salaryComponents: [],
  pfEnabled: false,
  pfEmployeeRate: 0,
  pfEmployerRate: 0,
  pfApplyCeiling: false,
  pfWageCeiling: 0,
  esiEnabled: false,
  esiGrossLimit: 0,
  esiEmployeeRate: 0,
  esiEmployerRate: 0,
  professionalTaxEnabled: false,
  professionalTaxState: '',
  professionalTaxSlabs: [],
  professionalTaxSlabsByState: {},
  tdsMode: 'manual_per_employee',
  lossOfPayBasis: 'calendar_days',
  workingDaysPerMonth: 22,
  payDayOfMonth: 1,
  overtimeRules: {
    enabled: false,
    rateMultiplier: 1,
    rateBase: 'Basic',
    workingDaysPerMonth: 26,
    hoursPerDay: 8,
    maxHoursPerMonth: null,
  },
  bonusRules: {
    statutoryBonusPercent: 0,
    eligibilitySalaryLimit: 0,
    calculationWageCeiling: 0,
    bonusWageBase: 'Basic',
  },
  variablePayTreatment: {
    overtime: {
      includedInPfWages: false,
      includedInEsiWages: false,
      includedInProfessionalTaxGross: false,
    },
    bonus: {
      includedInPfWages: false,
      includedInEsiWages: false,
      includedInProfessionalTaxGross: false,
    },
    incentive: {
      includedInPfWages: false,
      includedInEsiWages: false,
      includedInProfessionalTaxGross: false,
    },
  },
  finalSettlementRules: {
    leaveEncashmentRateBase: 'Basic',
    leaveEncashmentDayDivisor: 30,
    noticeRecoveryRateBase: 'Gross',
    noticeRecoveryDayDivisor: 30,
    gratuityEnabled: false,
    gratuityMinYears: 5,
    gratuityDaysPerYear: 15,
    gratuityDayDivisor: 26,
    gratuityMaxAmount: 0,
    gratuityWageBase: 'Basic',
  },
}