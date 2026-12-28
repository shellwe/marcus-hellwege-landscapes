import { useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import Cropper, { type Area } from 'react-easy-crop'
import 'react-easy-crop/react-easy-crop.css'
import { toast } from 'sonner'
import { AlertTriangle, Upload } from 'lucide-react'
import marcusUrl from '@/assets/marcus.webp'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { apiFetch } from '@/api'
import { readDimensions } from '@/readDimensions'
import { settingsKey } from '@/useSiteSettings'
import type { SiteSettings } from '@/types'

/** Twice the width the public page draws it at, for sharp screens. */
const GOOD_WIDTH = 900

/**
 * Changes Marcus's photo. Saves straight away, unlike the form around it, so
 * every button here needs type="button" to avoid submitting that form.
 */
export function PortraitEditor({ portraitUrl }: { portraitUrl: string | null }) {
  const queryClient = useQueryClient()
  const inputRef = useRef<HTMLInputElement>(null)
  const [picked, setPicked] = useState<{ file: File; url: string } | null>(null)

  function setPortrait(url: string | null) {
    queryClient.setQueryData<SiteSettings>(
      settingsKey,
      (current) => current && { ...current, portraitUrl: url },
    )
  }

  const reset = useMutation({
    mutationFn: () => apiFetch('/api/settings/portrait', { method: 'DELETE' }),
    onSuccess: () => {
      setPortrait(null)
      toast.success('Back to the original photo')
    },
    onError: (err) => toast.error(`Couldn't change the photo: ${err.message}`),
  })

  async function handlePick(file: File | undefined) {
    // Cleared so that picking the same file again still counts as a change.
    if (inputRef.current) inputRef.current.value = ''
    if (!file) return
    if ((await readDimensions(file)).width === null) {
      toast.error("That photo can't be opened here. Try a JPG or PNG.")
      return
    }
    setPicked({ file, url: URL.createObjectURL(file) })
  }

  function closeCropper() {
    if (picked) URL.revokeObjectURL(picked.url)
    setPicked(null)
  }

  return (
    <div className="grid gap-2">
      <p className="text-sm font-medium">Photo of Marcus</p>
      <div className="flex flex-wrap items-center gap-4">
        <img
          src={portraitUrl ?? marcusUrl}
          alt="The current photo of Marcus"
          className="aspect-4/5 w-32 rounded-md border object-cover"
        />
        <div className="flex flex-col items-start gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="hidden"
            aria-label="Choose a photo of Marcus"
            onChange={(e) => handlePick(e.target.files?.[0])}
          />
          <Button type="button" variant="outline" onClick={() => inputRef.current?.click()}>
            <Upload />
            Change photo
          </Button>
          {portraitUrl && (
            <Button
              type="button"
              variant="ghost"
              disabled={reset.isPending}
              onClick={() => reset.mutate()}
            >
              Use the original photo
            </Button>
          )}
        </div>
      </div>
      <p className="text-sm text-muted-foreground">
        Appears next to the text above. A new photo goes live as soon as you
        save it; you don&rsquo;t need &ldquo;Save changes&rdquo; as well.
      </p>

      {picked && (
        <CropDialog
          file={picked.file}
          url={picked.url}
          onClose={closeCropper}
          onSaved={(url) => {
            setPortrait(url)
            closeCropper()
            toast.success('Photo saved')
          }}
        />
      )}
    </div>
  )
}

function CropDialog({
  file,
  url,
  onClose,
  onSaved,
}: {
  file: File
  url: string
  onClose: () => void
  onSaved: (portraitUrl: string) => void
}) {
  const [position, setPosition] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  // Percentages go to the server, so it doesn't matter if the browser and the
  // server disagree about the photo's pixel size. Pixels are for the warning.
  const [crop, setCrop] = useState<{ percent: Area; pixels: Area } | null>(null)

  const save = useMutation({
    mutationFn: (area: Area): Promise<{ portraitUrl: string }> => {
      const body = new FormData()
      body.append('file', file)
      body.append('x', String(area.x))
      body.append('y', String(area.y))
      body.append('width', String(area.width))
      body.append('height', String(area.height))
      return apiFetch('/api/settings/portrait', { method: 'POST', body })
    },
    onSuccess: (result) => onSaved(result.portraitUrl),
    onError: (err) => toast.error(`Upload failed: ${err.message}`),
  })

  return (
    <Dialog open onOpenChange={(open) => !open && !save.isPending && onClose()}>
      {/* No opening animation: it scales the dialog, and the crop box would
          measure itself while it is still too small. */}
      <DialogContent className="data-open:animate-none! sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Position the photo</DialogTitle>
          <DialogDescription>
            Drag to center Marcus, and zoom in if he looks small.
          </DialogDescription>
        </DialogHeader>

        <div className="relative h-[50svh] overflow-hidden rounded-md bg-black">
          <Cropper
            image={url}
            aspect={4 / 5}
            crop={position}
            zoom={zoom}
            onCropChange={setPosition}
            onZoomChange={setZoom}
            onCropComplete={(percent, pixels) => setCrop({ percent, pixels })}
            disableAutomaticStylesInjection
          />
        </div>

        <label className="flex items-center gap-3">
          Zoom
          <input
            type="range"
            min={1}
            max={3}
            step={0.05}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className="flex-1 accent-primary"
          />
        </label>

        {crop && crop.pixels.width < GOOD_WIDTH && (
          <p className="flex gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 p-3">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" />
            This area is only {crop.pixels.width} pixels wide, so it may look
            soft. Zoom out or use a larger photo if you can.
          </p>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" disabled={save.isPending} onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={!crop || save.isPending}
            onClick={() => crop && save.mutate(crop.percent)}
          >
            {save.isPending ? 'Saving...' : 'Save photo'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
