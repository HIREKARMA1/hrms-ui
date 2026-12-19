import { cn } from '@/lib/utils'

const PALETTE = [
  'bg-[#D1FAE5] text-[#047857]',
  'bg-[#FFEDD5] text-[#C2410C]',
  'bg-[#FCE7F3] text-[#BE185D]',
  'bg-[#E0E7FF] text-[#4338CA]',
  'bg-[#E0F2FE] text-[#0369A1]',
]

function paletteFor(seed: string) {
  let hash = 0
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) | 0
  return PALETTE[Math.abs(hash) % PALETTE.length]
}

export function WorksheetEmployeeAvatar({
  name,
  seed,
  className,
}: {
  name: string
  seed: string
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold',
        paletteFor(seed),
        className,
      )}
      aria-hidden
    >
      {name.trim().charAt(0).toUpperCase() || '?'}
    </span>
  )
}
