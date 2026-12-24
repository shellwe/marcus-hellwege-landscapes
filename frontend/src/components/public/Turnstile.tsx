import { useEffect, useRef } from 'react'

interface TurnstileApi {
  render: (
    element: HTMLElement,
    options: {
      sitekey: string
      callback: (token: string) => void
      'expired-callback'?: () => void
      'error-callback'?: () => void
      theme?: 'light' | 'dark' | 'auto'
    },
  ) => string
  reset: (widgetId?: string) => void
  remove: (widgetId?: string) => void
}

declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

const SCRIPT_SRC =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

/**
 * Module-level so the script is fetched once per page load no matter how many
 * widgets mount. Explicit render mode (rather than Cloudflare's automatic
 * class-based scan) because React owns when this element exists.
 */
let scriptPromise: Promise<void> | null = null

function loadTurnstileScript() {
  if (scriptPromise) return scriptPromise

  scriptPromise = new Promise<void>((resolve, reject) => {
    if (window.turnstile) {
      resolve()
      return
    }
    const script = document.createElement('script')
    script.src = SCRIPT_SRC
    script.async = true
    script.defer = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Could not load the Turnstile script'))
    document.head.appendChild(script)
  })

  return scriptPromise
}

interface TurnstileProps {
  siteKey: string
  /** Called with a token when solved, or null when it expires or errors. */
  onToken: (token: string | null) => void
  /** Change this value to force a fresh challenge, e.g. after a submit. */
  resetSignal?: number
}

export function Turnstile({ siteKey, onToken, resetSignal = 0 }: TurnstileProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const widgetIdRef = useRef<string | null>(null)

  // Held in a ref so a parent re-render doesn't change the effect's deps and
  // tear the widget down mid-challenge.
  const onTokenRef = useRef(onToken)
  onTokenRef.current = onToken

  useEffect(() => {
    let cancelled = false

    loadTurnstileScript()
      .then(() => {
        if (cancelled || !containerRef.current || !window.turnstile) return

        widgetIdRef.current = window.turnstile.render(containerRef.current, {
          sitekey: siteKey,
          theme: 'light',
          callback: (token) => onTokenRef.current(token),
          // Tokens are single-use and short-lived. Clearing on expiry stops
          // the form submitting something Cloudflare will reject.
          'expired-callback': () => onTokenRef.current(null),
          'error-callback': () => onTokenRef.current(null),
        })
      })
      .catch(() => {
        if (!cancelled) onTokenRef.current(null)
      })

    return () => {
      cancelled = true
      if (widgetIdRef.current && window.turnstile) {
        window.turnstile.remove(widgetIdRef.current)
        widgetIdRef.current = null
      }
    }
  }, [siteKey])

  useEffect(() => {
    // Skip the initial render; only act on an actual bump.
    if (resetSignal === 0) return
    if (widgetIdRef.current && window.turnstile) {
      window.turnstile.reset(widgetIdRef.current)
      onTokenRef.current(null)
    }
  }, [resetSignal])

  return <div ref={containerRef} />
}
