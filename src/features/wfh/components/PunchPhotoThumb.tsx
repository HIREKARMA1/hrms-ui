import { cn } from '@/lib/utils'

/** Small round link to the photo taken with a web check-in / check-out. */
export function PunchPhotoThumb({
  url,
  label,
  className,
}: {
  url?: string | null
  label: string
  className?: string
}) {
  if (!url) return null
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      title={`${label} photo`}
      className={cn('inline-flex shrink-0', className)}
      onClick={(event) => event.stopPropagation()}
    >
      <img src={url} alt={`${label} photo`} className="h-5 w-5 rounded-full object-cover" />
    </a>
  )
}
