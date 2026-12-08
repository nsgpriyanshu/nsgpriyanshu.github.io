import Footer from '@/components/footer'
import Header from '@/components/header'
import { generateMetadata, siteConfig } from '@/utils'

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export const metadata = generateMetadata({
  title: `Account Access | ${siteConfig.name}`,
  description:
    'Secure account access for managing content across the portfolio, blog, and gallery.',
  path: '/sign-in',
  image: siteConfig.images.signIn,
  keywords: ['account access', 'login', 'authentication'],
  noIndex: true,
})

export default function AuthenticationLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative w-full">
      <Header />
      {children}
      <Footer />
    </main>
  )
}
