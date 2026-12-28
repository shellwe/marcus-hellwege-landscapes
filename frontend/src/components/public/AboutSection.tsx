import { useState } from 'react'
import marcusUrl from '@/assets/marcus.webp'
import { headingClass, sectionClass } from '@/components/public/styles'

interface AboutSectionProps {
  text: string
  /** The owner's upload. Leave out to use the photo built into the site. */
  portraitUrl?: string | null
}

/** Hidden while there is no text. */
export function AboutSection({ text, portraitUrl }: AboutSectionProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)

  if (!text) return null

  const uploaded = portraitUrl && portraitUrl !== failedUrl ? portraitUrl : null

  return (
    <section
      className={`${sectionClass} grid items-center gap-8 md:grid-cols-[5fr_7fr] md:gap-14 lg:gap-20`}
    >
      {/* A plain <img> rather than SiteImage: there is a built-in photo to
          switch to, so retries and the "unavailable" box aren't needed. */}
      <img
        src={uploaded ?? marcusUrl}
        alt={
          uploaded
            ? 'Marcus Hellwege'
            : 'Marcus Hellwege outside a house, holding an open project folder'
        }
        width={1000}
        height={1250}
        loading="lazy"
        onError={() => {
          if (uploaded) setFailedUrl(uploaded)
        }}
        className="aspect-4/5 w-full max-w-md rounded-md object-cover"
      />
      <div>
        <h2 className={headingClass}>You&rsquo;ll be working with Marcus</h2>
        <p className="mt-5 max-w-[62ch] text-[17px] leading-relaxed whitespace-pre-line">
          {text}
        </p>
      </div>
    </section>
  )
}
