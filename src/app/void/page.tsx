import VoidExperience from '@/components/void/void-experience'
import { generateMetadata, siteConfig } from '@/utils'

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export const metadata = generateMetadata({
  title: `The Void | ${siteConfig.name}`,
  description: 'Take a quiet walk through a Japanese-inspired world.',
  path: '/void',
  image: siteConfig.images.home,
})

export default function VoidPage() {
  return <VoidExperience />
}
