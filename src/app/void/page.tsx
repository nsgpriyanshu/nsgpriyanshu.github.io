import VoidExperience from '@/features/void/components/void-experience'
import { generateMetadata, siteConfig } from '@/shared/lib'

export const metadata = generateMetadata({
  title: `The Void | ${siteConfig.name}`,
  description: 'Take a quiet walk through a Japanese-inspired world.',
  path: '/void',
  image: siteConfig.images.home,
})

export default function VoidPage() {
  return <VoidExperience />
}
