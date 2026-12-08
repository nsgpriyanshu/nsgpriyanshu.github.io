import Hero from '@/components/home/hero'
import StructuredData from '@/components/seo/structured-data'
import { absoluteUrl, siteConfig } from '@/utils'

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

const Page = () => {
  return (
    <div className="flex max-h-screen flex-col">
      <StructuredData
        data={{
          '@context': 'https://schema.org',
          '@type': 'Person',
          name: siteConfig.creator,
          url: absoluteUrl('/'),
          jobTitle: 'Developer',
          description: siteConfig.description,
          sameAs: ['https://github.com/nsgpriyanshu', 'https://x.com/nsgpriyanshu'],
        }}
      />
      <section aria-label="Introduction">
        <Hero />
      </section>
    </div>
  )
}

export default Page
