import UploadGalleryPage from '@/components/gallery/upload'
import { generateMetadata, siteConfig } from '@/utils'

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export const metadata = generateMetadata({
  title: `Upload to Gallery | ${siteConfig.name}`,
  description:
    'Add photography, artwork, or design work to the gallery with titles, tags, and location details.',
  path: '/gallery/upload',
  image: siteConfig.images.gallery,
  keywords: ['gallery upload', 'upload photography', 'visual portfolio'],
  noIndex: true,
})

const Page = () => {
  return (
    <div className="relative flex w-full flex-col">
      <section className="w-full" aria-labelledby="gallery-upload-heading">
        <UploadGalleryPage />
      </section>
    </div>
  )
}

export default Page
