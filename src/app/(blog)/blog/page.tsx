import LandingPage from '@/components/blog/landing'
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
          '@type': 'Blog',
          name: `${siteConfig.name} Blog`,
          description:
            'Articles, notes, and reflections on technology, creativity, and personal growth.',
          url: absoluteUrl('/blog'),
          publisher: {
            '@type': 'Person',
            name: siteConfig.creator,
          },
        }}
      />
      <section className="w-full" aria-label="Blog posts">
        <LandingPage />
      </section>
    </div>
  )
}

export default Page
