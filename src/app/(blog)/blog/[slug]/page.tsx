import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import StructuredData from '@/components/seo/structured-data'
import BlogPostPage, { type BlogPost } from '@/components/blog/post-page'
import { absoluteUrl, generateMetadata as buildMetadata, siteConfig } from '@/utils'

async function getBlog(slug: string): Promise<BlogPost | null> {
  if (!slug || !/^[a-z0-9-]+$/.test(slug)) return null

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('blog')
    .select('title, slug, content, created_at, author_name, tags')
    .eq('slug', slug)
    .single()

  if (error || !data) return null
  return data
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const blog = await getBlog(slug)

  if (!blog) {
    return buildMetadata({
      title: `Post Not Found | ${siteConfig.name}`,
      description: 'The requested blog post could not be found.',
      path: `/blog/${slug}`,
      image: siteConfig.images.blog,
      noIndex: true,
    })
  }

  const excerpt = blog.content
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 155)
  const coverImage = blog.content.match(/<img\b[^>]*\bsrc=["']([^"']+)["']/i)?.[1]

  return buildMetadata({
    title: `${blog.title} | ${siteConfig.name}`,
    description: excerpt || `Read ${blog.title} on ${siteConfig.name}.`,
    path: `/blog/${blog.slug}`,
    image: coverImage || siteConfig.images.blog,
    keywords: blog.tags,
    type: 'article',
  })
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const blog = await getBlog(slug)

  if (!blog) notFound()

  const excerpt = blog.content
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 155)
  const coverImage = blog.content.match(/<img\b[^>]*\bsrc=["']([^"']+)["']/i)?.[1]

  const supabase = await createClient()
  const { data: relatedData, error: relatedError } = await supabase
    .from('blog')
    .select('title, slug, created_at, tags')
    .neq('slug', blog.slug)
    .order('created_at', { ascending: false })
    .limit(12)

  if (relatedError) console.error('Related blog posts fetch failed:', relatedError.message)

  const blogTags = Array.isArray(blog.tags) ? blog.tags : []
  const relatedPosts = (relatedData ?? [])
    .map(post => ({
      ...post,
      tags: Array.isArray(post.tags) ? post.tags : [],
      sharedTags: Array.isArray(post.tags)
        ? post.tags.filter(tag => blogTags.includes(tag)).length
        : 0,
    }))
    .sort((a, b) => b.sharedTags - a.sharedTags)
    .slice(0, 4)

  return (
    <>
      <StructuredData
        data={{
          '@context': 'https://schema.org',
          '@type': 'BlogPosting',
          headline: blog.title,
          description: excerpt,
          datePublished: blog.created_at,
          dateModified: blog.created_at,
          url: absoluteUrl(`/blog/${blog.slug}`),
          mainEntityOfPage: absoluteUrl(`/blog/${blog.slug}`),
          author: {
            '@type': 'Person',
            name: blog.author_name || siteConfig.creator,
          },
          publisher: {
            '@type': 'Person',
            name: siteConfig.creator,
          },
          keywords: blog.tags.join(', '),
        }}
      />
      <BlogPostPage
        blog={{ ...blog, tags: blogTags, image_url: coverImage ?? null }}
        relatedPosts={relatedPosts}
      />
    </>
  )
}
