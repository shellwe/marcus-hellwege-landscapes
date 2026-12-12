import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button, buttonVariants } from '@/components/ui/button'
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
import type { Category } from '../types'

function AdminHome() {
  const { logout } = useAuth()
  const queryClient = useQueryClient()

  // Typed at the fetch boundary, so `data` is Category[] and the .map()
  // callback is inferred rather than annotated.
  const { isPending, isError, data, error } = useQuery<Category[]>({
    queryKey: ['categories', 'all'],
    queryFn: () => apiFetch('/api/categories/all'),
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
      // so both the admin table and the public list refetch.
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      setPendingDelete(null)
      toast.success(deleted ? `Deleted "${deleted.title}"` : 'Category deleted')
    },
    onError: (err) => {
      toast.error(`Delete failed: ${err.message}`)
    },
  })

  if (isPending) {
    return <span>Loading...</span>
  }

  if (isError) {
    return <span>Error: {error.message}</span>
  }

  return (
    <div className="flex flex-col gap-4">
      <span className="ml-auto">
        <ModeToggle />
      </span>

      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Categories</h1>
        <Button onClick={() => openForm(null)}>Add category</Button>
      </div>

      <CategoryFormDialog
        key={formNonce}
        category={editing}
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
            <TableHead>Sort Order</TableHead>
            <TableHead>Visibility</TableHead>
            <TableHead>Edit</TableHead>
            <TableHead>Photos</TableHead>
            <TableHead>Delete</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((category) => (
            <TableRow key={category.id}>
              <TableCell>{category.title}</TableCell>
              <TableCell>{category.slug}</TableCell>
              <TableCell>{category.sortOrder}</TableCell>
              <TableCell>{category.isVisible ? 'Visible' : 'Hidden'}</TableCell>
              <TableCell>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openForm(category)}
                >
                  Edit
                </Button>
              </TableCell>
              <TableCell>
                <Link to={`/admin/categories/${category.id}/photos`} className={buttonVariants({ variant: "secondary" })}>
                  Photos
                </Link>
              </TableCell>

              <TableCell>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => setPendingDelete(category)}
                >
                  Delete
                </Button>
              </TableCell>
            </TableRow>
          ))}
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
