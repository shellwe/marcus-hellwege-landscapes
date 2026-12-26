import { ContactForm } from '@/components/public/ContactForm'
import { siteConfig } from '@/siteConfig'

interface SiteFooterProps {
  /** Skips the gap above, for pages where the hero runs straight into it. */
  flush?: boolean
}

/**
 * Appears at the bottom of every public page, and is the smooth-scroll target
 * for the hero's contact button.
 */
export function SiteFooter({ flush = false }: SiteFooterProps) {
  const { address } = siteConfig

  return (
    <footer
      id="contact"
      className={`bg-deep pt-14 text-deep-foreground md:pt-24 ${flush ? '' : 'mt-16 md:mt-28'}`}
    >
      <div className="mx-auto grid max-w-7xl gap-10 px-5 sm:px-8 md:grid-cols-[5fr_6fr] md:gap-14 lg:gap-22 lg:px-12">
        <div>
          <h2 className="font-display text-[clamp(2rem,4vw,3rem)] leading-[1.08] font-medium tracking-[-0.015em] text-balance">
            Tell us about your project
          </h2>
          <p className="mt-4 text-lg">We&rsquo;ll come take a look.</p>

          <a
            href={`tel:${siteConfig.phoneHref}`}
            className="mt-7 inline-block font-display text-[clamp(1.875rem,3.2vw,2.5rem)] leading-tight font-medium lining-nums decoration-1 underline-offset-6 hover:underline"
          >
            {siteConfig.phone}
          </a>

          <address className="mt-4.5 leading-[1.8] not-italic">
            <a
              href={`mailto:${siteConfig.email}`}
              className="underline underline-offset-4"
            >
              {siteConfig.email}
            </a>
            <br />
            {address.street}, {address.city}, {address.state} {address.zip}
            <br />
            {siteConfig.hours}
          </address>
        </div>

        <ContactForm />
      </div>

      <div className="mt-12 border-t border-deep-foreground/20 md:mt-20">
        <p className="mx-auto max-w-7xl px-5 py-5.5 text-sm sm:px-8 lg:px-12">
          &copy; {new Date().getFullYear()} {siteConfig.businessName}
        </p>
      </div>
    </footer>
  )
}
