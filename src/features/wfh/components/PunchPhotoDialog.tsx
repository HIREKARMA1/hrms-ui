/**
 * Camera capture for web check-in / check-out. Uses the front camera when available and falls
 * back to the device photo picker (`capture="user"` opens the camera on phones).
 * Mount only while open so the camera is released when it closes.
 */
import { Camera, Loader2, RotateCcw, Upload } from 'lucide-react'
import { useEffect, useRef, useState, type ChangeEvent } from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

const MAX_PHOTO_WIDTH = 960
const MAX_PHOTO_BYTES = 5 * 1024 * 1024

type CapturedPhoto = { blob: Blob; url: string }

type PunchPhotoDialogProps = {
  title: string
  confirmLabel: string
  busy?: boolean
  error?: string | null
  onCancel: () => void
  onConfirm: (photo: Blob) => void
}

const cameraSupported = () =>
  typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia)

export function PunchPhotoDialog({
  title,
  confirmLabel,
  busy = false,
  error,
  onCancel,
  onConfirm,
}: PunchPhotoDialogProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [supported] = useState(cameraSupported)
  const [cameraReady, setCameraReady] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(
    supported ? null : 'Camera is not available in this browser.',
  )
  const [photo, setPhoto] = useState<CapturedPhoto | null>(null)
  const [localError, setLocalError] = useState<string | null>(null)

  useEffect(() => {
    if (!supported) return
    let stream: MediaStream | null = null
    let cancelled = false
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'user' }, audio: false })
      .then((media) => {
        if (cancelled) {
          media.getTracks().forEach((track) => track.stop())
          return
        }
        stream = media
        if (videoRef.current) {
          videoRef.current.srcObject = media
          void videoRef.current.play().catch(() => undefined)
        }
        setCameraReady(true)
      })
      .catch(() => {
        if (!cancelled) setCameraError('Could not open the camera. Allow camera access or upload a photo.')
      })
    return () => {
      cancelled = true
      stream?.getTracks().forEach((track) => track.stop())
    }
  }, [supported])

  useEffect(() => {
    if (!photo) return
    return () => URL.revokeObjectURL(photo.url)
  }, [photo])

  const acceptPhoto = (blob: Blob) => {
    if (blob.size > MAX_PHOTO_BYTES) {
      setLocalError('The photo is larger than 5 MB.')
      return
    }
    setLocalError(null)
    setPhoto({ blob, url: URL.createObjectURL(blob) })
  }

  const capture = () => {
    const video = videoRef.current
    if (!video || !video.videoWidth) return
    const scale = Math.min(1, MAX_PHOTO_WIDTH / video.videoWidth)
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(video.videoWidth * scale)
    canvas.height = Math.round(video.videoHeight * scale)
    canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height)
    canvas.toBlob((blob) => {
      if (blob) acceptPhoto(blob)
    }, 'image/jpeg', 0.85)
  }

  const onFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setLocalError('Choose an image file.')
      return
    }
    acceptPhoto(file)
  }

  const shownError = localError ?? error ?? null

  return (
    <Dialog open onOpenChange={(next) => (!next && !busy ? onCancel() : undefined)}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>Take a photo to record this punch.</DialogDescription>
        </DialogHeader>

        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-slate-900">
          <video
            ref={videoRef}
            className={photo ? 'hidden' : 'h-full w-full -scale-x-100 object-cover'}
            playsInline
            muted
          />
          {photo ? (
            <img src={photo.url} alt="Punch photo preview" className="h-full w-full object-cover" />
          ) : null}
          {!photo && !cameraReady ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 text-center text-sm text-slate-200">
              {cameraError ? (
                <p>{cameraError}</p>
              ) : (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
                  <p>Opening camera…</p>
                </>
              )}
            </div>
          ) : null}
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          capture="user"
          className="hidden"
          onChange={onFile}
        />

        <div className="flex flex-wrap items-center gap-2">
          {photo ? (
            <Button type="button" variant="outline" disabled={busy} onClick={() => setPhoto(null)}>
              <RotateCcw className="mr-2 h-4 w-4" /> Retake
            </Button>
          ) : (
            <Button type="button" disabled={!cameraReady || busy} onClick={capture}>
              <Camera className="mr-2 h-4 w-4" /> Capture
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            disabled={busy}
            onClick={() => fileRef.current?.click()}
          >
            <Upload className="mr-2 h-4 w-4" /> Use device camera / photo
          </Button>
        </div>

        {shownError ? <p className="text-sm text-rose-700">{shownError}</p> : null}

        <DialogFooter>
          <Button type="button" variant="outline" disabled={busy} onClick={onCancel}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={!photo || busy}
            onClick={() => (photo ? onConfirm(photo.blob) : undefined)}
          >
            {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden /> : null}
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
