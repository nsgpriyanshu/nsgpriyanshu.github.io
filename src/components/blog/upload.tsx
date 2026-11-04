'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import TiptapEditor from './editor'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import MagneticTag from '@/components/ui/magnetic-tag'
import { CloudUploadIcon, ImagePlus, Loader2Icon, X } from 'lucide-react'
import { useAppHaptics } from '@/hooks/use-app-haptics'

const DRAFT_KEY = 'blog:draft:v1'
const MAX_IMAGE_SIZE = 5 * 1024 * 1024

interface BlogDraft {
  title: string
  content: string
  tags: string[]
}

function isBlogDraft(value: unknown): value is BlogDraft {
  if (!value || typeof value !== 'object') return false
  const draft = value as Record<string, unknown>
  return (
    typeof draft.title === 'string' &&
    typeof draft.content === 'string' &&
    Array.isArray(draft.tags) &&
    draft.tags.every(tag => typeof tag === 'string')
  )
}

function generateSlug(title: string): string {
  const sanitized = title
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return encodeURIComponent(sanitized)
}

function escapeHtmlAttribute(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

export default function UploadBlogPage() {
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [tagInput, setTagInput] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const [coverImage, setCoverImage] = useState<File | null>(null)
  const [coverPreview, setCoverPreview] = useState('')
  const [draftReady, setDraftReady] = useState(false)
  const [savedAt, setSavedAt] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)

  const router = useRouter()
  const supabase = createClient()
  const { error: hapticError, success: hapticSuccess } = useAppHaptics()

  useEffect(() => {
    try {
      const savedDraft = window.localStorage.getItem(DRAFT_KEY)
      if (savedDraft) {
        const parsed: unknown = JSON.parse(savedDraft)
        if (isBlogDraft(parsed)) {
          setTitle(parsed.title)
          setContent(parsed.content)
          setTags(parsed.tags)
        } else {
          window.localStorage.removeItem(DRAFT_KEY)
          toast.error('The saved draft was invalid and has been cleared.')
        }
      }
    } catch (error) {
      toast.error('Could not restore the saved draft from this browser.')
      console.error('Draft restore failed:', error)
    } finally {
      setDraftReady(true)
    }
  }, [])

  useEffect(() => {
    if (!coverImage) {
      setCoverPreview('')
      return
    }

    const previewUrl = URL.createObjectURL(coverImage)
    setCoverPreview(previewUrl)
    return () => URL.revokeObjectURL(previewUrl)
  }, [coverImage])

  useEffect(() => {
    if (!draftReady || loading) return

    const hasDraft = title.trim() || content.trim() || tags.length > 0
    if (!hasDraft) {
      setSavedAt(null)
      try {
        window.localStorage.removeItem(DRAFT_KEY)
      } catch (error) {
        console.error('Draft cleanup failed:', error)
      }
      return
    }

    const timeout = window.setTimeout(() => {
      try {
        window.localStorage.setItem(DRAFT_KEY, JSON.stringify({ title, content, tags }))
        setSavedAt(Date.now())
      } catch (error) {
        toast.error('Could not save your draft in this browser.')
        console.error('Draft save failed:', error)
      }
    }, 700)

    return () => window.clearTimeout(timeout)
  }, [content, draftReady, loading, tags, title])

  const addTag = () => {
    const trimmed = tagInput.trim()
    if (trimmed && !tags.includes(trimmed)) {
      setTags(previous => [...previous, trimmed])
      setTagInput('')
    }
  }

  const removeTag = (tag: string) => {
    setTags(previous => previous.filter(item => item !== tag))
  }

  const handleUpload = async () => {
    const plainContent = content
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;|&#160;/gi, ' ')
      .trim()
    if (!title.trim() || !plainContent) {
      hapticError()
      toast.error('Title and content are required')
      return
    }

    const slug = generateSlug(title)
    if (!slug) {
      hapticError()
      toast.error('Add at least one letter or number to the title.')
      return
    }

    if (coverImage && (!coverImage.type.startsWith('image/') || coverImage.size > MAX_IMAGE_SIZE)) {
      hapticError()
      toast.error('Choose an image smaller than 5MB.')
      return
    }

    setLoading(true)
    let coverPath: string | null = null

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()

      if (userError) throw new Error(`Could not verify your account: ${userError.message}`)
      if (!user) throw new Error('You must be signed in to publish a blog post.')

      let imageUrl: string | null = null
      if (coverImage) {
        const extension =
          coverImage.name
            .split('.')
            .pop()
            ?.replace(/[^a-zA-Z0-9]/g, '') || 'image'
        const imagePath = `blog/covers/${crypto.randomUUID()}.${extension}`
        const { error: imageError } = await supabase.storage
          .from('gallery')
          .upload(imagePath, coverImage, { contentType: coverImage.type, upsert: false })
        if (imageError) throw new Error(`Cover upload failed: ${imageError.message}`)
        coverPath = imagePath
        imageUrl = supabase.storage.from('gallery').getPublicUrl(imagePath).data.publicUrl
      }

      const contentToPublish = imageUrl
        ? `<p><img src="${escapeHtmlAttribute(imageUrl)}" alt="${escapeHtmlAttribute(title.trim())}" /></p>${content}`
        : content

      const { error } = await supabase.from('blog').insert([
        {
          title: title.trim(),
          slug,
          content: contentToPublish,
          author_id: user.id,
          tags,
        },
      ])

      if (error) throw new Error(`Failed to publish blog: ${error.message}`)
      coverPath = null

      try {
        window.localStorage.removeItem(DRAFT_KEY)
      } catch (error) {
        console.error('Published draft cleanup failed:', error)
        toast.error('The post was published, but its local draft could not be cleared.')
      }
      hapticSuccess()
      toast.success('Blog published successfully!')
      router.push(`/blog/${slug}`)
    } catch (error) {
      hapticError()
      const message = error instanceof Error ? error.message : 'Failed to publish blog.'
      toast.error(message)
      console.error('Blog publishing failed:', error)

      if (coverPath) {
        try {
          const { error: cleanupError } = await supabase.storage.from('gallery').remove([coverPath])
          if (cleanupError) {
            console.error('Failed to remove unused cover image:', cleanupError.message)
            toast.error('The unused cover image could not be removed from storage.')
          }
        } catch (cleanupError) {
          console.error('Failed to remove unused cover image:', cleanupError)
          toast.error('The unused cover image could not be removed from storage.')
        }
      }
    } finally {
      setLoading(false)
    }
  }

  const clearDraft = () => {
    setTitle('')
    setContent('')
    setTags([])
    setTagInput('')
    setCoverImage(null)
    setSavedAt(null)
    try {
      window.localStorage.removeItem(DRAFT_KEY)
    } catch (error) {
      toast.error('Could not clear the saved draft.')
      console.error('Draft cleanup failed:', error)
    }
  }

  return (
    <section
      className="text-foreground mx-auto mt-8 w-full max-w-3xl space-y-6 px-4"
      aria-labelledby="blog-upload-heading"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2">
          <h1 id="blog-upload-heading" className="text-3xl font-bold">
            Write a Blog
          </h1>
          <p id="blog-upload-description" className="text-muted-foreground text-sm">
            Draft, tag, and publish a new article with rich text formatting.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <p className="text-muted-foreground text-xs" role="status" aria-live="polite">
            {savedAt
              ? `Draft saved at ${new Date(savedAt).toLocaleTimeString()}`
              : 'Draft autosaves on this device'}
          </p>
          {(title || content || tags.length > 0) && (
            <Button type="button" variant="ghost" size="sm" onClick={clearDraft} disabled={loading}>
              Clear draft
            </Button>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor="title" className="text-muted-foreground/70 text-sm">
          Blog Title
        </label>
        <Input
          id="title"
          placeholder="Enter your blog title"
          value={title}
          onChange={event => setTitle(event.target.value)}
          className="bg-input border-border text-foreground placeholder:text-muted-foreground border"
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="cover-image" className="text-muted-foreground/70 text-sm">
          Cover Image (optional, max 5MB)
        </label>
        <Input
          key={coverImage ? 'cover-selected' : 'cover-empty'}
          id="cover-image"
          type="file"
          accept="image/*"
          onChange={event => {
            const file = event.target.files?.[0]
            if (!file) return
            if (!file.type.startsWith('image/') || file.size > MAX_IMAGE_SIZE) {
              toast.error('Choose an image smaller than 5MB.')
              event.target.value = ''
              return
            }
            setCoverImage(file)
          }}
          className="bg-input border-border text-foreground file:text-foreground border"
        />
        {coverPreview && (
          <div
            role="img"
            aria-label="Cover image preview"
            className="border-border relative aspect-[2/1] overflow-hidden rounded-xl border bg-cover bg-center"
            style={{ backgroundImage: `url("${coverPreview}")` }}
          >
            <Button
              type="button"
              size="icon"
              variant="destructive"
              aria-label="Remove cover image"
              className="absolute top-2 right-2"
              onClick={() => setCoverImage(null)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>

      <div className="space-y-2">
        <label htmlFor="tags" className="text-muted-foreground/70 text-sm">
          Tags (press Enter to add)
        </label>
        <Input
          id="tags"
          placeholder="Add tags like tech, frontend, etc."
          value={tagInput}
          onChange={event => setTagInput(event.target.value)}
          aria-describedby="blog-tags-help"
          onKeyDown={event => {
            if (event.key === 'Enter') {
              event.preventDefault()
              addTag()
            }
          }}
          className="bg-input border-border text-foreground placeholder:text-muted-foreground border"
        />
        <p id="blog-tags-help" className="text-muted-foreground text-xs">
          Press Enter to add a tag. Use the remove buttons to delete tags.
        </p>
        <ul className="flex flex-wrap gap-2" aria-label="Selected tags">
          {tags.map(tag => (
            <li key={tag} className="flex items-center gap-1">
              <MagneticTag label={tag} />
              <button
                type="button"
                aria-label={`Remove ${tag} tag`}
                onClick={() => removeTag(tag)}
                className="text-muted-foreground hover:text-destructive rounded-full p-1"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-2">
        <label htmlFor="editor" className="text-muted-foreground/70 text-sm">
          Blog Content
        </label>
        {draftReady ? (
          <TiptapEditor content={content} setContent={setContent} />
        ) : (
          <div className="border-border bg-muted h-80 animate-pulse rounded-2xl border" />
        )}
      </div>

      <Button
        onClick={handleUpload}
        disabled={loading || !draftReady}
        className="bg-primary text-primary-foreground hover:bg-primary/90 flex w-full items-center justify-center gap-2"
      >
        {loading ? (
          <>
            <Loader2Icon className="h-4 w-4 animate-spin" aria-hidden="true" />
            Publishing...
          </>
        ) : (
          <>
            {coverImage ? (
              <CloudUploadIcon className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ImagePlus className="h-4 w-4" aria-hidden="true" />
            )}
            Publish Blog
          </>
        )}
      </Button>
    </section>
  )
}
