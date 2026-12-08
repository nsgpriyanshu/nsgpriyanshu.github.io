import LandingPage from '@/features/gallery/components/landing'
import StructuredData from '@/shared/components/seo/structured-data'
import { absoluteUrl, siteConfig } from '@/shared/lib'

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
