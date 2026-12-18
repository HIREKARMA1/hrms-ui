/** Shared Tailwind tokens for Attendance Reports (policy) page. */
export const policyCardClass =
  'rounded-[14px] border border-[#E2E6EF] bg-white shadow-[0_1px_2px_rgba(23,33,58,0.04),0_4px_14px_rgba(23,33,58,0.04)]'

export const policyLabelClass = 'mb-1.5 block text-[12.5px] font-semibold text-[#667085]'

const policyFocusVisible =
  'focus-visible:border-teal focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal focus-visible:ring-[3px] focus-visible:ring-[rgba(15,118,110,0.18)]'

export const policyControlClass = `h-[42px] w-full rounded-[10px] border border-[#E2E6EF] bg-white text-[#17213A] transition-colors hover:bg-[#F3F4F8] ${policyFocusVisible}`

export const policyPrimaryButtonClass = `h-[42px] w-full gap-2 rounded-[10px] bg-teal text-sm font-semibold text-white hover:bg-teal-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-light disabled:pointer-events-none disabled:opacity-70`

export const policySecondaryButtonClass = `h-[42px] w-full gap-2 rounded-[10px] bg-teal-soft text-sm font-semibold text-teal hover:bg-brand-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-light disabled:pointer-events-none disabled:opacity-70`

/** Active search / combobox highlight on employee picker */
export const policyControlActiveRingClass =
  'mb-2 border-teal ring-[3px] ring-[rgba(15,118,110,0.18)]'

export const policyFilterGridClass =
  'grid grid-cols-1 items-end gap-x-[18px] gap-y-4 p-[22px] min-[560px]:grid-cols-2 min-[1100px]:grid-cols-4'

export const policyMutedText = 'text-[#98A2B3]'
export const policySecondaryText = 'text-[#667085]'
export const policyPrimaryText = 'text-[#17213A]'