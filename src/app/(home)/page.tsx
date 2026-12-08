import Hero from '@/features/home/components/hero'
import StructuredData from '@/shared/components/seo/structured-data'
import { absoluteUrl, siteConfig } from '@/shared/lib'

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
