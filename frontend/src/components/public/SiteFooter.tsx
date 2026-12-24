import { Mail, MapPin, Phone } from 'lucide-react'
import { ContactForm } from '@/components/public/ContactForm'
import { siteConfig } from '@/siteConfig'

/**
 * Appears at the bottom of every public page, and is the smooth-scroll target
 * for the hero's Contact Us button.
 */
export function SiteFooter() {
  const { address } = siteConfig

  return (
    <footer id="contact" className="mt-16 border-t bg-muted/50">
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-14 lg:grid-cols-[1fr_minmax(0,1.3fr)]">
        <div>
          <h2 className="text-2xl font-semibold">Get in touch</h2>
          <p className="mt-2 text-muted-foreground">
            Tell us about your project and we&rsquo;ll come take a look.
          </p>

          <address className="mt-6 flex flex-col gap-3 text-sm not-italic">
            <a
              href={`tel:${siteConfig.phoneHref}`}
              className="flex items-center gap-2 hover:text-primary"
            >
              <Phone className="size-4 shrink-0" />
              {siteConfig.phone}
            </a>

            <a
              href={`mailto:${siteConfig.email}`}
              className="flex items-center gap-2 hover:text-primary"
            >
              <Mail className="size-4 shrink-0" />
              {siteConfig.email}
            </a>

            <span className="flex items-start gap-2">
              <MapPin className="mt-0.5 size-4 shrink-0" />
              <span>
                {address.street}
                <br />
                {address.city}, {address.state} {address.zip}
              </span>
            </span>
          </address>

          <p className="mt-6 text-sm text-muted-foreground">{siteConfig.hours}</p>
        </div>

        <div className="rounded-xl border bg-card p-6">
          <ContactForm />
        </div>
      </div>

      <div className="border-t px-6 py-4 text-center text-xs text-muted-foreground">
        &copy; {new Date().getFullYear()} {siteConfig.businessName}
      </div>
    </footer>
  )
}
