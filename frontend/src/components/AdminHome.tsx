import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { arrayMove } from '@dnd-kit/sortable'
import { ChevronDown, ChevronUp, Images, Mail, Settings2 } from 'lucide-react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { ModeToggle } from '@/components/ModeToggle'
import { CategoryFormDialog } from '@/components/CategoryFormDialog'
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
import { useAuth } from '../contexts/AuthContext'
import { apiFetch } from '@/api'
import type { Category, ContactSubmission, Photo, ReorderItem } from '../types'

const categoriesKey = ['categories', 'all']

function AdminHome() {
  const { logout } = useAuth()
  const queryClient = useQueryClient()

  // Typed at the fetch boundary, so `data` is Category[] and the .map()
  // callback is inferred rather than annotated.
  const { isPending, isError, data, error } = useQuery<Category[]>({
    queryKey: categoriesKey,
    queryFn: () => apiFetch('/api/categories/all'),
  })

  // Only used for the per-category photo count. Counting client-side avoids
  // adding a PhotoCount field to CategoryDto; at this scale one extra request
  // is cheaper than the churn of changing a positional record again.
  const photosQuery = useQuery<Photo[]>({
    queryKey: ['photos', 'all'],
    queryFn: () => apiFetch('/api/photos'),
  })

  const messages = useQuery<ContactSubmission[]>({
    queryKey: ['contact-submissions'],
    queryFn: () => apiFetch('/api/contactsubmissions'),
  })

  const [pendingDelete, setPendingDelete] = useState<Category | null>(null)

  // `editing` is null for add mode and a Category for edit mode, so it can't
  // also mean "closed" -- hence a separate `formOpen`. `formNonce` is bumped
  // on every open and used as the dialog's key, which forces a remount so its
  // useState initialisers re-read `category`; without it, reopening the same
  // row twice would show whatever was typed the first time.
  const [editing, setEditing] = useState<Category | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [formNonce, setFormNonce] = useState(0)

  function openForm(category: Category | null) {
    setEditing(category)
    setFormNonce((n) => n + 1)
    setFormOpen(true)
  }

  const deleteCategory = useMutation({
    mutationFn: (id: number) =>
      apiFetch(`/api/categories/${id}`, { method: 'DELETE' }),
    onSuccess: (_data, id) => {
      const deleted = data?.find((category) => category.id === id)
      // Prefix match: invalidates ['categories', 'all'] and ['categories'],
      // so both the admin table and the public list refetch. Photos go too,
      // since deleting a category cascades to its photo rows.
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      queryClient.invalidateQueries({ queryKey: ['photos'] })
      setPendingDelete(null)
      toast.success(deleted ? `Deleted "${deleted.title}"` : 'Category deleted')
    },
    onError: (err) => {
      toast.error(`Delete failed: ${err.message}`)
    },
  })

  const reorder = useMutation({
    mutationFn: (items: ReorderItem[]) =>
      apiFetch('/api/categories/reorder', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(items),
      }),
    onError: (err) => {
      toast.error(`Reorder failed: ${err.message}`)
      queryClient.invalidateQueries({ queryKey: ['categories'] })
    },
  })

  /**
   * Moves one row up or down. Arrows rather than drag-and-drop: this is a
   * short list in a table, where a click into a row is ambiguous with the
   * start of a drag. The photo grid uses dnd-kit, where dragging actually
   * earns its complexity.
   */
  function move(index: number, delta: number) {
    if (!data) return
    const target = index + delta
    if (target < 0 || target >= data.length) return

    // Renumber from 0 so SortOrder always matches row position, rather than
    // inheriting gaps left by earlier deletes.
    const next = arrayMove(data, index, target).map((category, i) => ({
      ...category,
      sortOrder: i,
    }))

    queryClient.setQueryData<Category[]>(categoriesKey, next)
    reorder.mutate(next.map(({ id, sortOrder }) => ({ id, sortOrder })))
  }

  if (isPending) {
    return <span>Loading...</span>
  }

  if (isError) {
    return <span>Error: {error.message}</span>
  }

  function photoCount(categoryId: number) {
    if (!photosQuery.data) return null
    return photosQuery.data.filter((photo) => photo.categoryId === categoryId)
      .length
  }

  return (
    <div className="flex flex-col gap-4">
      <span className="ml-auto">
        <ModeToggle />
      </span>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Categories</h1>
        <div className="flex flex-wrap gap-2">
          <Button render={<Link to="/admin/site-details" />} nativeButton={false} variant="outline">
            <Settings2 />
            Site details
          </Button>
          <Button render={<Link to="/admin/messages" />} variant="outline">
            <Mail />
            Messages
            {messages.data && messages.data.length > 0 && ` (${messages.data.length})`}
          </Button>
          <Button onClick={() => openForm(null)}>Add category</Button>
        </div>
      </div>

      <CategoryFormDialog
        key={formNonce}
        category={editing}
        nextSortOrder={Math.max(-1, ...data.map((category) => category.sortOrder)) + 1}
        open={formOpen}
        onOpenChange={setFormOpen}
      />

      <AlertDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          // Don't let a backdrop click or Esc close it mid-delete.
          if (!open && !deleteCategory.isPending) setPendingDelete(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete &ldquo;{pendingDelete?.title}&rdquo;?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes the category and every photo in it,
              including the image files in storage. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteCategory.isPending}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={deleteCategory.isPending}
              onClick={() => {
                if (pendingDelete) deleteCategory.mutate(pendingDelete.id)
              }}
            >
              {deleteCategory.isPending ? 'Deleting...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Title</TableHead>
            <TableHead>Slug</TableHead>
            <TableHead>Photos</TableHead>
            <TableHead>Visibility</TableHead>
            <TableHead>Order</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((category, index) => {
            const count = photoCount(category.id)

            return (
              <TableRow key={category.id}>
                <TableCell>{category.title}</TableCell>
                <TableCell>{category.slug}</TableCell>
                <TableCell>
                  {/* The count doubles as the link, so the row shows at a
                      glance which categories are still empty -- a published
                      category with no photos has no hero image to fall back
                      on. */}
                  <Button
                    render={<Link to={`/admin/categories/${category.id}/photos`} />}
                    variant="link"
                    size="sm"
                    className={count === 0 ? 'text-muted-foreground' : undefined}
                  >
                    <Images />
                    {count === null
                      ? 'Photos'
                      : count === 0
                        ? 'No photos'
                        : `${count} ${count === 1 ? 'photo' : 'photos'}`}
                  </Button>
                </TableCell>
                <TableCell>
                  {category.isVisible ? 'Visible' : 'Hidden'}
                  {category.isVisible && count === 0 && (
                    <span className="ml-1 text-destructive" title="Published with no photos">
                      !
                    </span>
                  )}
                </TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    <Button
                      variant="outline"
                      size="icon-sm"
                      aria-label={`Move ${category.title} up`}
                      disabled={index === 0 || reorder.isPending}
                      onClick={() => move(index, -1)}
                    >
                      <ChevronUp />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon-sm"
                      aria-label={`Move ${category.title} down`}
                      disabled={index === data.length - 1 || reorder.isPending}
                      onClick={() => move(index, 1)}
                    >
                      <ChevronDown />
                    </Button>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openForm(category)}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => setPendingDelete(category)}
                    >
                      Delete
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>

      <span className="mr-auto">
        <Button variant="outline" onClick={logout}>
          Logout
        </Button>
      </span>
    </div>
  )
}

export default AdminHome
