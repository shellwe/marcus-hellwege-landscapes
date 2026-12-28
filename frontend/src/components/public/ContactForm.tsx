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

export function ContactForm() {
  const location = useLocation()
  const { settings } = useSiteSettings()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [message, setMessage] = useState('')
  const [token, setToken] = useState<string | null>(null)
  const [resetSignal, setResetSignal] = useState(0)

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
    submit.mutate()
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
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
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
          onChange={(e) => setName(e.target.value)}
        />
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
            onChange={(e) => setEmail(e.target.value)}
          />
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
            onChange={(e) => setPhone(e.target.value)}
          />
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
          onChange={(e) => setMessage(e.target.value)}
        />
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
          // The captcha must be solved before this enables: the server rejects
          // a submission without a valid token anyway, so letting someone fill
          // the form and fail at the last step would just waste their time.
          disabled={
            submit.isPending ||
            token === null ||
            name.trim() === '' ||
            email.trim() === '' ||
            phone.trim() === '' ||
            message.trim() === ''
          }
        >
          {submit.isPending && <Loader2 className="animate-spin" />}
          {submit.isPending ? 'Sending...' : 'Send message'}
        </HeroButton>
      </div>
    </form>
  )
}
