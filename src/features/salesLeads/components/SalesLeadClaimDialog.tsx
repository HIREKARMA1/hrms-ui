import { Hand, Loader2 } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { APP_BANNER_ERROR, APP_BANNER_INFO } from '@/components/design/appUi'
import { LEADS_FILTER_INPUT, LEADS_SECONDARY_BUTTON } from '@/features/leads/components/shared/leadsUi'
import {
  PayrollDialogBody,
  PayrollDialogCloseButton,
  PayrollDialogContent,
  PayrollDialogFooter,
  PayrollDialogHeader,
  PayrollDialogOverlay,
  PayrollDialogPortal,
  PayrollDialogRoot,
} from '@/features/payroll/components/shared/PayrollDialog'
import { getApiErrorMessage } from '@/services/api/errors'
import { cn } from '@/lib/utils'

import { useClaimSalesLeadsMutation, useGetSalesLeadClaimPoolQuery } from '../api/salesLeadsApi'

const MAX_CLAIM = 500
const QUICK_COUNTS = [5, 10, 25, 50]

type Props = {
  onClose: () => void
  onNotify: (message: string, tone?: 'success' | 'error') => void
}

/** Lets an employee take a number of unassigned department leads. Mount only while open. */
export function SalesLeadClaimDialog({ onClose, onNotify }: Props) {
  const { data, isLoading, isError, error } = useGetSalesLeadClaimPoolQuery()
  const [claim, claimState] = useClaimSalesLeadsMutation()
  const [countText, setCountText] = useState('10')
  const [submitError, setSubmitError] = useState<string | null>(null)

  const available = data?.available ?? 0
  const limit = Math.min(available, MAX_CLAIM)
  const count = Number(countText)
  const valid = Number.isInteger(count) && count >= 1 && count <= limit

  async function handleClaim() {
    if (!valid) return
    setSubmitError(null)
    try {
      const result = await claim({ count }).unwrap()
      onNotify(result.message ?? `${result.claimed} leads assigned to you.`)
      onClose()
    } catch (err) {
      setSubmitError(getApiErrorMessage(err, 'Could not take leads.'))
    }
  }

  return (
    <PayrollDialogRoot open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <PayrollDialogPortal>
        <PayrollDialogOverlay />
        <PayrollDialogContent size="sm">
          <PayrollDialogHeader
            title="Take leads for me"
            description="Pick how many unassigned leads of your department you want. The oldest open leads are assigned to you first."
          />
          <PayrollDialogBody className="space-y-4">
            {isLoading ? (
              <Skeleton className="h-20 w-full rounded-xl" />
            ) : isError ? (
              <p className={APP_BANNER_ERROR}>{getApiErrorMessage(error, 'Could not load unassigned leads.')}</p>
            ) : available === 0 ? (
              <p className={APP_BANNER_INFO}>There are no unassigned leads in your department right now.</p>
            ) : (
              <>
                <p className="text-sm text-hrms-text-secondary">
                  <strong className="text-hrms-navy">{available.toLocaleString('en-IN')}</strong> unassigned lead
                  {available === 1 ? ' is' : 's are'} available.
                </p>
                <label className="block space-y-1.5">
                  <span className="text-sm font-medium text-hrms-navy">Number of leads</span>
                  <input
                    type="number"
                    min={1}
                    max={limit}
                    step={1}
                    value={countText}
                    onChange={(e) => setCountText(e.target.value)}
                    className={cn(LEADS_FILTER_INPUT, 'pl-3')}
                    aria-invalid={!valid}
                  />
                </label>
                <div className="flex flex-wrap gap-2">
                  {QUICK_COUNTS.filter((value) => value < limit).map((value) => (
                    <Button
                      key={value}
                      type="button"
                      variant="outline"
                      size="sm"
                      className={LEADS_SECONDARY_BUTTON}
                      onClick={() => setCountText(String(value))}
                    >
                      {value}
                    </Button>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className={LEADS_SECONDARY_BUTTON}
                    onClick={() => setCountText(String(limit))}
                  >
                    All {limit}
                  </Button>
                </div>
                {!valid && countText !== '' ? (
                  <p className="text-xs text-hrms-danger">Enter a whole number between 1 and {limit}.</p>
                ) : null}
              </>
            )}
            {submitError ? <p className={APP_BANNER_ERROR}>{submitError}</p> : null}
          </PayrollDialogBody>
          <PayrollDialogFooter className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              className={LEADS_SECONDARY_BUTTON}
              onClick={onClose}
              disabled={claimState.isLoading}
            >
              Cancel
            </Button>
            <Button type="button" onClick={handleClaim} disabled={!valid || claimState.isLoading}>
              {claimState.isLoading ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : (
                <Hand className="size-4" aria-hidden />
              )}
              Take {valid ? count : ''} lead{count === 1 ? '' : 's'}
            </Button>
          </PayrollDialogFooter>
          <PayrollDialogCloseButton />
        </PayrollDialogContent>
      </PayrollDialogPortal>
    </PayrollDialogRoot>
  )
}
