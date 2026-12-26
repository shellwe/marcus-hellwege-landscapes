import { ContactForm } from '@/components/public/ContactForm'
import { siteConfig } from '@/siteConfig'
import { phoneLink, useSiteSettings } from '@/useSiteSettings'

interface SiteFooterProps {
  /** False when the API is down: the form would only fail after being filled in. */
  canSendMessages?: boolean
}

/**
 * Appears at the bottom of every public page, and is the smooth-scroll target
 * for the hero's contact button.
 */
export function SiteFooter({ canSendMessages = true }: SiteFooterProps) {
  const { settings } = useSiteSettings()

  // Built from whichever parts are filled in; the owner may not want a street
  // address online.
  const region = [settings.state, settings.zip].filter(Boolean).join(' ')
  const address = [settings.street, settings.city, region].filter(Boolean).join(', ')

  return (
    <footer
      id="contact"
      className="mt-16 bg-deep pt-14 text-deep-foreground md:mt-28 md:pt-24"
    >
      <div className="mx-auto grid max-w-7xl gap-10 px-5 sm:px-8 md:grid-cols-[5fr_6fr] md:gap-14 lg:gap-22 lg:px-12">
        <div>
          <h2 className="font-display text-[clamp(2rem,4vw,3rem)] leading-[1.08] font-medium tracking-[-0.015em] text-balance">
            Tell us about your project
          </h2>
          <p className="mt-4 text-lg">We&rsquo;ll come take a look.</p>

          <a
            href={phoneLink(settings.phone)}
            className="mt-7 inline-block font-display text-[clamp(1.875rem,3.2vw,2.5rem)] leading-tight font-medium lining-nums decoration-1 underline-offset-6 hover:underline"
          >
            {settings.phone}
          </a>

          <address className="mt-4.5 leading-[1.8] not-italic">
            {settings.email && (
              <a
                href={`mailto:${settings.email}`}
                className="block underline underline-offset-4"
              >
                {settings.email}
              </a>
            )}
            {address && <span className="block">{address}</span>}
            {settings.hours && <span className="block">{settings.hours}</span>}
          </address>
        </div>

        {canSendMessages ? (
          <ContactForm />
        ) : (
          <p className="max-w-[40ch] text-lg">
            Our message form is unavailable right now. Please call
            {settings.email ? ' or email' : ''} us and we&rsquo;ll get straight
            back to you.
          </p>
        )}
      </div>

      <div className="mt-12 border-t border-deep-foreground/20 md:mt-20">
        <p className="mx-auto max-w-7xl px-5 py-5.5 text-sm sm:px-8 lg:px-12">
          &copy; {new Date().getFullYear()} {siteConfig.businessName}
        </p>
      </div>
    </footer>
  )
}
