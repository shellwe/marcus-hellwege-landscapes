import { useEffect } from 'react'
import { siteConfig } from '@/siteConfig'

/** Sets the browser tab title: "Patios | Marcus Hellwege Landscapes". */
export function usePageTitle(title?: string) {
  useEffect(() => {
    document.title = title
      ? `${title} | ${siteConfig.businessName}`
      : siteConfig.businessName
  }, [title])
}
