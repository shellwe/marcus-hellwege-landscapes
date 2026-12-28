import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { ArrowLeft } from 'lucide-react'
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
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
import type { ContactSubmission } from '@/types'
import { phoneLink } from '@/useSiteSettings'

const messagesKey = ['contact-submissions']

/** "23 Dec 2026, 14:05" in the viewer's own locale and timezone. */
function formatReceived(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

function Messages() {
  const queryClient = useQueryClient()
  const [viewing, setViewing] = useState<ContactSubmission | null>(null)
  const [pendingDelete, setPendingDelete] = useState<ContactSubmission | null>(null)

  const { isPending, isError, data, error } = useQuery<ContactSubmission[]>({
    queryKey: messagesKey,
    // The API orders newest first.
    queryFn: () => apiFetch('/api/contactsubmissions'),
  })

  const deleteMessage = useMutation({
    mutationFn: (submission: ContactSubmission) =>
      apiFetch(`/api/contactsubmissions/${submission.id}`, { method: 'DELETE' }),
    onSuccess: (_data, submission) => {
      queryClient.invalidateQueries({ queryKey: messagesKey })
      setPendingDelete(null)
      toast.success(`Deleted the message from ${submission.name}`)
    },
    onError: (err) => toast.error(`Delete failed: ${err.message}`),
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

      <div>
        <Button render={<Link to="/admin" />} variant="outline" size="sm">
          <ArrowLeft />
          All categories
        </Button>
        <h1 className="mt-2 text-2xl font-semibold">Messages</h1>
        <p className="text-sm text-muted-foreground">
          {data.length} {data.length === 1 ? 'enquiry' : 'enquiries'} from the
          website contact form
        </p>
      </div>

      {data.length === 0 ? (
        <p className="rounded-lg border p-8 text-center text-muted-foreground">
          No messages yet. Enquiries sent through the contact form will appear
          here.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Received</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Page</TableHead>
              <TableHead>Message</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((submission) => (
              <TableRow key={submission.id}>
                <TableCell>{formatReceived(submission.submittedAt)}</TableCell>
                <TableCell>{submission.name}</TableCell>
                <TableCell>
                  {submission.phone && (
                    <a
                      href={phoneLink(submission.phone)}
                      className="whitespace-nowrap text-primary underline underline-offset-4"
                    >
                      {submission.phone}
                    </a>
                  )}
                </TableCell>
                <TableCell>
                  <a
                    href={`mailto:${submission.email}`}
                    className="text-primary underline underline-offset-4"
                  >
                    {submission.email}
                  </a>
                </TableCell>
                <TableCell>{submission.sourcePage}</TableCell>
                <TableCell className="max-w-xs truncate whitespace-normal">
                  {submission.message.length > 60
                    ? `${submission.message.slice(0, 60)}...`
                    : submission.message}
                </TableCell>
                <TableCell>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setViewing(submission)}
                    >
                      View
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => setPendingDelete(submission)}
                    >
                      Delete
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Dialog
        open={viewing !== null}
        onOpenChange={(open) => {
          if (!open) setViewing(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{viewing?.name}</DialogTitle>
            <DialogDescription>
              {viewing && (
                <>
                  {viewing.email} &middot; sent from {viewing.sourcePage} on{' '}
                  {formatReceived(viewing.submittedAt)}
                </>
              )}
            </DialogDescription>
          </DialogHeader>

          {/* whitespace-pre-wrap so the visitor's line breaks survive. */}
          <p className="max-h-80 overflow-y-auto whitespace-pre-wrap text-sm">
            {viewing?.message}
          </p>

          {viewing && (
            <div className="flex flex-wrap gap-2">
              {viewing.phone && (
                <Button render={<a href={phoneLink(viewing.phone)} />}>
                  Call {viewing.phone}
                </Button>
              )}
              <Button
                variant={viewing.phone ? 'outline' : 'default'}
                render={
                  <a href={`mailto:${viewing.email}?subject=Re: your enquiry`} />
                }
              >
                Reply by email
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open && !deleteMessage.isPending) setPendingDelete(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete the message from {pendingDelete?.name}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the enquiry from this list and cannot be
              undone. The email that was sent about it isn&rsquo;t affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMessage.isPending}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={deleteMessage.isPending}
              onClick={() => {
                if (pendingDelete) deleteMessage.mutate(pendingDelete)
              }}
            >
              {deleteMessage.isPending ? 'Deleting...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

export default Messages
