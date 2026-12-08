import LandingPage from '@/features/blog/components/landing'
import StructuredData from '@/shared/components/seo/structured-data'
import { absoluteUrl, siteConfig } from '@/shared/lib'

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
