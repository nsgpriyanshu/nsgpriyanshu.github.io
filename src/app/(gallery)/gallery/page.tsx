import LandingPage from '@/components/gallery/landing'
import StructuredData from '@/components/seo/structured-data'
import { absoluteUrl, siteConfig } from '@/utils'

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

const Page = () => {
  return (
    <div className="relative flex w-full flex-col">
      <StructuredData
        data={{
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: `${siteConfig.name} Gallery`,
          description: 'Photography, designs, and visual work by Priyanshu.',
          url: absoluteUrl('/gallery'),
        }}
      />
      <section className="w-full" aria-label="Gallery items">
        <LandingPage />
      </section>
    </div>
  )
}

export default Page
