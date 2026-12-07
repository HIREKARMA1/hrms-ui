export type AccrualPendingRun = 'accrual' | 'yearEndReset' | 'expire'

export function accrualRunDialogCopy(
  run: AccrualPendingRun,
  asOfDate: string,
  fromYear: number,
  expireYear: number,
): { title: string; description: string; label: string } {
  if (run === 'accrual') {
    return {
      title: 'Run accrual?',
      description: `Posts accrual credits as of ${asOfDate} for every eligible employee under the active accrual policies.`,
      label: 'Run accrual',
    }
  }
  if (run === 'yearEndReset') {
    return {
      title: 'Run year-end reset?',
      description: `Opens ${fromYear + 1} leave balances at zero for eligible employees. Unused ${fromYear} days are not carried forward. HR must set leave credits again for the new year.`,
      label: 'Reset to zero',
    }
  }
  return {
    title: 'Expire carried-forward leave?',
    description: `Expires carried-forward days in ${expireYear} that are past their policy expiry.`,
    label: 'Expire',
  }
}
