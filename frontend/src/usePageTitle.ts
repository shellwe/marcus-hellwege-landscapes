import { useEffect } from 'react'
import { siteConfig } from '@/siteConfig'

/** Sets the browser tab title: "Patios | Flora Landscaping". */
export function usePageTitle(title?: string) {
  useEffect(() => {
    document.title = title
      ? `${title} | ${siteConfig.businessName}`
      : siteConfig.businessName
  }, [title])
}
