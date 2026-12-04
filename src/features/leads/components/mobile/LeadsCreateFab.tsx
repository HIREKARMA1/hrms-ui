import { Plus } from 'lucide-react'

type LeadsCreateFabProps = {
  onClick: () => void
}

/** Floating create CTA above the mobile bottom nav. */
export function LeadsCreateFab({ onClick }: LeadsCreateFabProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="fixed bottom-[calc(var(--emp-mobile-nav-height,4.5rem)+0.75rem)] right-4 z-30 inline-flex items-center gap-2 rounded-2xl bg-[#0F766E] px-4 py-3 text-[14px] font-semibold text-white shadow-[0_8px_20px_rgba(15,118,110,0.35)] lg:hidden"
    >
      <Plus className="h-5 w-5" strokeWidth={2.2} />
      Create lead
    </button>
  )
}
