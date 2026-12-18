import BlurCursor from '@/shared/components/layout/blur-cursor'
import HapticsProvider from '@/shared/components/providers/haptics-provider'
import PageTransitionWrapper from '@/shared/components/layout/page-transitions'
import ClickPulse from '@/shared/components/layout/click-pulse'
import { SoundProvider } from '@/shared/components/providers/sound-context'
import { cn } from '@/shared/lib/utils'
import '@/styles/globals.css'
import { generateMetadata, siteConfig } from '@/shared/lib'
import { ThemeProvider } from 'next-themes'
import { Geist_Mono } from 'next/font/google'
import { Toaster } from 'sonner'
import { Analytics } from "@vercel/analytics/next"

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

export const metadata = generateMetadata({
  title: `${siteConfig.name} | Developer Portfolio, Blog, and Gallery`,
  description: siteConfig.description,
  path: '/',
  image: siteConfig.images.home,
  keywords: ['developer portfolio', 'frontend developer', 'creative technologist'],
})

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={cn(
          `${geistMono.variable} dark:text-foreground dark:bg-background max-h-screen overflow-x-hidden font-mono antialiased`,
        )}
      >
        <Analytics/>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <SoundProvider>
            <HapticsProvider />
            <PageTransitionWrapper>{children}</PageTransitionWrapper>
            <ClickPulse />
            <BlurCursor />
            <Toaster richColors={true} theme="dark" />
          </SoundProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
