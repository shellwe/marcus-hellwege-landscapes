import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { apiFetch } from '@/api'
import type { CategoryFormDialogProps } from '@/types'


/**
 * "Garden Beds & Plantings" -> "garden-beds-plantings"
 * "Café Seating"           -> "cafe-seating"
 *
 * NFD splits an accented character into its base letter plus a combining mark
 * ("e" + U+0301), so stripping the U+0300-U+036F range leaves the plain letter
 * instead of dropping the whole character. Any remaining run of
 * non-alphanumerics collapses to a single hyphen, and leading/trailing hyphens
 * are trimmed so a partly-typed title such as "Patios &" doesn't leave a
 * dangling "patios-".
 */
function slugify(value: string) {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function CategoryFormDialog({ category, nextSortOrder, open, onOpenChange }: CategoryFormDialogProps) {
  const isEdit = category !== null
  const queryClient = useQueryClient()

  const [title, setTitle] = useState(category?.title ?? '')
  // Always derived from the title -- never stored in state and never editable,
  // so there is exactly one source of truth for what the public URL will be.
  const slug = slugify(title)
  const [paragraphText, setParagraphText] = useState(category?.paragraphText ?? '')
  const [sortOrder, setSortOrder] = useState(category?.sortOrder ?? nextSortOrder)
  const [isVisible, setIsVisible] = useState(category?.isVisible ?? false)

  const save = useMutation({
    mutationFn: () =>
      apiFetch(isEdit ? `/api/categories/${category.id}` : '/api/categories', {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        // UpdateCategoryRequest needs every field; CreateCategoryRequest has no isVisible
        body: JSON.stringify(
          isEdit
            ? { title, slug, paragraphText, sortOrder, isVisible }
            : { title, slug, paragraphText, sortOrder },
        ),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      toast.success(isEdit ? `Saved "${title}"` : `Created "${title}" (hidden)`)
      onOpenChange(false)
    },
    onError: (err) => toast.error(`Save failed: ${err.message}`),
  })

  // Renaming a live category also moves its public URL, so say so out loud.
  const previousSlug = isEdit ? category.slug : null
  const slugChanged = previousSlug !== null && slug !== previousSlug

  // A title of nothing but punctuation ("???") slugifies to an empty string,
  // which would make a category unreachable by URL.
  const slugError =
    title.trim() !== '' && slug === ''
      ? 'The title needs at least one letter or number.'
      : null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit category' : 'New category'}</DialogTitle>
          {!isEdit && (
            <DialogDescription>
              New categories start hidden. Publish it once the photos and text are ready.
            </DialogDescription>
          )}
        </DialogHeader>

        <div className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              aria-invalid={slugError !== null}
            />
            {slugError && <p className="text-sm text-destructive">{slugError}</p>}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="slug">Slug</Label>
            {/* readOnly rather than disabled: still focusable and selectable
                so the owner can copy the URL, but not typeable. */}
            <Input
              id="slug"
              value={slug}
              readOnly
              tabIndex={-1}
              aria-describedby="slug-help"
              className="text-muted-foreground"
            />
            {slugChanged ? (
              <p id="slug-help" className="text-sm text-muted-foreground">
                The public URL changes from /{previousSlug} to /{slug}
              </p>
            ) : (
              <p id="slug-help" className="text-sm text-muted-foreground">
                Generated from the title.
              </p>
            )}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="paragraphText">Paragraph</Label>
            <Textarea
              id="paragraphText"
              value={paragraphText}
              onChange={(e) => setParagraphText(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="sortOrder">Sort order</Label>
            <Input
              id="sortOrder"
              type="number"
              value={sortOrder}
              onChange={(e) => {
                // A cleared or half-typed number input yields '', and
                // Number('') is 0 -- but guard anyway so NaN can never reach
                // JSON.stringify, where it serialises as null and 400s
                // against the int on UpdateCategoryRequest.
                const next = Number(e.target.value)
                setSortOrder(Number.isFinite(next) ? next : 0)
              }}
            />
          </div>

          {isEdit && (
            <div className="flex items-center justify-between">
              <Label htmlFor="isVisible">Visible on the public site</Label>
              <Switch id="isVisible" checked={isVisible} onCheckedChange={setIsVisible} />
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button
            disabled={
              save.isPending || slugError !== null || title.trim() === ''
            }
            onClick={() => save.mutate()}
          >
            {save.isPending ? 'Saving...' : isEdit ? 'Save' : 'Create'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}