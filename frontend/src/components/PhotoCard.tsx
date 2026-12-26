import { useEffect, useState } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Check, GripVertical, Star, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { Photo, PhotoCardProps } from '@/types'

export function PhotoCard({
  photo,
  onSave,
  onRequestDelete,
}: PhotoCardProps) {
  // The text fields are local so typing doesn't re-render the whole grid, and
  // so a refetch landing mid-edit can't yank characters out from under the
  // cursor. They're committed on blur -- see handleBlur.
  const [altText, setAltText] = useState(photo.altText)
  const [caption, setCaption] = useState(photo.caption ?? '')

  // Timestamp of the last successful save, used to flash a short-lived tick.
  // Saves are otherwise silent (a toast per field would be relentless when
  // captioning twenty photos), which leaves "did that save?" unanswerable.
  const [savedAt, setSavedAt] = useState<number | null>(null)

  useEffect(() => {
    if (savedAt === null) return
    const timer = setTimeout(() => setSavedAt(null), 2000)
    return () => clearTimeout(timer)
  }, [savedAt])

  async function commit(next: Photo) {
    try {
      await onSave(next)
      setSavedAt(Date.now())
    } catch {
      // The page-level onError already toasts and refetches; swallowing here
      // only stops an unhandled rejection, and deliberately skips the tick.
    }
  }

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: photo.id })

  const nextCaption = caption.trim() === '' ? null : caption

  function handleBlur() {
    // Nothing to send if neither field actually changed. Without this, simply
    // tabbing through the grid would fire a PUT per card.
    if (altText === photo.altText && nextCaption === photo.caption) return

    commit({ ...photo, altText, caption: nextCaption })
  }

  return (
    <li
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        // Lift the dragged card above its neighbours; without this the ones it
        // passes over paint on top of it.
        zIndex: isDragging ? 10 : undefined,
      }}
      className={`flex flex-col gap-2 rounded-lg border bg-card p-2 ${
        isDragging ? 'opacity-80 shadow-lg' : ''
      }`}
    >
      <div className="flex items-center justify-between">
        {/* Only the handle is draggable. If the whole card were, clicking into
            a text field would start a drag instead of placing the cursor. */}
        <Button
          variant="outline"
          size="icon-sm"
          className="cursor-grab active:cursor-grabbing"
          aria-label={`Reorder ${photo.storageBaseName}`}
          {...attributes}
          {...listeners}
        >
          <GripVertical />
        </Button>

        {/* aria-live so the confirmation is announced, not just drawn. */}
        <span
          role="status"
          aria-live="polite"
          className={`flex items-center gap-1 text-xs text-muted-foreground transition-opacity ${
            savedAt === null ? 'opacity-0' : 'opacity-100'
          }`}
        >
          {savedAt !== null && (
            <>
              <Check className="size-3" />
              Saved
            </>
          )}
        </span>

        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon-sm"
            aria-pressed={photo.isFeatured}
            aria-label={
              photo.isFeatured ? 'Remove from featured' : 'Mark as featured'
            }
            // Not disabled while saving: clicking here blurs the text field,
            // which starts a save, and disabling would swallow this click.
            onClick={() =>
              commit({
                ...photo,
                altText,
                caption: nextCaption,
                isFeatured: !photo.isFeatured,
              })
            }
          >
            <Star
              className={
                photo.isFeatured ? 'fill-primary text-primary' : 'text-muted-foreground'
              }
            />
          </Button>

          <Button
            variant="outline"
            size="icon-sm"
            aria-label={`Delete ${photo.storageBaseName}`}
            onClick={() => onRequestDelete(photo)}
          >
            <Trash2 className="text-destructive" />
          </Button>
        </div>
      </div>

      <img
        src={photo.thumbnailUrl}
        alt={photo.altText || 'Uploaded photo with no alt text yet'}
        loading="lazy"
        className="aspect-square w-full rounded-md object-cover"
      />

      <div className="grid gap-1">
        <Label htmlFor={`alt-${photo.id}`} className="text-xs">
          Alt text
        </Label>
        <Input
          id={`alt-${photo.id}`}
          value={altText}
          placeholder="Describe the image"
          // Empty alt text is an accessibility defect, so flag it in the UI.
          // An empty caption is a normal state and gets no treatment.
          aria-invalid={altText.trim() === ''}
          onChange={(e) => setAltText(e.target.value)}
          onBlur={handleBlur}
        />
      </div>

      <div className="grid gap-1">
        <Label htmlFor={`caption-${photo.id}`} className="text-xs">
          Caption <span className="text-muted-foreground">(optional)</span>
        </Label>
        <Input
          id={`caption-${photo.id}`}
          value={caption}
          placeholder="Shown with the enlarged image"
          onChange={(e) => setCaption(e.target.value)}
          onBlur={handleBlur}
        />
      </div>
    </li>
  )
}
