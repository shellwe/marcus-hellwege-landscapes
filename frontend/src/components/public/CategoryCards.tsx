import { Link } from 'react-router-dom'
import { SiteImage } from '@/components/public/SiteImage'
import type { Category, Photo } from '@/types'

interface CategoryCardsProps {
  categories: Category[]
  /** Every photo, in sort order; each card picks its own cover from these. */
  photos: Photo[]
}

/** One card per visible category, linking to its page. */
export function CategoryCards({ categories, photos }: CategoryCardsProps) {
  return (
    <ul
      // One column on the narrowest phones (under 360px), where two would leave
      // each card too thin; wider photos there keep the page from getting long.
      className={`grid grid-cols-2 gap-x-3.5 gap-y-6.5 max-[22.5rem]:grid-cols-1 md:grid-cols-[repeat(auto-fit,minmax(250px,1fr))] md:gap-x-5 md:gap-y-8 ${
        // Five to a row, so 9 or 10 make two rows rather than a ragged three.
        categories.length > 8 ? 'xl:grid-cols-5' : ''
      }`}
    >
      {categories.map((category) => {
        const own = photos.filter((photo) => photo.categoryId === category.id)
        // Same rule as the category page's hero: first featured, then any.
        const cover = own.find((photo) => photo.isFeatured) ?? own[0]

        return (
          <li key={category.id}>
            <Link to={`/${category.slug}`} className="group block">
              <div className="aspect-4/5 max-[22.5rem]:aspect-4/3 overflow-hidden rounded-md bg-[linear-gradient(155deg,#16301c,#2c5531_50%,#6f8350)]">
                {cover && (
                  <SiteImage
                    src={cover.thumbnailUrl}
                    // Decorative: the heading below already names the link.
                    alt=""
                    className="size-full object-cover transition-transform duration-500 group-hover:scale-103 motion-reduce:transition-none"
                  />
                )}
              </div>
              <h3 className="mt-3 font-display text-[21px] leading-tight font-medium underline-offset-4 group-hover:underline md:mt-4 md:text-[25px]">
                {category.title}
              </h3>
              {category.paragraphText && (
                <p className="mt-1.5 line-clamp-2 leading-normal text-muted-foreground max-md:hidden">
                  {category.paragraphText}
                </p>
              )}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
