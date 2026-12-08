import VoidExperience from '@/components/void/void-experience'
import { generateMetadata, siteConfig } from '@/utils'

export const metadata = generateMetadata({
  title: `The Void | ${siteConfig.name}`,
  description: 'Take a quiet walk through a Japanese-inspired world.',
  path: '/void',
  image: siteConfig.images.home,
})

export default function VoidPage() {
  return <VoidExperience />
}
