import type { ComponentProps } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from 'cn'

/** The main call to action: light on the deep green of the hero and footer. */
export function HeroButton({ className, ...props }: ComponentProps<typeof Button>) {
  return (
    <Button
      className={cn(
        'h-13 bg-deep-foreground px-6.5 text-[17px] text-deep [text-shadow:none] hover:bg-card focus-visible:border-deep focus-visible:ring-deep-foreground',
        className,
      )}
      {...props}
    />
  )
}

export function scrollToContact() {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  document
    .getElementById('contact')
    ?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
}
