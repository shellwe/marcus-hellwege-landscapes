import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { PageHero } from '@/components/public/PageHero'
import { usePageTitle } from '@/usePageTitle'

/**
 * Uses the same hero as every other page, deliberately: the site header is a
 * white-on-transparent bar that is only readable with a photograph behind it.
 * A bare text page here would leave the nav illegible.
 */
export function NotFoundPage() {
  usePageTitle('Page not found')

  return (
    <PageHero
      title="Page not found"
      paragraph="We couldn't find that part of the gallery. It may have been renamed, or the link may be out of date."
      action={
        <Button render={<Link to="/" />} size="lg">
          Back to the home page
        </Button>
      }
    />
  )
}
