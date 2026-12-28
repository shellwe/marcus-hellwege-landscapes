import { useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { AlertTriangle, Upload, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { apiFetch } from '@/api'
import { readDimensions } from '@/readDimensions'

/** The full-size target in the server's image pipeline. */
const FULL_SIZE_TARGET = 2400
/** The server can enlarge photos below this. Matches EnhanceBelow there. */
const ENHANCE_BELOW = 1000

interface StagedFile {
  file: File
  width: number | null
  height: number | null
}

interface PhotoUploaderProps {
  categoryId: number
  /** Where the next photo's SortOrder starts, so uploads land at the end. */
  nextSortOrder: number
}

function longestEdge({ width, height }: StagedFile) {
  return width === null || height === null ? null : Math.max(width, height)
}

function canEnhance(staged: StagedFile) {
  const edge = longestEdge(staged)
  return edge !== null && edge < ENHANCE_BELOW
}

function listFiles(files: StagedFile[]) {
  return files.map((s) => `${s.file.name} (${s.width}×${s.height})`).join(', ')
}

export function PhotoUploader({ categoryId, nextSortOrder }: PhotoUploaderProps) {
  const queryClient = useQueryClient()
  const inputRef = useRef<HTMLInputElement>(null)
  const [staged, setStaged] = useState<StagedFile[]>([])
  const [enhance, setEnhance] = useState(true)
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)

  const upload = useMutation({
    mutationFn: async (files: StagedFile[]) => {
      // POST /api/photos takes one IFormFile, so a multi-pick is N requests.
      // Sequential rather than parallel: each one resizes a large image and
      // does two R2 uploads, and the server assigns SequenceNumber from
      // MAX+1, which would race if several ran at once.
      const failures: string[] = []

      for (let i = 0; i < files.length; i++) {
        setProgress({ done: i, total: files.length })

        const body = new FormData()
        body.append('categoryId', String(categoryId))
        body.append('altText', '')
        body.append('sortOrder', String(nextSortOrder + i))
        body.append('isFeatured', 'false')
        body.append('enhance', String(enhance))
        body.append('file', files[i].file)

        try {
          // No Content-Type header on purpose: the browser must set it so it
          // can include the multipart boundary.
          await apiFetch('/api/photos', { method: 'POST', body })
        } catch (err) {
          failures.push(
            `${files[i].file.name}: ${err instanceof Error ? err.message : 'failed'}`,
          )
        }
      }

      setProgress({ done: files.length, total: files.length })
      return { uploaded: files.length - failures.length, failures }
    },
    onSuccess: ({ uploaded, failures }) => {
      queryClient.invalidateQueries({ queryKey: ['photos'] })
      setStaged([])
      setProgress(null)
      if (inputRef.current) inputRef.current.value = ''

      if (uploaded > 0) {
        toast.success(`Uploaded ${uploaded} photo${uploaded === 1 ? '' : 's'}`)
      }
      for (const failure of failures) {
        toast.error(failure)
      }
    },
    onError: (err) => {
      setProgress(null)
      toast.error(`Upload failed: ${err.message}`)
    },
  })

  async function handlePick(files: FileList | null) {
    if (!files || files.length === 0) return
    const measured = await Promise.all(
      Array.from(files).map(async (file) => ({ file, ...(await readDimensions(file)) })),
    )
    setStaged(measured)
  }

  const enhanceable = staged.filter(canEnhance)
  // Whatever will be published smaller than intended.
  const tooSmall = staged.filter((s) => {
    const edge = longestEdge(s)
    return edge !== null && edge < FULL_SIZE_TARGET && !(enhance && canEnhance(s))
  })
  const current = progress && staged[progress.done]
  const isEnhancing = enhance && !!current && canEnhance(current)

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-dashed p-4">
      <div className="flex flex-wrap items-center gap-3">
        <Input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          disabled={upload.isPending}
          onChange={(e) => handlePick(e.target.files)}
          className="max-w-sm"
        />

        <Button
          disabled={staged.length === 0 || upload.isPending}
          onClick={() => upload.mutate(staged)}
        >
          <Upload />
          {upload.isPending && progress
            ? `${isEnhancing ? 'Enhancing' : 'Uploading'} ${progress.done + 1} of ${progress.total}...`
            : `Upload ${staged.length || ''} ${staged.length === 1 ? 'photo' : 'photos'}`}
        </Button>

        {staged.length > 0 && !upload.isPending && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setStaged([])
              if (inputRef.current) inputRef.current.value = ''
            }}
          >
            <X />
            Clear
          </Button>
        )}
      </div>

      <p className="text-sm text-muted-foreground">
        Photos upload with no alt text. Add it on each card below &mdash; cards
        with a red outline are still missing it.
      </p>

      {enhanceable.length > 0 && (
        <div className="flex items-start gap-3 rounded-md border p-3 text-sm">
          <Switch
            id="enhance"
            checked={enhance}
            onCheckedChange={setEnhance}
            disabled={upload.isPending}
          />
          <div>
            <Label htmlFor="enhance">Enhance small photos</Label>
            <p className="mt-1 text-muted-foreground">
              Enlarges and sharpens these with AI, which can take a minute or
              more each: {listFiles(enhanceable)}. Check the result afterwards.
              If one looks wrong, delete it and upload it again with this off.
            </p>
          </div>
        </div>
      )}

      {tooSmall.length > 0 && (
        <div className="flex gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" />
          <div>
            <p className="font-medium">
              {tooSmall.length} of {staged.length}{' '}
              {staged.length === 1 ? 'photo' : 'photos'}{' '}
              {tooSmall.length === 1 ? 'is' : 'are'} smaller than{' '}
              {FULL_SIZE_TARGET}px on the longest edge.
            </p>
            <p className="text-muted-foreground">
              These will still upload, but will look softer than the others when
              enlarged: {listFiles(tooSmall)}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
