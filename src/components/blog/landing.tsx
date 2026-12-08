'use client'

import { useEffect, useMemo, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import MagneticTag from '@/components/ui/magnetic-tag'
import AnimationContainer from '@/components/global/animation-container'
import { format } from 'date-fns'
import { readingTimeFromHtml, readingTimeMinutesFromHtml } from '@/lib/reading-time'
import { createClient } from '@/lib/supabase/client'
import { Trash2, AlertTriangle, X, Check, Clock, Search, Heart } from '@hugeicons/core-free-icons'
import HugeIcon from '@/components/ui/huge-icon'
import { RiVerifiedBadgeFill } from 'react-icons/ri'
import { motion } from 'framer-motion'
import { useScrollAnimation } from '@/hooks/useScrollAnimation'
import { useAppHaptics } from '@/hooks/use-app-haptics'
import { toast } from 'sonner'

interface Blog {
  id: number
  title: string
  slug: string
  content: string
  created_at: string
  tags: string[]
  author_name: string
  thumbnail_url?: string | null
}

const PAGE_SIZE = 6

function getExcerpt(content: string) {
  return content
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim()
}

function parseBlogLikeCounts(value: unknown): Record<string, number> {
  if (!Array.isArray(value)) {
    throw new Error('The like-count service returned invalid data.')
  }

  const counts: Record<string, number> = {}
  for (const row of value) {
    if (
      typeof row !== 'object' ||
      row === null ||
      !('blog_slug' in row) ||
      !('like_count' in row)
    ) {
      throw new Error('The like-count service returned invalid data.')
    }

    const count = Number(row.like_count)
    if (typeof row.blog_slug !== 'string' || !Number.isSafeInteger(count) || count < 0) {
      throw new Error('The like-count service returned invalid data.')
    }
    counts[row.blog_slug] = count
  }

  return counts
}

function BlogCard({
  blog,
  index,
  isAuth,
  likeCounts,
  onDelete,
}: {
  blog: Blog
  index: number
  isAuth: boolean
  likeCounts: Record<string, number>
  onDelete: () => void
}) {
  const { ref, isInView } = useScrollAnimation({ threshold: 0.15, triggerOnce: true })
  const excerpt = getExcerpt(blog.content)
  const thumbnailUrl =
    blog.thumbnail_url || blog.content.match(/<img\b[^>]*\bsrc=["']([^"']+)["']/i)?.[1]

  return (
    <motion.article
      ref={ref}
      initial={{ opacity: 0, y: 20 }}
      animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
      transition={{ duration: 0.5, delay: index * 0.05 }}
      className="group py-2 transition-transform duration-300 hover:translate-x-1"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="text-muted-foreground/70 mb-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
            <time dateTime={blog.created_at}>
              {format(new Date(blog.created_at), 'dd MMM yyyy')}
            </time>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <HugeIcon icon={Clock} className="h-3 w-3" aria-hidden="true" />
              {readingTimeFromHtml(blog.content)}
            </span>
          </div>
          <h2 className="mb-1 text-xl font-semibold">
            <Link
              href={`/blog/${blog.slug}`}
              className="text-foreground hover:text-primary focus-visible:ring-primary rounded-sm transition-colors focus:outline-none focus-visible:ring-2"
            >
              {blog.title}
            </Link>
          </h2>
          <p className="text-muted-foreground mb-2 line-clamp-2 text-sm leading-6">
            {excerpt || 'Open this article to read more.'}
          </p>
          <div className="text-muted-foreground/70 mb-2 flex items-center gap-1 text-xs">
            By {blog.author_name || 'Anonymous'}
            <RiVerifiedBadgeFill className="h-3 w-3" aria-hidden="true" />
          </div>
          {!!blog.tags.length && (
            <div className="flex flex-wrap gap-2" aria-label="Post tags">
              {blog.tags.map(tag => (
                <MagneticTag key={tag} label={tag} />
              ))}
            </div>
          )}
          <div className="mt-2">
            <MagneticTag
              label={String(likeCounts[blog.slug] ?? 0)}
              icon={
                <HugeIcon
                  icon={Heart}
                  className="h-3.5 w-3.5 text-[#f10a0a]"
                  aria-hidden="true"
                />
              }
            />
          </div>
        </div>
        {thumbnailUrl && (
          <Link
            href={`/blog/${blog.slug}`}
            aria-label={`Read ${blog.title}`}
            className="relative mt-1 hidden h-20 w-28 shrink-0 overflow-hidden rounded-xl sm:block md:h-24 md:w-36"
          >
            <Image
              src={thumbnailUrl}
              alt=""
              fill
              unoptimized
              sizes="144px"
              className="rounded-xl object-cover transition-transform duration-300 hover:scale-105"
            />
          </Link>
        )}
      </div>

      {isAuth && (
        <div className="flex justify-end px-4 pb-3 sm:px-5">
          <Button
            variant="ghost"
            size="icon"
            className="text-destructive hover:bg-destructive/10"
            aria-label={`Delete blog post ${blog.title}`}
            onClick={onDelete}
          >
            <HugeIcon icon={Trash2} className="h-4 w-4" />
          </Button>
        </div>
      )}
    </motion.article>
  )
}

export default function LandingPage() {
  const supabase = useMemo(() => createClient(), [])
  const router = useRouter()
  const [blogs, setBlogs] = useState<Blog[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedTag, setSelectedTag] = useState('')
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest' | 'shortest'>('newest')
  const [page, setPage] = useState(1)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [selectedBlogId, setSelectedBlogId] = useState<number | null>(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [likeCounts, setLikeCounts] = useState<Record<string, number>>({})
  const { error: hapticError, success: hapticSuccess } = useAppHaptics()

  useEffect(() => {
    let active = true
    const fetchBlogs = async () => {
      setLoading(true)
      setLoadError('')
      setLikeCounts({})
      const { data, error } = await supabase
        .from('blog')
        .select('*')
        .order('created_at', { ascending: false })

      if (!active) return
      if (error) {
        console.error('Blog list fetch failed:', error.message)
        setLoadError('Blog posts could not be loaded. Please try again.')
      } else {
        const posts = (data ?? []).map(blog => ({
          ...blog,
          tags: Array.isArray(blog.tags) ? blog.tags : [],
        })) as Blog[]
        setBlogs(posts)

        if (posts.length > 0) {
          const { data: likeData, error: likeError } = await supabase.rpc('get_blog_like_counts')
          if (!active) return
          if (likeError) {
            console.error('Blog like counts fetch failed:', likeError.message)
            toast.error('Blog likes could not be loaded.')
          } else {
            try {
              setLikeCounts(parseBlogLikeCounts(likeData))
            } catch (error) {
              console.error('Blog like counts response was invalid:', error)
              toast.error('Blog likes could not be loaded.')
            }
          }
        } else {
          setLikeCounts({})
        }
      }
      setLoading(false)
    }

    const checkAuth = async () => {
      const {
        data: { session },
        error,
      } = await supabase.auth.getSession()
      if (error) console.error('Blog editor access check failed:', error.message)
      if (active) setIsAuthenticated(!!session?.user)
    }

    void fetchBlogs()
    void checkAuth()
    return () => {
      active = false
    }
  }, [supabase])

  const handleDelete = async () => {
    if (selectedBlogId === null) return

    const { error } = await supabase.from('blog').delete().eq('id', selectedBlogId)

    if (!error) {
      hapticSuccess()
      setBlogs(previous => previous.filter(blog => blog.id !== selectedBlogId))
      setShowDeleteConfirm(false)
      setSelectedBlogId(null)
      toast.success('Blog post deleted.')
    } else {
      hapticError()
      toast.error(`Could not delete the blog post: ${error.message}`)
      console.error('Blog delete failed:', error.message)
    }
  }

  const allTags = Array.from(new Set(blogs.flatMap(blog => blog.tags)))
  const filteredBlogs = blogs
    .filter(blog => {
      const term = searchTerm.trim().toLowerCase()
      const searchableText = `${blog.title} ${getExcerpt(blog.content)} ${blog.tags.join(' ')}`
      const matchesSearch = !term || searchableText.toLowerCase().includes(term)
      const matchesTag = selectedTag ? blog.tags.includes(selectedTag) : true
      return matchesSearch && matchesTag
    })
    .sort((a, b) => {
      if (sortOrder === 'shortest') {
        return readingTimeMinutesFromHtml(a.content) - readingTimeMinutesFromHtml(b.content)
      }
      const dateDiff = new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      return sortOrder === 'oldest' ? dateDiff : -dateDiff
    })

  const pageCount = Math.max(1, Math.ceil(filteredBlogs.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount)
  const visibleBlogs = filteredBlogs.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  return (
    <section aria-labelledby="blog-list-heading">
      <AnimationContainer animation="fadeUp" delay={0.1}>
        <div className="mb-6 flex flex-row items-center justify-between gap-4">
          <div className="flex flex-col items-start">
            <h1 id="blog-list-heading" className="text-foreground text-4xl font-bold sm:text-left">
              Blogs
            </h1>
            <p className="text-muted-foreground/70 text-sm">Read the insights, shared by me</p>
          </div>

          {isAuthenticated && (
            <Button
              className="bg-primary text-primary-foreground hover:bg-primary/90"
              onClick={() => router.push('/blog/upload')}
            >
              Write Blog
            </Button>
          )}
        </div>

        <div className="mb-6 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full max-w-md">
              <HugeIcon
                icon={Search}
                className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
                aria-hidden="true"
              />
              <Input
                type="search"
                placeholder="Search title, tags, or content..."
                aria-label="Search blog posts by title, tags, or content"
                value={searchTerm}
                onChange={event => {
                  setSearchTerm(event.target.value)
                  setPage(1)
                }}
                className="bg-input border-border text-foreground placeholder:text-muted-foreground border pl-9"
              />
            </div>
            <label className="text-muted-foreground flex items-center gap-2 text-sm">
              Sort
              <select
                value={sortOrder}
                onChange={event => {
                  setSortOrder(event.target.value as 'newest' | 'oldest' | 'shortest')
                  setPage(1)
                }}
                className="bg-background text-foreground border-border rounded-md border px-3 py-2"
              >
                <option value="newest">Newest</option>
                <option value="oldest">Oldest</option>
                <option value="shortest">Quick reads</option>
              </select>
            </label>
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by tag">
            <MagneticTag
              label="All"
              selected={selectedTag === ''}
              onClick={() => {
                setSelectedTag('')
                setPage(1)
              }}
            />
            {allTags.map(tag => (
              <MagneticTag
                key={tag}
                label={tag}
                selected={selectedTag === tag}
                onClick={() => {
                  setSelectedTag(tag)
                  setPage(1)
                }}
              />
            ))}
          </div>
        </div>
      </AnimationContainer>

      <p className="text-muted-foreground mb-4 text-sm" aria-live="polite">
        {loading
          ? 'Loading posts…'
          : `${filteredBlogs.length} ${filteredBlogs.length === 1 ? 'post' : 'posts'}`}
      </p>

      {loadError ? (
        <div className="text-muted-foreground py-10 text-center" role="alert">
          <p>{loadError}</p>
          <Button variant="outline" className="mt-4" onClick={() => window.location.reload()}>
            Try again
          </Button>
        </div>
      ) : loading ? (
        <div className="space-y-4" aria-label="Loading blog posts">
          {[0, 1, 2].map(item => (
            <div key={item} className="bg-muted h-48 animate-pulse rounded-2xl" />
          ))}
        </div>
      ) : visibleBlogs.length > 0 ? (
        <>
          <div className="divide-primary/10 space-y-4 divide-y">
            {visibleBlogs.map((blog, index) => (
              <div key={blog.id}>
                <BlogCard
                  blog={blog}
                  index={index}
                  isAuth={isAuthenticated}
                  likeCounts={likeCounts}
                  onDelete={() => {
                    setSelectedBlogId(blog.id)
                    setShowDeleteConfirm(true)
                  }}
                />
              </div>
            ))}
          </div>

          {pageCount > 1 && (
            <nav className="mt-8 flex items-center justify-center gap-4" aria-label="Blog pages">
              <Button
                variant="outline"
                onClick={() => setPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
              >
                Previous
              </Button>
              <span className="text-muted-foreground text-sm" aria-live="polite">
                Page {currentPage} of {pageCount}
              </span>
              <Button
                variant="outline"
                onClick={() => setPage(Math.min(pageCount, currentPage + 1))}
                disabled={currentPage === pageCount}
              >
                Next
              </Button>
            </nav>
          )}
        </>
      ) : (
        <div className="border-border bg-card/30 rounded-2xl border px-6 py-10 text-center">
          <h2 className="text-foreground font-medium">
            {blogs.length === 0 ? 'No posts yet' : 'No posts match your search'}
          </h2>
          <p className="text-muted-foreground mt-1 text-sm">
            {blogs.length === 0
              ? 'Check back soon for new articles.'
              : 'Try another search or clear the selected tag.'}
          </p>
          {(searchTerm || selectedTag) && (
            <Button
              variant="ghost"
              className="mt-3"
              onClick={() => {
                setSearchTerm('')
                setSelectedTag('')
                setPage(1)
              }}
            >
              Clear filters
            </Button>
          )}
        </div>
      )}

      {showDeleteConfirm && (
        <div className="bg-background/70 fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-blog-title"
            className="border-primary/10 bg-background w-full max-w-md rounded-2xl border p-6 text-center shadow-lg"
          >
            <div className="flex flex-col items-center">
              <HugeIcon
                icon={AlertTriangle}
                className="text-destructive mb-4 h-8 w-8"
                aria-hidden="true"
              />
              <h3 id="delete-blog-title" className="text-foreground mb-2 text-lg font-semibold">
                Confirm Delete
              </h3>
              <p className="text-muted-foreground mb-6">
                Are you sure you want to delete this blog?
              </p>
              <div className="flex justify-center gap-4">
                <Button
                  variant="outline"
                  onClick={() => setShowDeleteConfirm(false)}
                  className="flex items-center gap-1"
                >
                  <HugeIcon icon={X} className="h-4 w-4" aria-hidden="true" />
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  onClick={handleDelete}
                  className="flex items-center gap-1"
                >
                  <HugeIcon icon={Check} className="h-4 w-4" aria-hidden="true" />
                  Delete
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
