import { SiteFooter } from '@/components/SiteFooter'

/* Every page ends with the same footer as the home page (src/components/SiteFooter). */
export function Footer(props: { base?: string; notes?: boolean }) {
  void props
  return <SiteFooter />
}
