import { useState } from 'react'
import type { FormEvent } from 'react'
import { useLocation } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { CheckCircle2, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { HeroButton } from '@/components/public/HeroButton'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Turnstile } from '@/components/public/Turnstile'
import { apiFetch } from '@/api'
import { useSiteSettings } from '@/useSiteSettings'

const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined

const errorClass = 'text-sm font-medium text-[oklch(0.84_0.1_30)]'

/** What's wrong with a field, or null. Reads the rules set on the input itself. */
function fieldError(field: HTMLInputElement | HTMLTextAreaElement, label: string) {
  if (field.value.trim() === '') return `Please enter ${label}.`
  if (field.validity.typeMismatch) return 'Please check this email address.'
  if (field.validity.patternMismatch) return 'Please include the area code.'
  return null
}

const labels = {
  name: 'your name',
  email: 'your email address',
  phone: 'your phone number',
  message: 'a message',
}
type Field = keyof typeof labels

export function ContactForm() {
  const location = useLocation()
  const { settings } = useSiteSettings()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [message, setMessage] = useState('')
  const [token, setToken] = useState<string | null>(null)
  const [resetSignal, setResetSignal] = useState(0)
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({})
  const [captchaMissing, setCaptchaMissing] = useState(false)

  const submit = useMutation({
    mutationFn: () =>
      apiFetch('/api/contactsubmissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          phone,
          message,
          // Which page the enquiry came from, so the owner knows what the
          // visitor was looking at when they got in touch.
          sourcePage: location.pathname,
          turnstileToken: token,
        }),
      }),
    onSuccess: () => {
      setName('')
      setEmail('')
      setPhone('')
      setMessage('')
      // Turnstile tokens are single-use: without a reset, a second enquiry in
      // the same visit would be rejected by Cloudflare.
      setToken(null)
      setResetSignal((n) => n + 1)
    },
    onError: () => {
      setToken(null)
      setResetSignal((n) => n + 1)
    },
  })

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    // The button stays enabled so that pressing it explains what's missing.
    if (submit.isPending) return

    const found: typeof errors = {}
    let first: HTMLElement | null = null
    for (const field of Object.keys(labels) as Field[]) {
      const element = document.getElementById(`contact-${field}`) as HTMLInputElement
      const error = fieldError(element, labels[field])
      if (error) {
        found[field] = error
        first ??= element
      }
    }
    setErrors(found)
    setCaptchaMissing(first === null && token === null)

    if (first) first.focus()
    else if (token !== null) submit.mutate()
  }

  function clearError(field: Field) {
    if (errors[field]) setErrors({ ...errors, [field]: undefined })
  }

  function errorProps(field: Field) {
    return {
      'aria-invalid': errors[field] ? true : undefined,
      'aria-describedby': errors[field] ? `contact-${field}-error` : undefined,
    }
  }

  function errorMessage(field: Field) {
    return (
      errors[field] && (
        <p id={`contact-${field}-error`} className={errorClass}>
          {errors[field]}
        </p>
      )
    )
  }

  if (submit.isSuccess) {
    return (
      <div className="flex items-start gap-3 self-start rounded-lg bg-card p-6 text-foreground">
        <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-primary" />
        <div>
          <p className="font-medium">Thanks &mdash; your message is on its way.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            We&rsquo;ll get back to you shortly.
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => submit.reset()}
          >
            Send another message
          </Button>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      <div className="grid gap-2">
        <Label htmlFor="contact-name">Name</Label>
        <Input
          id="contact-name"
          name="name"
          autoComplete="name"
          required
          className="h-12.5 border-transparent bg-card px-3.5 text-foreground focus-visible:ring-deep-foreground/70 md:text-base"
          maxLength={200}
          value={name}
          disabled={submit.isPending}
          {...errorProps('name')}
          onChange={(e) => {
            setName(e.target.value)
            clearError('name')
          }}
        />
        {errorMessage('name')}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="contact-email">Email</Label>
          <Input
            id="contact-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            className="h-12.5 border-transparent bg-card px-3.5 text-foreground focus-visible:ring-deep-foreground/70 md:text-base"
            maxLength={200}
            value={email}
            disabled={submit.isPending}
            {...errorProps('email')}
            onChange={(e) => {
              setEmail(e.target.value)
              clearError('email')
            }}
          />
          {errorMessage('email')}
        </div>

        <div className="grid gap-2">
          <Label htmlFor="contact-phone">Phone</Label>
          <Input
            id="contact-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            required
            className="h-12.5 border-transparent bg-card px-3.5 text-foreground focus-visible:ring-deep-foreground/70 md:text-base"
            maxLength={50}
            // Any format, as long as it has an area code. The server checks too.
            pattern="(\D*\d){10,}\D*"
            title="Include the area code, for example (402) 555-0123"
            value={phone}
            disabled={submit.isPending}
            {...errorProps('phone')}
            onChange={(e) => {
              setPhone(e.target.value)
              clearError('phone')
            }}
          />
          {errorMessage('phone')}
        </div>
      </div>

      <div className="grid gap-2">
        <Label htmlFor="contact-message">How can we help?</Label>
        <Textarea
          id="contact-message"
          name="message"
          required
          maxLength={5000}
          className="min-h-35 border-transparent bg-card px-3.5 py-3 text-foreground focus-visible:ring-deep-foreground/70 md:text-base"
          rows={5}
          placeholder="Tell us a bit about your property and what you have in mind."
          value={message}
          disabled={submit.isPending}
          {...errorProps('message')}
          onChange={(e) => {
            setMessage(e.target.value)
            clearError('message')
          }}
        />
        {errorMessage('message')}
      </div>

      {siteKey ? (
        <Turnstile siteKey={siteKey} onToken={setToken} resetSignal={resetSignal} />
      ) : (
        // Visible rather than silent: a missing key would otherwise look like
        // a working form that rejects every submission.
        <p className="rounded-lg bg-card p-3 text-sm text-destructive">
          The contact form is not configured (VITE_TURNSTILE_SITE_KEY is missing).
        </p>
      )}

      {captchaMissing && token === null && siteKey && (
        <p role="alert" className={errorClass}>
          Please wait for the &ldquo;verify you are human&rdquo; check above to
          finish, or tick its box, then press send again. If it doesn&rsquo;t
          appear, please call us on {settings.phone}.
        </p>
      )}

      {submit.isError && (
        <p role="alert" className="rounded-lg bg-card p-3 text-sm text-destructive">
          Your message could not be sent. Please try again, or call us on{' '}
          {settings.phone}.
        </p>
      )}

      <div>
        <HeroButton
          type="submit"
          className="max-sm:w-full"
          disabled={submit.isPending}
        >
          {submit.isPending && <Loader2 className="animate-spin" />}
          {submit.isPending ? 'Sending...' : 'Send message'}
        </HeroButton>
      </div>
    </form>
  )
}
