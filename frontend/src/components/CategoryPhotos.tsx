import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import { restrictToParentElement } from '@dnd-kit/modifiers'
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable'
import { ArrowLeft, Star } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ModeToggle } from '@/components/ModeToggle'
import { PhotoCard } from '@/components/PhotoCard'
import { PhotoUploader } from '@/components/PhotoUploader'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { apiFetch } from '@/api'
import type { Category, Photo, ReorderItem } from '@/types'

function CategoryPhotos() {
  const { id } = useParams()
  // useParams can't know about the :int route constraint, so this arrives as
  // a string and has to be converted before it goes in a query key or a body.
  const categoryId = Number(id)
  const isValidId = Number.isInteger(categoryId)

  const queryClient = useQueryClient()
  const photosKey = ['photos', 'category', categoryId]

  const [pendingDelete, setPendingDelete] = useState<Photo | null>(null)

  const categoryQuery = useQuery<Category>({
    queryKey: ['categories', categoryId],
    queryFn: () => apiFetch(`/api/categories/${categoryId}`),
    enabled: isValidId,
  })

  const photosQuery = useQuery<Photo[]>({
    queryKey: photosKey,
    queryFn: () => apiFetch(`/api/photos/category/${categoryId}`),
    enabled: isValidId,
  })

  const savePhoto = useMutation({
    mutationFn: (photo: Photo) =>
      apiFetch(`/api/photos/${photo.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        // UpdatePhotoRequest is a full replace, so all four fields go every
        // time, built from the card's own state rather than from the cache.
        body: JSON.stringify({
          altText: photo.altText,
          caption: photo.caption,
          sortOrder: photo.sortOrder,
          isFeatured: photo.isFeatured,
        }),
      }),
    // Saves run one at a time. Each sends the whole photo, so two overlapping
    // ones could land out of order and undo each other.
    scope: { id: 'save-photo' },
    onMutate: (photo) => {
      // Patched before the request, so a second edit made while this one is in
      // flight builds on it instead of on stale values.
      //
      // Patch the one row rather than invalidating. A refetch here would
      // re-render every card, and if the owner had already tabbed into the
      // next one it would reset the field under them.
      queryClient.setQueryData<Photo[]>(photosKey, (current) =>
        current?.map((p) => (p.id === photo.id ? photo : p)),
      )
    },
    onError: (err, photo) => {
      toast.error(`Could not save ${photo.storageBaseName}: ${err.message}`)
      queryClient.invalidateQueries({ queryKey: photosKey })
    },
  })

  const deletePhoto = useMutation({
    mutationFn: (photo: Photo) =>
      apiFetch(`/api/photos/${photo.id}`, { method: 'DELETE' }),
    onSuccess: (_data, photo) => {
      queryClient.invalidateQueries({ queryKey: ['photos'] })
      setPendingDelete(null)
      toast.success(`Deleted ${photo.storageBaseName}`)
    },
    onError: (err) => toast.error(`Delete failed: ${err.message}`),
  })

  const reorder = useMutation({
    mutationFn: (items: ReorderItem[]) =>
      apiFetch('/api/photos/reorder', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(items),
      }),
    onError: (err) => {
      toast.error(`Reorder failed: ${err.message}`)
      // The optimistic order is now a lie; go and get the real one.
      queryClient.invalidateQueries({ queryKey: photosKey })
    },
  })

  const sensors = useSensors(
    // A small distance threshold so a click on the handle isn't read as a
    // drag, and the keyboard sensor so reordering works without a mouse.
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return

    const current = photosQuery.data
    if (!current) return

    const from = current.findIndex((p) => p.id === active.id)
    const to = current.findIndex((p) => p.id === over.id)
    if (from === -1 || to === -1) return

    // Renumber from 0 so SortOrder always matches grid position exactly,
    // rather than inheriting whatever gaps previous deletes left behind.
    const next = arrayMove(current, from, to).map((photo, index) => ({
      ...photo,
      sortOrder: index,
    }))

    // Write the new order to the cache first: waiting for the round trip
    // before moving the card makes the drag feel broken.
    queryClient.setQueryData<Photo[]>(photosKey, next)
    reorder.mutate(
      next.map(({ id: photoId, sortOrder }) => ({ id: photoId, sortOrder })),
    )
  }

  if (!isValidId) {
    return <span>Not a valid category id.</span>
  }

  if (photosQuery.isPending || categoryQuery.isPending) {
    return <span>Loading...</span>
  }

  if (photosQuery.isError) {
    return <span>Error: {photosQuery.error.message}</span>
  }

  const photos = photosQuery.data
  // The public hero is derived, not stored: the first featured photo in sort
  // order. Worth marking so the owner can see which image the category page
  // will actually lead with.
  const hasHero = photos.some((photo) => photo.isFeatured)
  const missingAltText = photos.filter(
    (photo) => photo.altText.trim() === '',
  ).length

  return (
    <div className="flex flex-col gap-4">
      <span className="ml-auto">
        <ModeToggle />
      </span>

      <div>
        <Button render={<Link to="/admin" />} variant="outline" size="sm">
          <ArrowLeft />
          All categories
        </Button>
        <h1 className="text-2xl font-semibold">
          {categoryQuery.data?.title ?? 'Photos'}
        </h1>
        <p className="text-sm text-muted-foreground">
          {photos.length} {photos.length === 1 ? 'photo' : 'photos'}
          {missingAltText > 0 && ` · ${missingAltText} missing alt text`}
          {reorder.isPending && ' · saving order...'}
        </p>
      </div>

      <PhotoUploader
        categoryId={categoryId}
        // Past the highest, not the count: deletes leave gaps, so the count can
        // land on a number that is already taken.
        nextSortOrder={Math.max(-1, ...photos.map((photo) => photo.sortOrder)) + 1}
      />

      {photos.length === 0 ? (
        <p className="rounded-lg border p-8 text-center text-muted-foreground">
          No photos in this category yet. Pick some files above to get started.
        </p>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          modifiers={[restrictToParentElement]}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={photos.map((photo) => photo.id)}
            strategy={rectSortingStrategy}
          >
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {photos.map((photo) => (
                <PhotoCard
                  key={photo.id}
                  photo={photo}
                  onSave={savePhoto.mutateAsync}
                  onRequestDelete={setPendingDelete}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      )}

      {hasHero && (
        <p className="flex items-center gap-1 text-sm text-muted-foreground">
          <Star className="size-3 fill-primary text-primary" />
          The first featured photo is used as this category&rsquo;s hero image
          on the public site.
        </p>
      )}

      <AlertDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open && !deletePhoto.isPending) setPendingDelete(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this photo?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the image files from storage as well as the database
              row. It cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>

          {pendingDelete && (
            // A filename means nothing to the owner; show what is going.
            <img
              src={pendingDelete.thumbnailUrl}
              alt={pendingDelete.altText || 'Photo queued for deletion'}
              className="max-h-48 w-full rounded-md object-contain"
            />
          )}

          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletePhoto.isPending}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={deletePhoto.isPending}
              onClick={() => {
                if (pendingDelete) deletePhoto.mutate(pendingDelete)
              }}
            >
              {deletePhoto.isPending ? 'Deleting...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

export default CategoryPhotos
