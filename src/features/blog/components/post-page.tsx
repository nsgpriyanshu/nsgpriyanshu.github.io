'use client'

import { useEffect, useMemo, useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Clock, Copy, PenTool } from '@hugeicons/core-free-icons'
import HugeIcon from '@/shared/components/ui/huge-icon'
import AnimationContainer from '@/shared/components/layout/animation-container'
import MagneticTag from '@/shared/components/ui/magnetic-tag'
import BlogLikeButton from '@/features/blog/components/blog-like-button'
import { format } from 'date-fns'
import { readingTimeFromHtml } from '@/features/blog/lib/reading-time'
import parse from 'html-react-parser'
import { RiVerifiedBadgeFill } from 'react-icons/ri'
import { toast } from 'sonner'

export interface BlogPost {
  title: string
  slug: string
  content: string
  created_at: string
  author_name: string
  tags: string[]
  thumbnail_url?: string | null
  legacyThumbnailInContent?: boolean
}

function stripMarkup(value: string) {
  return value
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function headingId(value: string) {
  return (
    stripMarkup(value)
      .toLowerCase()
      .replace(/&[a-z0-9#]+;/gi, '')
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-|-$/g, '') || 'section'
  )
}

export default function BlogPostPage({ blog }: { blog: BlogPost }) {
  const router = useRouter()
  const [progress, setProgress] = useState(0)

  const { headings, contentWithHeadingIds } = useMemo(() => {
    const headings: { id: string; label: string; level: number }[] = []
    const usedIds = new Set<string>()
    const articleContent = blog.legacyThumbnailInContent
      ? blog.content.replace(/^\s*<p>\s*<img\b[^>]*>\s*<\/p>/i, '')
      : blog.content
    const contentWithHeadingIds = articleContent.replace(
      /<h([2-4])([^>]*)>([\s\S]*?)<\/h\1>/gi,
      (whole, level: string, attributes: string, inner: string) => {
        const baseId = headingId(inner)
        let id = baseId
        let suffix = 2
        while (usedIds.has(id)) id = `${baseId}-${suffix++}`
        usedIds.add(id)
        headings.push({ id, label: stripMarkup(inner), level: Number(level) })
        const cleanAttributes = attributes.replace(/\s+id=(["']).*?\1/i, '')
        return `<h${level}${cleanAttributes} id="${id}">${inner}</h${level}>`
      },
    )
    return { headings, contentWithHeadingIds }
  }, [blog.content, blog.legacyThumbnailInContent])

  useEffect(() => {
    const updateProgress = () => {
      const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight
      setProgress(
        scrollableHeight > 0
          ? Math.min(100, Math.max(0, (window.scrollY / scrollableHeight) * 100))
          : 100,
      )
    }

    updateProgress()
    window.addEventListener('scroll', updateProgress, { passive: true })
    window.addEventListener('resize', updateProgress)
    return () => {
      window.removeEventListener('scroll', updateProgress)
      window.removeEventListener('resize', updateProgress)
    }
  }, [])

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      toast.success('Link copied to clipboard.')
    } catch (error) {
      console.error('Copying blog link failed:', error)
      toast.error('Could not copy the link. Copy it from your browser address bar instead.')
    }
  }

  return (
    <>
      <div
        className="bg-primary fixed top-0 left-0 z-[60] h-0.5 transition-[width]"
        style={{ width: `${progress}%` }}
        role="progressbar"
        aria-label="Article reading progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress)}
      />
      <AnimationContainer
        animation="fadeUp"
        delay={0.1}
        className="bg-primary/5 text-foreground mx-auto max-w-3xl rounded-lg p-6 transition-colors"
      >
        <article aria-labelledby="blog-post-title">
          <button
            onClick={() => router.push('/blog')}
            className="text-foreground mb-6 flex items-center gap-2 text-sm font-medium hover:underline"
            aria-label="Return to the blog listing"
          >
            <HugeIcon icon={ArrowLeft} className="h-4 w-4" aria-hidden="true" />
            Return to Blog
          </button>

          {blog.thumbnail_url && (
            <div
              className="bg-muted relative isolate mb-6 aspect-[2/1] overflow-hidden rounded-3xl border border-white/10"
              style={{ clipPath: 'inset(0 round 1.5rem)' }}
            >
              <Image
                src={blog.thumbnail_url}
                alt=""
                fill
                unoptimized
                priority
                sizes="(max-width: 768px) 100vw, 768px"
                className="scale-[1.03] rounded-3xl object-cover"
              />
            </div>
          )}

          <header>
            <h1
              id="blog-post-title"
              className="text-foreground mb-4 text-3xl font-bold md:text-4xl"
            >
              {blog.title}
            </h1>

            <div className="mb-4 flex flex-wrap items-center gap-2">
              {blog.tags.length > 0 && (
                <ul className="flex flex-wrap gap-2" aria-label="Post tags">
                  {blog.tags.map(tag => (
                    <li key={tag}>
                      <MagneticTag label={tag} />
                    </li>
                  ))}
                </ul>
              )}
              <BlogLikeButton slug={blog.slug} />
            </div>

            <div className="text-muted-foreground mb-2 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
              <time dateTime={blog.created_at}>
                {format(new Date(blog.created_at), 'dd MMM yyyy')}
              </time>
              <span className="inline-flex items-center gap-1">
                <HugeIcon icon={Clock} className="h-4 w-4" aria-hidden="true" />
                {readingTimeFromHtml(blog.content)}
              </span>
              <button
                type="button"
                onClick={copyLink}
                className="hover:text-primary inline-flex items-center gap-1"
              >
                <HugeIcon icon={Copy} className="h-3.5 w-3.5" aria-hidden="true" />
                Copy link
              </button>
            </div>
          </header>

          {headings.length > 2 && (
            <nav
              className="border-border bg-background/60 my-6 rounded-xl border p-4"
              aria-label="Table of contents"
            >
              <h2 className="text-foreground mb-2 text-sm font-semibold">On this page</h2>
              <ol className="text-muted-foreground space-y-1.5 text-sm">
                {headings.map(heading => (
                  <li key={heading.id} className={heading.level > 2 ? 'ml-4' : ''}>
                    <a className="hover:text-primary hover:underline" href={`#${heading.id}`}>
                      {heading.label}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          )}

          <hr className="border-primary/10 my-4 border-t" aria-hidden="true" />

          <div className="prose prose-sm dark:prose-invert mb-6 max-w-none">
            {parse(contentWithHeadingIds)}
          </div>

          <hr className="border-primary/10 my-6 border-t" aria-hidden="true" />

          <footer className="text-muted-foreground flex items-center gap-2 text-sm">
            <HugeIcon icon={PenTool} className="h-4 w-4" aria-hidden="true" />
            <span className="text-foreground flex items-center gap-1 font-medium">
              {blog.author_name || 'Anonymous'}
              <RiVerifiedBadgeFill className="text-primary h-4 w-4" aria-hidden="true" />
            </span>
          </footer>
        </article>
      </AnimationContainer>
    </>
  )
}
