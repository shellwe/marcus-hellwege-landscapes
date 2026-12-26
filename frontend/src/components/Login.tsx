import { useState } from 'react'
import type { FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Loader2, Lock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth, type LoginResult } from '@/contexts/AuthContext'
import { siteConfig } from '@/siteConfig'

const errorMessages: Record<Exclude<LoginResult, 'ok'>, string> = {
  'wrong-password': 'That password was not accepted. Check it and try again.',
  'too-many-attempts': 'Too many attempts. Wait five minutes, then try again.',
  unavailable: 'Could not reach the server. Try again in a moment.',
}

function Login() {
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const { login, isAuthenticated, isLoading } = useAuth()
  const navigate = useNavigate()

  // Wait for AuthContext to finish reading the stored token before deciding,
  // or an already-signed-in admin sees the login form flash on every reload.
  if (isLoading) {
    return null
  }

  // Arriving here with a valid session means the bookmark is just stale.
  // `replace` so Back doesn't bounce them straight back to this page.
  if (isAuthenticated) {
    return <Navigate to="/admin" replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setIsSubmitting(true)

    try {
      const result = await login(password)
      if (result === 'ok') {
        navigate('/admin')
        return
      }
      setError(errorMessages[result])
      // Keep what they typed unless the password itself was the problem.
      if (result === 'wrong-password') setPassword('')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center p-6">
      <div className="w-full max-w-sm rounded-xl border bg-card p-8 shadow-sm">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <span className="rounded-full bg-primary/10 p-3 text-primary">
            <Lock className="size-5" />
          </span>
          <h1 className="text-lg font-semibold">{siteConfig.businessName}</h1>
          <p className="text-sm text-muted-foreground">
            Sign in to manage categories and photos.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="grid gap-2">
            {/* No username field: there is only ever one admin. */}
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              name="password"
              type="password"
              // Tells a password manager this is a sign-in, not a new password.
              autoComplete="current-password"
              autoFocus
              required
              value={password}
              disabled={isSubmitting}
              aria-invalid={error !== null}
              aria-describedby={error ? 'login-error' : undefined}
              onChange={(e) => {
                setPassword(e.target.value)
                // Clear the error as soon as they start fixing it, rather
                // than leaving a stale complaint under a changed field.
                if (error) setError(null)
              }}
            />
          </div>

          {/* role="alert" so screen readers announce it instead of the viewer
              having to go looking for why nothing happened. */}
          {error && (
            <p id="login-error" role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}

          <Button type="submit" disabled={isSubmitting || password === ''}>
            {isSubmitting && <Loader2 className="animate-spin" />}
            {isSubmitting ? 'Signing in...' : 'Sign in'}
          </Button>
        </form>
      </div>
    </div>
  )
}

export default Login
