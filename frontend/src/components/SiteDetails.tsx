import { useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ModeToggle } from '@/components/ModeToggle'
import { PortraitEditor } from '@/components/PortraitEditor'
import { apiFetch } from '@/api'
import { settingsKey } from '@/useSiteSettings'
import type { Photo, SiteSettings } from '@/types'

type TextField = Exclude<keyof SiteSettings, 'heroPhotoId' | 'portraitUrl'>

function SiteDetails() {
  // Deliberately not useSiteSettings: that falls back to built-in values, and
  // saving those would overwrite the real ones.
  const settings = useQuery<SiteSettings>({
    queryKey: settingsKey,
    queryFn: () => apiFetch('/api/settings'),
  })
  const photos = useQuery<Photo[]>({
    queryKey: ['photos', 'all'],
    queryFn: () => apiFetch('/api/photos'),
  })

  return (
    <div className="flex flex-col gap-4">
      <span className="ml-auto">
        <ModeToggle />
      </span>

      <div>
        <Button render={<Link to="/admin" />} nativeButton={false} variant="outline" size="sm">
          <ArrowLeft />
          All categories
        </Button>
        <h1 className="mt-2 text-2xl font-semibold">Site details</h1>
        <p className="text-sm text-muted-foreground">
          The text and contact details visitors see. Anything optional you leave
          blank is left off the site.
        </p>
      </div>

      {settings.data ? (
        <SettingsForm
          initial={settings.data}
          portraitUrl={settings.data.portraitUrl}
          photos={photos.data ?? []}
        />
      ) : settings.isError ? (
        <p>Error: {settings.error.message}</p>
      ) : (
        <p>Loading...</p>
      )}
    </div>
  )
}

function SettingsForm({
  initial,
  portraitUrl,
  photos,
}: {
  initial: SiteSettings
  /** Live, unlike `initial`: the photo is saved separately from this form. */
  portraitUrl: string | null
  photos: Photo[]
}) {
  const queryClient = useQueryClient()
  // Copied once on mount, so a background refetch can't overwrite typing.
  const [form, setForm] = useState(initial)

  const save = useMutation({
    mutationFn: () =>
      apiFetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      }),
    onSuccess: () => {
      // The form's copy of the portrait may be out of date, so keep the current one.
      queryClient.setQueryData<SiteSettings>(settingsKey, (current) => ({
        ...form,
        portraitUrl: current ? current.portraitUrl : form.portraitUrl,
      }))
      toast.success('Site details saved')
    },
    onError: (err) => toast.error(`Save failed: ${err.message}`),
  })

  function field(name: TextField, maxLength: number) {
    return {
      id: name,
      value: form[name],
      maxLength,
      onChange: (e: { target: { value: string } }) =>
        setForm((current) => ({ ...current, [name]: e.target.value })),
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    save.mutate()
  }

  const missingRequired = form.heroHeadline.trim() === '' || form.phone.trim() === ''

  return (
    <form onSubmit={handleSubmit} className="flex max-w-3xl flex-col gap-8">
      <Section title="Top of the home page">
        <Field label="Headline" name="heroHeadline" hint="Short works best: up to about 30 characters fits on two lines.">
          <Input required {...field('heroHeadline', 60)} />
        </Field>
        <Field label="Text under the headline" name="heroText">
          <Textarea rows={2} {...field('heroText', 200)} />
        </Field>

        <fieldset className="grid gap-2">
          <legend className="mb-2 text-sm font-medium">Main photo</legend>
          <div className="grid max-h-96 grid-cols-3 gap-2 overflow-y-auto p-1 sm:grid-cols-5">
            <PhotoOption
              checked={form.heroPhotoId === null}
              onSelect={() => setForm((current) => ({ ...current, heroPhotoId: null }))}
              label="Automatic: use the first starred photo"
            >
              <span className="flex size-full items-center justify-center p-2 text-center text-xs">
                First starred photo
              </span>
            </PhotoOption>
            {photos.map((photo) => (
              <PhotoOption
                key={photo.id}
                checked={form.heroPhotoId === photo.id}
                onSelect={() =>
                  setForm((current) => ({ ...current, heroPhotoId: photo.id }))
                }
                label={photo.altText || photo.storageBaseName}
              >
                <img
                  src={photo.thumbnailUrl}
                  alt=""
                  loading="lazy"
                  className="size-full object-cover"
                />
              </PhotoOption>
            ))}
          </div>
          <p className="text-sm text-muted-foreground">
            Wide photos work best. The text sits over the lower left.
          </p>
        </fieldset>
      </Section>

      <Section title="About">
        <Field label="About Marcus" name="aboutText" hint="Shown on the home page. Leave blank to hide the section.">
          <Textarea rows={6} {...field('aboutText', 3000)} />
        </Field>
        <PortraitEditor portraitUrl={portraitUrl} />
      </Section>

      <Section title="Contact details">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Phone" name="phone">
            <Input type="tel" required {...field('phone', 40)} />
          </Field>
          <Field label="Email (optional)" name="email">
            <Input type="email" {...field('email', 200)} />
          </Field>
        </div>
        <Field label="Hours (optional)" name="hours">
          <Input {...field('hours', 100)} />
        </Field>
        <Field label="Street (optional)" name="street">
          <Input {...field('street', 200)} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-[2fr_1fr_1fr]">
          <Field label="City (optional)" name="city">
            <Input {...field('city', 100)} />
          </Field>
          <Field label="State (optional)" name="state">
            <Input {...field('state', 50)} />
          </Field>
          <Field label="ZIP (optional)" name="zip">
            <Input {...field('zip', 20)} />
          </Field>
        </div>
      </Section>

      <div className="sticky bottom-0 border-t bg-background py-4">
        <Button type="submit" size="lg" disabled={save.isPending || missingRequired}>
          {save.isPending ? 'Saving...' : 'Save changes'}
        </Button>
        {missingRequired && (
          <span className="ml-3 text-sm text-destructive">
            The headline and phone number are required.
          </span>
        )}
      </div>
    </form>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="border-b pb-2 text-lg font-semibold">{title}</h2>
      {children}
    </section>
  )
}

function Field({
  label,
  name,
  hint,
  children,
}: {
  label: string
  name: TextField
  hint?: string
  children: ReactNode
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={name}>{label}</Label>
      {children}
      {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
    </div>
  )
}

/** A radio button drawn as a picture, so arrow keys and screen readers work. */
function PhotoOption({
  checked,
  onSelect,
  label,
  children,
}: {
  checked: boolean
  onSelect: () => void
  label: string
  children: ReactNode
}) {
  return (
    <label className="block aspect-4/3 cursor-pointer overflow-hidden rounded-md border bg-muted has-checked:ring-3 has-checked:ring-primary has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-primary">
      <input
        type="radio"
        name="heroPhoto"
        className="sr-only"
        checked={checked}
        onChange={onSelect}
        aria-label={label}
      />
      {children}
    </label>
  )
}

export default SiteDetails
